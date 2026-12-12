const ShoppingService = require("../services/shopping-service");
const { SubscribeMessage, ValidateSignature, PublishMessage } = require("../utils");
const UserAuth = require('./middlewares/auth');
const { CUSTOMER_SERVICE, MAILING_SERVICE } = require('../config');

async function OptionalAuth(req, res, next) {
    const authHeader = req.get("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
        await ValidateSignature(req);
    }
    return next();
}

module.exports = (app, channel) => {
    
    const service = new ShoppingService();

    SubscribeMessage(channel, service)

    app.get('/health', (req, res) => {
        return res.status(200).json({ status: 'healthy', service: 'shopping-service' });
    });

    app.post('/order', OptionalAuth, async (req, res, next) => {
        try {
            const customerId = req.user ? req.user._id : null;
            const {
                txnNumber,
                paymentMethod,
                shippingAddress,
                customerEmail,
                customerName,
                items,
                promoCode,
                discount,
            } = req.body;

            const resolvedEmail = customerEmail || (shippingAddress && shippingAddress.email) || (req.user && req.user.email) || '';
            const resolvedName = customerName || (shippingAddress && shippingAddress.fullName) || 'Customer';

            if (!customerId && !resolvedEmail) {
                return res.status(400).json({ error: 'Email or authenticated user is required to place an order.' });
            }

            const { data } = await service.PlaceOrder({
                _id: customerId,
                txnNumber,
                paymentMethod,
                shippingAddress,
                customerEmail: resolvedEmail,
                customerName: resolvedName,
                items,
                promoCode,
                discount,
            });

            if (!data || !data.orderId) {
                return res.status(400).json({ error: 'Cart is empty or order could not be created.' });
            }

            if (customerId) {
                const payload = await service.GetOrderPayload(customerId, data, 'CREATE_ORDER');
                PublishMessage(channel, CUSTOMER_SERVICE, JSON.stringify(payload));
            } else if (resolvedEmail) {
                PublishMessage(channel, MAILING_SERVICE, JSON.stringify({
                    event: 'ORDER_CREATED',
                    data: {
                        to: resolvedEmail,
                        name: resolvedName,
                        order: data,
                    },
                }));
            }

            return res.status(201).json(data);
        } catch (err) {
            return next(err);
        }
    });

    app.get('/orders', OptionalAuth, async (req, res, next) => {
        try {
            const customerId = req.user ? req.user._id : null;
            const email = req.query.email || (req.user && req.user.email) || null;
            if (!customerId && !email) {
                return res.status(200).json([]);
            }
            const { data } = await service.GetOrders(customerId, email);
            return res.status(200).json(data);
        } catch (err) {
            return next(err);
        }
    });

    app.put('/cart', UserAuth, async (req, res, next) => {
        try {
            const { _id } = req.user;
            const product = req.body.product || req.body;
            const qty = Math.max(1, parseInt(req.body.qty || 1, 10));
            const { data } = await service.ManageCart(_id, product, qty, false);
            return res.status(200).json(data);
        } catch (err) {
            return next(err);
        }
    });

    app.delete('/cart/:id', UserAuth, async (req, res, next) => {
        try {
            const { _id } = req.user;
            const productId = req.params.id;
            const { data } = await service.ManageCart(_id, { _id: productId }, 0, true);
            return res.status(200).json(data);
        } catch (err) {
            return next(err);
        }
    });
    
    app.get('/cart', UserAuth, async (req, res, next) => {
        try {
            const { _id } = req.user;
            const { data } = await service.GetCart({ _id });
            return res.status(200).json(data);
        } catch (err) {
            return next(err);
        }
    });

    app.get('/whoami', (req, res) => {
        return res.status(200).json({ msg: '/shopping : I am Shopping Service' });
    });
};
