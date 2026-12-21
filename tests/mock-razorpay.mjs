import { randomUUID } from "node:crypto";
const orders = new Map();
globalThis.fetch = async (url, init) => {
  if (url === "https://api.razorpay.com/v1/orders") {
    const order = {
      ...JSON.parse(init.body),
      id: "order_" + randomUUID().replaceAll("-", ""),
    };
    orders.set(order.id, order);
    return Response.json(order);
  }
  if (url.startsWith("https://api.razorpay.com/v1/payments/")) {
    const id = url.split("/").pop(),
      order_id = id.replace("pay_", "order_");
    return Response.json({
      id,
      order_id,
      amount: orders.get(order_id)?.amount,
      currency: "INR",
      status: "captured",
    });
  }
  throw Error("Unexpected external request");
};
