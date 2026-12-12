const artworkFor = require("./product-artwork");

test("returns distinct SVG artwork and escapes product names", () => {
  const first = artworkFor('<script>alert("x")</script>', "keyboards");
  const second = artworkFor("KeyForge TKL", "keyboards");

  expect(first).toMatch(/^data:image\/svg\+xml,/);
  expect(decodeURIComponent(first)).toContain("&lt;script&gt;");
  expect(first).not.toBe(second);
});
