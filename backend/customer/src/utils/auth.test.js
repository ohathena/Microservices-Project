const jwt = require("jsonwebtoken");
const { GenerateSignature } = require("./index");

test("supports short-lived admin sessions", async () => {
  const token = await GenerateSignature({ role: "admin" }, "8h");
  const payload = jwt.decode(token);

  expect(payload.exp - payload.iat).toBe(8 * 60 * 60);
});
