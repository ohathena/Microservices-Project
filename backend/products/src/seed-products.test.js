const { buildProducts, CATEGORIES, PRODUCTS_PER_CATEGORY } = require("./seed-products");

test("builds 20 distinct products with unique artwork for every category", () => {
  const products = buildProducts();

  for (const category of CATEGORIES) {
    const categoryProducts = products.filter(({ type }) => type === category.type);
    expect(categoryProducts).toHaveLength(PRODUCTS_PER_CATEGORY);
    expect(new Set(categoryProducts.map(({ name }) => name)).size).toBe(PRODUCTS_PER_CATEGORY);
  }

  expect(products).toHaveLength(CATEGORIES.length * PRODUCTS_PER_CATEGORY);
  expect(new Set(products.map(({ banner }) => banner)).size).toBe(products.length);
});
