// Keep these rules in sync with validate_email and validate_password in
// backend/validation.py, which enforces them.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;
const MAX_PASSWORD_BYTES = 72; // bcrypt limit
const SPECIAL_CHARACTERS = [..."!@#$%^&*?._-+"];
const specialList = SPECIAL_CHARACTERS.join(" ");

export const passwordRules = [
  { id: "length", label: "At least 5 characters", missing: "at least 5 characters", test: (value) => [...value].length >= 5 },
  { id: "letter", label: "A letter", missing: "a letter", test: (value) => /[A-Za-z]/.test(value) },
  { id: "number", label: "A number", missing: "a number", test: (value) => /[0-9]/.test(value) },
  { id: "special", label: `A special character: ${specialList}`, missing: `a special character (${specialList})`, test: (value) => SPECIAL_CHARACTERS.some((char) => value.includes(char)) },
];

// Each validator returns an error message, or "" when the value is valid.

export function validateEmail(value) {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  if (!email.includes("@")) return "Your email address is missing an @. It should look like name@example.com.";
  if (email.length > 255 || !EMAIL_PATTERN.test(email)) {
    return "Enter a valid email address, such as name@example.com.";
  }
  return "";
}

export function validateNewPassword(value) {
  if (!value) return "Create a password.";
  const missing = passwordRules.filter((rule) => !rule.test(value)).map((rule) => rule.missing);
  if (missing.length > 0) return `Your password still needs ${missing.join(", ")}.`;
  if (new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES) {
    return `Your password is too long. Use ${MAX_PASSWORD_BYTES} characters or fewer.`;
  }
  return "";
}
