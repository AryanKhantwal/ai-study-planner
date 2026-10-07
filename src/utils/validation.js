export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function validateSignup({ name, email, password, confirmPassword }) {
  const errors = {};
  if (!name?.trim()) errors.name = "Enter your full name.";
  else if (name.trim().length < 2) errors.name = "Name looks too short.";

  if (!email?.trim()) errors.email = "Enter your email.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address.";

  if (!password) errors.password = "Enter a password.";
  else if (password.length < 6) errors.password = "Use at least 6 characters.";

  if (confirmPassword !== undefined) {
    if (!confirmPassword) errors.confirmPassword = "Confirm your password.";
    else if (confirmPassword !== password) errors.confirmPassword = "Passwords don't match.";
  }

  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email?.trim()) errors.email = "Enter your email.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Enter your password.";
  return errors;
}
