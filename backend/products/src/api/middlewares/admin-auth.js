const axios = require("axios");
const { CUSTOMER_SERVICE_URL } = require("../../config");

module.exports = async (req, res, next) => {
  const authorization = req.get("Authorization");
  if (!authorization) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const customerServiceUrl = CUSTOMER_SERVICE_URL.replace(/\/$/, "");
    const { data } = await axios.get(`${customerServiceUrl}/admin/verify`, {
      headers: { Authorization: authorization },
      timeout: 5000,
    });
    if (!data || data.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
    req.admin = data;
    return next();
  } catch (error) {
    const status = error.response && error.response.status;
    if (status === 401 || status === 403) {
      return res.status(status).json({ error: "Admin access required" });
    }
    console.error("Admin authorization service unavailable:", error.message);
    return res.status(503).json({ error: "Admin authorization service unavailable" });
  }
};
