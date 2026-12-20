// Loaded only by the isolated production-mode test process. No SMS leaves this machine.
globalThis.fetch = async (url, opts) => {
  if (!url.startsWith("https://verify.twilio.com/v2/Services/VA_test/"))
    throw Error("Unexpected connection");
  const valid = opts.body.get("To") === "+919876543210";
  const status = !valid
    ? "failed"
    : url.endsWith("/Verifications")
      ? "pending"
      : opts.body.get("Code") === "605713"
        ? "approved"
        : "pending";
  return Response.json({ status });
};
