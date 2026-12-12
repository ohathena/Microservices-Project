const { getProductInput } = require("./products");

test("accepts HTTPS image URLs and strips unsupported fields", () => {
  const result = getProductInput({
    name: "Keyboard",
    type: "keyboards",
    price: 99,
    banner: "https://cdn.example.com/keyboard.jpg",
    role: "admin",
    _id: "attacker-controlled",
  });

  expect(result).toEqual({
    product: {
      name: "Keyboard",
      type: "keyboards",
      price: 99,
      banner: "https://cdn.example.com/keyboard.jpg",
    },
  });
});

test("rejects unsafe image URLs and invalid stock values", () => {
  expect(getProductInput({
    name: "Keyboard",
    type: "keyboards",
    price: 99,
    banner: "javascript:alert(1)",
  })).toEqual({ error: "banner must be an HTTPS URL or a local /images/ path" });

  expect(getProductInput({
    name: "Keyboard",
    type: "keyboards",
    price: 99,
    unit: -1,
  })).toEqual({ error: "unit must be a non-negative integer" });
});
