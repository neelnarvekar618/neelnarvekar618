import { createHmac, timingSafeEqual } from "node:crypto";

function credentials() {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id?.startsWith("rzp_test_") || !secret) throw new Error("Razorpay test credentials required");
  return { id, secret };
}
function verify(secret, payload, signature) {
  if (typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(payload).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
async function request(path, body) {
  const { id, secret } = credentials();
  const response = await fetch("https://api.razorpay.com/v1/" + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
    headers: { Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64"), "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  if (!response.ok) throw new Error("Razorpay request failed");
  return response.json();
}
export async function createTestOrder(amountPaise, receipt) {
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 100 || typeof receipt !== "string" || !/^[a-zA-Z0-9_-]{1,40}$/.test(receipt)) throw new Error("Invalid order");
  const order = await request("orders", { amount: amountPaise, currency: "INR", receipt });
  if (order.amount !== amountPaise || order.currency !== "INR" || !/^order_[a-zA-Z0-9]+$/.test(order.id)) throw new Error("Unexpected gateway order");
  return { orderId: order.id, amount: order.amount, currency: order.currency, keyId: credentials().id };
}
export async function verifyCapturedPayment({ orderId, paymentId, signature, amountPaise }) {
  if (!/^order_[a-zA-Z0-9]+$/.test(orderId) || !/^pay_[a-zA-Z0-9]+$/.test(paymentId) || !Number.isSafeInteger(amountPaise) || amountPaise < 100) return false;
  if (!verify(credentials().secret, orderId + "|" + paymentId, signature)) return false;
  const payment = await request("payments/" + paymentId);
  return payment.id === paymentId && payment.order_id === orderId && payment.amount === amountPaise && payment.currency === "INR" && payment.status === "captured";
}
export function verifyWebhook(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  return !!secret && Buffer.isBuffer(rawBody) && verify(secret, rawBody, signature);
}
