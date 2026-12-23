export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : email;
}

export function normalizeUsername(username) {
  return typeof username === "string"
    ? username.trim().toLowerCase()
    : username;
}

export function validateRegistrationInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    const error = new Error("Registration input must be an object");
    error.name = "ValidationError";
    error.status = 400;
    throw error;
  }

  const username = normalizeUsername(body.username);
  const email = normalizeEmail(body.email);
  const password = body.password;
  const errors = {};

  if (typeof username !== "string" || !/^[\w.-]{3,30}$/.test(username)) {
    errors.username =
      "Username must be 3-30 characters and contain only letters, numbers, dots, underscores, or hyphens";
  }

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "A valid email is required";
  }

  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    errors.password = "Password must be 12-128 characters";
  }

  if (Object.keys(errors).length > 0) {
    const error = new Error("Invalid registration input");
    error.name = "ValidationError";
    error.status = 400;
    error.details = errors;
    throw error;
  }

  return { username, email, password };
}
