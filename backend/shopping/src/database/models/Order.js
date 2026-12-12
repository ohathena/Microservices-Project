const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const OrderSchema = new Schema({
    orderId: { type: String },
    customerId: { type: String },
    customerEmail: { type: String },
    customerName: { type: String },
    amount: { type: Number },
    discount: { type: Number, default: 0 },
    promoCode: { type: String, default: '' },
    status: { type: String },
    paymentMethod: { type: String, default: 'CARD' },
    paymentStatus: { type: String, default: 'Pending' },
    txnNumber: { type: String },
    shippingAddress: {
        fullName: String,
        email: String,
        phone: String,
        street: String,
        city: String,
        postalCode: String,
        country: String,
    },
    items: [
        {   
            product: {
                _id: { type: String, require: true},
                name: { type: String },
                desc: { type: String },
                banner: { type: String },
                type: { type: String },
                unit: { type: Number },
                price: { type: Number },
                suplier: { type: String },
            } ,
            unit: { type: Number, require: true} 
        }
    ]
},
{
    toJSON: {
        transform(doc, ret){
            delete ret.__v;
        }
    },
    timestamps: true
});

module.exports =  mongoose.model('order', OrderSchema);
