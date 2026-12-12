jest.mock("../config", () => ({ APP_SECRET: "a".repeat(40) }));
jest.mock("../services/customer-service");
jest.mock("./middlewares/auth", () => jest.fn());
jest.mock("../utils", () => ({ SubscribeMessage: jest.fn() }));

const CustomerService = require("../services/customer-service");
const registerCustomerRoutes = require("./customer");

function createRoute(role, tokenRole = null) {
  const service = {
    GetProfile: jest.fn().mockResolvedValue({
      data: { _id: "staff-id", role },
    }),
  };
  CustomerService.mockImplementation(() => service);

  const routes = new Map();
  const app = {
    post: jest.fn(),
    get: (path, ...handlers) => routes.set(path, handlers),
  };
  registerCustomerRoutes(app, null);

  const [, handler] = routes.get("/admin/verify");
  const req = { user: { _id: "staff-id", role: tokenRole } };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };

  return { handler, req, res, service };
}

test("confirms the current database role for admins", async () => {
  const { handler, req, res, service } = createRoute("admin", "admin");

  await handler(req, res);

  expect(service.GetProfile).toHaveBeenCalledWith("staff-id");
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ id: "staff-id", role: "admin" });
});

test("denies customer accounts", async () => {
  const { handler, req, res } = createRoute("customer", "admin");

  await handler(req, res);

  expect(res.status).toHaveBeenCalledWith(403);
  expect(res.json).toHaveBeenCalledWith({ error: "Admin access required" });
});

test("requires a fresh admin token after role promotion", async () => {
  const { handler, req, res } = createRoute("admin", undefined);

  await handler(req, res);

  expect(res.status).toHaveBeenCalledWith(403);
  expect(res.json).toHaveBeenCalledWith({ error: "Admin access required" });
});
