const nodemailer = require("nodemailer");
const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASSWORD,
  MAIL_FROM,
} = require("../config");

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth:
    SMTP_USER && SMTP_PASSWORD
      ? {
          user: SMTP_USER,
          pass: SMTP_PASSWORD,
        }
      : undefined,
});

function welcomeEmailTemplate({ name }) {
  return {
    subject: "Welcome to Cradle Store!",
    html: `
        <html>
        <body style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Welcome, ${name}!</h2>
          <p>Thank you for joining Cradle.</p>
          <p>Your account is ready to use.</p>
        </body>
      </html>`,
  };
}

function orderConfirmationEmailTemplate({ name, order }) {
    const items = Array.isArray(order.items) ? order.items : [];
    const itemRows = items
        .map(({ product, unit }) => `
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e5e5;">${product?.name || "Product"}</td>
            <td style="padding: 8px; border: 1px solid #e5e5e5; text-align: center;">${unit || 0}</td>
            <td style="padding: 8px; border: 1px solid #e5e5e5; text-align: right;">$${Number(product?.price || 0).toFixed(2)}</td>
          </tr>`)
        .join("");

    const addr = order.shippingAddress;
    const addressHtml = addr
        ? `<p style="margin: 8px 0; color: #444;"><strong>Shipping To:</strong> ${addr.fullName || name}, ${addr.street || ""}, ${addr.city || ""} ${addr.postalCode || ""}, ${addr.country || ""}</p>`
        : "";

    const paymentLabel = order.paymentMethod || "Online Payment";
    const paymentStatus = order.paymentStatus || (paymentLabel === "COD" ? "Pending (Cash on Delivery)" : "Paid");

    return {
        subject: `Order Confirmation #${order.orderId || "Cradle Store"}`,
        html: `
          <html>
            <body style="font-family: Arial, sans-serif; padding: 24px; color: #111111; background-color: #ffffff;">
              <h2 style="margin-bottom: 8px;">Thank you for your order, ${name}!</h2>
              <p style="color: #444;">Your order <strong>${order.orderId || "has been received"}</strong> is confirmed.</p>
              <div style="background: #f6f6f4; padding: 14px 18px; border-radius: 8px; margin: 16px 0;">
                <p style="margin: 4px 0;"><strong>Payment Method:</strong> ${paymentLabel}</p>
                <p style="margin: 4px 0;"><strong>Payment Status:</strong> ${paymentStatus}</p>
                ${order.txnNumber ? `<p style="margin: 4px 0;"><strong>Reference:</strong> ${order.txnNumber}</p>` : ""}
                <p style="margin: 4px 0;"><strong>Total Amount:</strong> $${Number(order.amount || 0).toFixed(2)}</p>
                ${addressHtml}
              </div>
              ${itemRows ? `
                <table style="width: 100%; border-collapse: collapse; margin-top: 12px;">
                  <thead>
                    <tr style="background: #111111; color: #ffffff;">
                      <th style="padding: 8px; text-align: left;">Product</th>
                      <th style="padding: 8px; text-align: center;">Qty</th>
                      <th style="padding: 8px; text-align: right;">Price</th>
                    </tr>
                  </thead>
                  <tbody>${itemRows}</tbody>
                </table>` : ""}
              <p style="margin-top: 20px; font-size: 12px; color: #666;">cradle. Direct-to-Consumer Hardware</p>
            </body>
          </html>`,
    };
}

async function sendEmail({ to, subject, html }) {
    await transporter.sendMail({
        from: MAIL_FROM,
        to,
        subject,
        html,
    });
}

async function handleMailEvent(payload) {
    const { event, data } = payload;

    switch (event) {
        case "USER_REGISTERED": {
            if (!data || !data.to) {
                throw new Error("Missing recipient email");
            }

            const template = welcomeEmailTemplate({ name: data.name || "Customer",});

            await sendEmail({
                to: data.to,
                subject: template.subject,
                html: template.html,
            });

            return;
        }

        case "ORDER_CREATED": {
            if (!data || !data.to || !data.order) {
                throw new Error("Missing order email data");
            }

            const template = orderConfirmationEmailTemplate({
                name: data.name || "Customer",
                order: data.order,
            });

            await sendEmail({
                to: data.to,
                subject: template.subject,
                html: template.html,
            });

            return;
        }

        default:
            console.log(`No email template for event: ${event}`);
            return;
    }
}

module.exports = { handleMailEvent };
