const { ProductRepository } = require("../database");
const { FormateData } = require("../utils");
const artworkFor = require("../utils/product-artwork");

// All Business logic will be here
class ProductService {

    constructor(){
        this.repository = new ProductRepository();
    }
    

    async CreateProduct(productInputs){
        const product = { ...productInputs };
        if (!product.banner) {
            product.banner = artworkFor(product.name, product.type);
        }
        const productResult = await this.repository.CreateProduct(product)
        return FormateData(productResult);
    }

    async UpdateProduct(productId, productInputs) {
        const updates = { ...productInputs };
        if (!updates.banner) {
            const current = await this.repository.FindById(productId);
            if (!current) return { data: null };
            updates.banner = artworkFor(
                updates.name || current.name,
                updates.type || current.type,
            );
        }
        return { data: await this.repository.UpdateProduct(productId, updates) };
    }

    async DeleteProduct(productId) {
        return { data: await this.repository.DeleteProduct(productId) };
    }

    async GetProducts(query = {}){
        const { items: products, total, categories } = await this.repository.Products(query);
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Number(query.limit) > 0 ? Math.min(100, Number(query.limit)) : total;
        
        return FormateData({
            products,
            categories,
            total,
            page,
            totalPages: limit > 0 ? Math.ceil(total / limit) : 1
        });
    }

    async GetProductDescription(productId){
        
        const product = await this.repository.FindById(productId);
        return FormateData(product)
    }

    async GetProductsByCategory(category){

        const products = await this.repository.FindByCategory(category);
        return FormateData(products)

    }

    async GetSelectedProducts(selectedIds){
        if (!Array.isArray(selectedIds)) {
            throw new Error("ids must be an array");
        }
        const products = await this.repository.FindSelectedProducts(selectedIds);
        return FormateData(products);
    }

    async GetProductPayload(userId,{ productId, qty },event){

         const product = await this.repository.FindById(productId);

        if(product){
             const payload = { 
                event: event,
                data: { userId, product, qty}
            };
 
             return FormateData(payload)
        }else{
            return FormateData({error: 'No product Available'});
        }

    }
 

}

module.exports = ProductService;
