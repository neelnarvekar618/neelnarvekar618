// Test-only transport. A private IPC channel stands in for the recipient handset.
globalThis.fetch = async (url, opts) => {
  if (
    url !== "https://textbelt.com/text" ||
    opts.method !== "POST" ||
    opts.body.get("key") !== "textbelt"
  )
    throw Error("Wrong endpoint or key");
  const phone = opts.body.get("phone");
  if (phone === "+919876543211")
    return Response.json({ success: false, quotaRemaining: 0 });
  if (phone === "+919876543212")
    return Response.json({ success: false, error: "Unavailable" });
  if (phone !== "+919876543210") throw Error("Wrong recipient");
  const code = opts.body.get("message").match(/code: (\d{6})\./)[1];
  process.send(code);
  return Response.json({ success: true, quotaRemaining: 0 });
};
