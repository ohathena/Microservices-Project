const mongoose = require('mongoose');
const { OrderModel, CartModel } = require('../models');
const { v4: uuidv4 } = require('uuid');

//Dealing with data base operations
class ShoppingRepository {

    async Orders(customerId, email){
        const query = customerId
            ? { customerId }
            : email
                ? { customerEmail: email }
                : null;
        if (!query) return [];
        const orders = await OrderModel.find(query).sort({ createdAt: -1 });
        return orders;
    }

    async Cart(customerId){

        const cartItems = await CartModel.find({ customerId: customerId });


        if(cartItems){
            return cartItems;
        }

        throw new Error('Data Not found!');
    }

    async AddCartItem(customerId,item,qty,isRemove){
 
            // return await CartModel.deleteMany();
 
            const cart = await CartModel.findOne({ customerId: customerId })

            const { _id } = item;

            if(cart){
                
                let isExist = false;

                let cartItems = cart.items;


                if(cartItems.length > 0){

                    cartItems.map(item => {
                                                
                        if(item.product._id.toString() === _id.toString()){
                            if(isRemove){
                                cartItems.splice(cartItems.indexOf(item), 1);
                             }else{
                               item.unit = qty;
                            }
                             isExist = true;
                        }
                    });
                } 
                
                if(!isExist && !isRemove){
                    cartItems.push({product: { ...item}, unit: qty });
                }

                cart.items = cartItems;

                return await cart.save()
 
            }else{

               return await CartModel.create({
                    customerId,
                    items:[{product: { ...item}, unit: qty }]
                })
            }

        
    }
 
    async CreateNewOrder(customerId, orderInput = {}){
        const {
            txnNumber,
            paymentMethod = 'CARD',
            shippingAddress = null,
            customerEmail = '',
            customerName = '',
            items: directItems = null,
            promoCode = '',
            discount = 0,
        } = typeof orderInput === 'string' ? { txnNumber: orderInput } : orderInput;

        const cart = customerId ? await CartModel.findOne({ customerId }) : null;
        let orderItems = [];

        if (Array.isArray(directItems) && directItems.length > 0) {
            orderItems = directItems.map((entry) => {
                const prod = entry.product || entry;
                return {
                    product: {
                        _id: String(prod._id || prod.id || uuidv4()),
                        name: prod.name || 'Product',
                        desc: prod.desc || prod.specs || '',
                        banner: prod.banner || prod.image || '',
                        type: prod.type || 'hardware',
                        unit: Number(prod.unit || 1),
                        price: Number(prod.price || 0),
                        suplier: prod.suplier || 'cradle. Direct',
                    },
                    unit: Math.max(1, parseInt(entry.unit || entry.quantity || 1, 10)),
                };
            });
        } else if (cart && cart.items && cart.items.length > 0) {
            orderItems = cart.items;
        }

        if (orderItems.length === 0) {
            return {};
        }

        let subtotal = 0;
        orderItems.forEach((item) => {
            subtotal += Number(item.product.price || 0) * Number(item.unit || 1);
        });

        const appliedDiscount = Math.max(0, Number(discount || 0));
        const amount = Number(Math.max(0, subtotal - appliedDiscount).toFixed(2));
        const normalizedMethod = String(paymentMethod || 'CARD').toUpperCase();
        const isCod = normalizedMethod === 'COD';
        const resolvedPaymentStatus = isCod
            ? 'Pending (Pay on Delivery)'
            : 'Demo payment (no charge)';
        const resolvedTxn = txnNumber || `${isCod ? 'COD' : 'TXN'}-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const orderId = `CRD-${uuidv4().slice(0, 8).toUpperCase()}`;

        const order = new OrderModel({
            orderId,
            customerId: customerId || `guest-${uuidv4().slice(0, 8)}`,
            customerEmail: customerEmail || (shippingAddress && shippingAddress.email) || '',
            customerName: customerName || (shippingAddress && shippingAddress.fullName) || 'Customer',
            amount,
            discount: appliedDiscount,
            promoCode,
            status: isCod ? 'confirmed_cod' : 'received',
            paymentMethod: normalizedMethod,
            paymentStatus: resolvedPaymentStatus,
            txnNumber: resolvedTxn,
            shippingAddress: shippingAddress || undefined,
            items: orderItems,
        });

        const orderResult = await order.save();

        if (cart && cart.items && cart.items.length > 0) {
            cart.items = [];
            await cart.save();
        }

        return orderResult;
    }

}

module.exports = ShoppingRepository;
