const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const ProductSchema = new Schema({
    name: { type: String, required: true, trim: true },
    desc: String,
    banner: String,
    type: { type: String, required: true, trim: true },
    unit: Number,
    price: { type: Number, required: true, min: 0 },
    available: { type: Boolean, default: true },
    suplier: { type: String, default: 'cradle. Direct' }
});

module.exports =  mongoose.model('product', ProductSchema);