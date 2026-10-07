
export function notFoundApi(_req, res) {
  res.status(404).json({ error: "That API route does not exist.", code: "NOT_FOUND" });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === "ValidationError") {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ error: first?.message || "Invalid data.", code: "VALIDATION_ERROR" });
  }
  if (err?.name === "CastError") {
    return res.status(400).json({ error: "Invalid value sent to the server.", code: "BAD_VALUE" });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: "That item already exists.", code: "DUPLICATE" });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: "That request is too large.", code: "TOO_LARGE" });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Something went wrong on the server.", code: "SERVER_ERROR" });
}
