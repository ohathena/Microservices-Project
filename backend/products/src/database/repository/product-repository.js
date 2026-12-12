const { ProductModel } = require("../models");

//Dealing with data base operations
class ProductRepository {


    async CreateProduct({ name, desc, type, unit,price, available, suplier, banner }){
        if (!name || !type || price === undefined) {
            throw new Error('name, type, and price are required');
        }

        const product = new ProductModel({
            name, desc, type, unit,price, available, suplier, banner
        })

    //    return await ProductModel.findByIdAndDelete('607286419f4a1007c1fa7f40');

        const productResult = await product.save();
        return productResult;
    }


     async Products({ page, limit, category, search } = {}){
        const filter = {};
        if (category && category !== 'all') {
            filter.type = category;
        }
        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(escapedSearch, 'i');
            filter.$or = [{ name: regex }, { desc: regex }, { type: regex }];
        }

        const total = await ProductModel.countDocuments(filter);
        let query = ProductModel.find(filter).sort({ _id: 1 });

        if (limit && Number(limit) > 0) {
            const pageNum = Math.max(1, Number(page) || 1);
            const limitNum = Math.min(100, Number(limit));
            query = query.skip((pageNum - 1) * limitNum).limit(limitNum);
        }

        const items = await query.exec();
        const categories = await ProductModel.distinct('type');
        return { items, total, categories };
    }
   
    async FindById(id){
        
       return await ProductModel.findById(id);

    }

    async UpdateProduct(id, productInputs) {
        return await ProductModel.findByIdAndUpdate(id, productInputs, {
            new: true,
            runValidators: true,
        });
    }

    async DeleteProduct(id) {
        return await ProductModel.findByIdAndDelete(id);
    }

    async FindByCategory(category){

        const products = await ProductModel.find({ type: category});

        return products;
    }

    async FindSelectedProducts(selectedIds){
        const products = await ProductModel.find().where('_id').in(selectedIds.map(_id => _id)).exec();
        return products;
    }
    
}

module.exports = ProductRepository;
