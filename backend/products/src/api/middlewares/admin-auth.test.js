jest.mock("axios");

const axios = require("axios");
const AdminAuth = require("./admin-auth");

function response() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

test("requires an authenticated request", async () => {
  const res = response();
  const next = jest.fn();

  await AdminAuth({ get: () => undefined }, res, next);

  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
  expect(axios.get).not.toHaveBeenCalled();
});

test("checks admin role with the customer service before continuing", async () => {
  axios.get.mockResolvedValue({ data: { id: "staff-id", role: "admin" } });
  const req = { get: () => "Bearer staff-token" };
  const res = response();
  const next = jest.fn();

  await AdminAuth(req, res, next);

  expect(axios.get).toHaveBeenCalledWith(
    expect.stringMatching(/\/admin\/verify$/),
    expect.objectContaining({
      headers: { Authorization: "Bearer staff-token" },
      timeout: 5000,
    }),
  );
  expect(req.admin).toEqual({ id: "staff-id", role: "admin" });
  expect(next).toHaveBeenCalledTimes(1);
});

test("rejects a response that does not confirm the admin role", async () => {
  axios.get.mockResolvedValue({ data: { id: "customer-id", role: "customer" } });
  const res = response();
  const next = jest.fn();

  await AdminAuth({ get: () => "Bearer customer-token" }, res, next);

  expect(res.status).toHaveBeenCalledWith(403);
  expect(next).not.toHaveBeenCalled();
});

test("denies non-admin users and fails closed if auth service is unavailable", async () => {
  const res = response();
  const next = jest.fn();
  axios.get.mockRejectedValueOnce({ response: { status: 403 } });

  await AdminAuth({ get: () => "Bearer customer-token" }, res, next);

  expect(res.status).toHaveBeenCalledWith(403);
  expect(next).not.toHaveBeenCalled();

  const errorLog = jest.spyOn(console, "error").mockImplementation(() => {});
  axios.get.mockRejectedValueOnce(new Error("offline"));
  const unavailableRes = response();

  await AdminAuth({ get: () => "Bearer staff-token" }, unavailableRes, next);

  expect(unavailableRes.status).toHaveBeenCalledWith(503);
  expect(next).not.toHaveBeenCalled();
  errorLog.mockRestore();
});
