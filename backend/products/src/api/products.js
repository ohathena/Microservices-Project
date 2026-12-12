const { CUSTOMER_SERVICE, SHOPPING_SERVICE } = require("../config");
const ProductService = require("../services/product-service");
const {
  PublishCustomerEvent,
  PublishShoppingEvent,
  PublishMessage,
} = require("../utils");
const UserAuth = require("./middlewares/auth");
const AdminAuth = require("./middlewares/admin-auth");

const PRODUCT_FIELDS = ["name", "desc", "type", "unit", "price", "available", "suplier", "banner"];

function isSafeBanner(value) {
  if (value.length > 2048) return false;
  if (/^\/images\/[A-Za-z0-9._/-]+$/.test(value) && !value.split("/").includes("..")) {
    return true;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function getProductInput(body, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "A product object is required" };
  }

  const product = {};
  for (const field of PRODUCT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      product[field] = body[field];
    }
  }

  for (const field of ["name", "desc", "type", "suplier", "banner"]) {
    if (product[field] !== undefined && typeof product[field] !== "string") {
      return { error: `${field} must be a string` };
    }
  }
  for (const field of ["name", "type", "desc", "suplier", "banner"]) {
    if (typeof product[field] === "string") product[field] = product[field].trim();
  }
  if (!partial && (!product.name || !product.type || product.price === undefined)) {
    return { error: "name, type, and price are required" };
  }
  if (product.name && product.name.length > 160) return { error: "name is too long" };
  if (product.type && product.type.length > 80) return { error: "type is too long" };
  if (product.desc && product.desc.length > 2000) return { error: "description is too long" };
  if (product.suplier && product.suplier.length > 120) return { error: "supplier is too long" };
  if (product.price !== undefined && (typeof product.price !== "number" || !Number.isFinite(product.price) || product.price < 0)) {
    return { error: "price must be a non-negative number" };
  }
  if (product.unit !== undefined && (!Number.isInteger(product.unit) || product.unit < 0)) {
    return { error: "unit must be a non-negative integer" };
  }
  if (product.available !== undefined && typeof product.available !== "boolean") {
    return { error: "available must be a boolean" };
  }
  if (product.banner && !isSafeBanner(product.banner)) {
    return { error: "banner must be an HTTPS URL or a local /images/ path" };
  }

  return { product };
}

module.exports = (app, channel) => {
  const service = new ProductService();

  app.post("/product/create", AdminAuth, async (req, res, next) => {
    try {
      const { product, error } = getProductInput(req.body);
      if (error) return res.status(400).json({ error });
      const { data } = await service.CreateProduct(product);
      return res.status(201).json(data);
    } catch (error) {
      return next(error);
    }
  });

  app.patch("/admin/products/:id", AdminAuth, async (req, res, next) => {
    try {
      const { product, error } = getProductInput(req.body, true);
      if (error) return res.status(400).json({ error });
      if (!Object.keys(product).length) {
        return res.status(400).json({ error: "At least one product field is required" });
      }

      const { data } = await service.UpdateProduct(req.params.id, product);
      if (!data) return res.status(404).json({ error: "Product not found" });
      return res.status(200).json(data);
    } catch (error) {
      if (error.name === "CastError") {
        return res.status(404).json({ error: "Product not found" });
      }
      return next(error);
    }
  });

  app.delete("/admin/products/:id", AdminAuth, async (req, res, next) => {
    try {
      const { data } = await service.DeleteProduct(req.params.id);
      if (!data) return res.status(404).json({ error: "Product not found" });
      return res.status(200).json({ deleted: true });
    } catch (error) {
      if (error.name === "CastError") {
        return res.status(404).json({ error: "Product not found" });
      }
      return next(error);
    }
  });

  app.get("/whoami", (req, res) => {
    return res.status(200).json({
      service: "Products Service",
      database: "MongoDB",
      status: "healthy",
    });
  });

  app.get("/", async (req, res, next) => {
    try {
      const { page, limit, category, search } = req.query;
      const { data } = await service.GetProducts({ page, limit, category, search });
      return res.status(200).json(data);
    } catch (error) {
      return next(error);
    }
  });

  app.get("/category/:type", async (req, res, next) => {
    const type = req.params.type;

    try {
      const { data } = await service.GetProductsByCategory(type);
      return res.status(200).json(data);
    } catch (error) {
      return res.status(404).json({ error });
    }
  });

  app.get("/:id", async (req, res, next) => {
    const productId = req.params.id;

    try {
      const { data } = await service.GetProductDescription(productId);
      if (!data) {
        return res.status(404).json({ error: "Product not found" });
      }
      return res.status(200).json(data);
    } catch (error) {
      if (error.name === "CastError") {
        return res.status(404).json({ error: "Product not found" });
      }
      return next(error);
    }
  });

  app.post("/ids", async (req, res, next) => {
    try {
      const { ids } = req.body;
      const products = await service.GetSelectedProducts(ids);
      return res.status(200).json(products);
    } catch (error) {
      return next(error);
    }
  });

  app.put("/wishlist", UserAuth, async (req, res, next) => {
    const { _id } = req.user;

    const { data } = await service.GetProductPayload(
      _id,
      { productId: req.body._id },
      "ADD_TO_WISHLIST"
    );

    // PublishCustomerEvent(data);
    PublishMessage(channel, CUSTOMER_SERVICE, JSON.stringify(data));

    res.status(200).json(data.data.product);
  });

  app.delete("/wishlist/:id", UserAuth, async (req, res, next) => {
    const { _id } = req.user;
    const productId = req.params.id;

    const { data } = await service.GetProductPayload(
      _id,
      { productId },
      "REMOVE_FROM_WISHLIST"
    );
    // PublishCustomerEvent(data);
    PublishMessage(channel, CUSTOMER_SERVICE, JSON.stringify(data));

    res.status(200).json(data.data.product);
  });

  app.put("/cart", UserAuth, async (req, res, next) => {
    const { _id } = req.user;

    const { data } = await service.GetProductPayload(
      _id,
      { productId: req.body._id, qty: req.body.qty },
      "ADD_TO_CART"
    );

    // PublishCustomerEvent(data);
    // PublishShoppingEvent(data);

    PublishMessage(channel, CUSTOMER_SERVICE, JSON.stringify(data));
    PublishMessage(channel, SHOPPING_SERVICE, JSON.stringify(data));

    const response = { product: data.data.product, unit: data.data.qty };

    res.status(200).json(response);
  });

  app.delete("/cart/:id", UserAuth, async (req, res, next) => {
    const { _id } = req.user;
    const productId = req.params.id;

    const { data } = await service.GetProductPayload(
      _id,
      { productId },
      "REMOVE_FROM_CART"
    );

    // PublishCustomerEvent(data);
    // PublishShoppingEvent(data);

    PublishMessage(channel, CUSTOMER_SERVICE, JSON.stringify(data));
    PublishMessage(channel, SHOPPING_SERVICE, JSON.stringify(data));

    const response = { product: data.data.product, unit: data.data.qty };

    res.status(200).json(response);
  });

};

module.exports.getProductInput = getProductInput;
