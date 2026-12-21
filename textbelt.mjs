import {
  randomInt,
  randomBytes,
  createHmac,
  timingSafeEqual,
} from "node:crypto";

// Only the free shared key is allowed. Never retry using a paid account.
const secret = process.env.PHONE_KEY
  ? createHmac("sha256", process.env.PHONE_KEY)
      .update("textbelt-challenge-v1")
      .digest()
  : randomBytes(32);
const digest = (id, code) =>
  createHmac("sha256", secret)
    .update(id + ":" + code)
    .digest();
export function matches(id, code, expected) {
  return /^\d{6}$/.test(code) && timingSafeEqual(digest(id, code), expected);
}
export async function sendCode(id, phone) {
  const code = String(randomInt(100000, 1000000));
  let response, data;
  try {
    response = await fetch("https://textbelt.com/text", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(9000),
      body: new URLSearchParams({
        phone: "+91" + phone,
        key: "textbelt",
        message:
          "MR MART login code: " +
          code +
          ". Expires in 5 minutes. Do not share this code.",
      }),
    });
    if (response.status !== 429) data = await response.json();
  } catch {
    throw Object.assign(Error("SMS service unavailable. Try again later."), {
      http: 503,
    });
  }
  if (
    response.status === 429 ||
    (data?.success === false &&
      (data.quotaRemaining === 0 ||
        /quota|limit|one free/i.test(data.error || "")))
  ) {
    throw Object.assign(
      Error("Free SMS limit reached. Please try again tomorrow."),
      { http: 429 },
    );
  }
  if (!response.ok || data?.success !== true)
    throw Object.assign(
      Error("SMS could not be sent. Check your number or try later."),
      { http: 503 },
    );
  return digest(id, code);
}
