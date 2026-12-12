jest.mock('../models', () => ({
    OrderModel: class {
        constructor(order) {
            Object.assign(this, order);
        }

        async save() {
            return this;
        }
    },
    CartModel: {
        findOne: jest.fn().mockResolvedValue(null),
    },
}));

const ShoppingRepository = require('./shopping-repository');

describe('ShoppingRepository.CreateNewOrder', () => {
    test('does not trust client-supplied paid status for simulated card payments', async () => {
        const repository = new ShoppingRepository();
        const order = await repository.CreateNewOrder(null, {
            paymentMethod: 'CARD',
            paymentStatus: 'Paid',
            items: [{ product: { _id: 'sku-1', name: 'Demo product', price: 10 }, unit: 1 }],
        });

        expect(order.paymentStatus).toBe('Demo payment (no charge)');
    });

    test('keeps cash-on-delivery orders pending', async () => {
        const repository = new ShoppingRepository();
        const order = await repository.CreateNewOrder(null, {
            paymentMethod: 'COD',
            paymentStatus: 'Paid',
            items: [{ product: { _id: 'sku-1', name: 'Demo product', price: 10 }, unit: 1 }],
        });

        expect(order.paymentStatus).toBe('Pending (Pay on Delivery)');
    });
});
