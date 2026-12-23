export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (
    error?.name === "JsonWebTokenError" ||
    error?.name === "TokenExpiredError"
  ) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  if (error?.code === 11000) {
    return res
      .status(409)
      .json({ message: "Username or email already exists" });
  }

  if (error?.name === "ValidationError" && error?.errors) {
    const details = {};
    for (const [field, fieldError] of Object.entries(error.errors)) {
      details[field] = fieldError.message;
    }
    return res.status(400).json({
      message: "Invalid registration input",
      details,
    });
  }

  if (typeof error?.status === "number") {
    return res.status(error.status).json({
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
  }

  console.error("Unhandled request error", {
    name: error?.name,
    code: error?.code,
  });
  return res.status(500).json({ message: "Internal server error" });
}
