export const INDIAN_PHONE_PREFIX = "+91";
export const INDIAN_LOCAL_PHONE_LENGTH = 10;

const LOCAL_PHONE_PATTERN = /^\d{10}$/;
const PHONE_IDENTIFIER_PATTERN = /^(?:\+91)?(\d{10})$/;

/** Validate the 10 local digits typed into the signup phone field. */
export function normalizeSignupPhone(value: string): string | null {
  const digits = value.trim();
  return LOCAL_PHONE_PATTERN.test(digits) ? digits : null;
}

/** Convert 10 local digits into the E.164 value stored on the account. */
export function toE164IndianPhone(localDigits: string): string {
  return `${INDIAN_PHONE_PREFIX}${localDigits}`;
}

/** True only for an exact +91 followed by 10 digits. */
export function isE164IndianPhone(value: string): boolean {
  return /^\+91\d{10}$/.test(value);
}

/**
 * Normalize an input that may be an E.164 number or an Indian local number.
 * Used by the login API so callers can send either representation.
 */
export function normalizePhoneNumber(value: string): string | null {
  const compact = value.trim().replace(/[\s()-]/g, "");
  const match = PHONE_IDENTIFIER_PATTERN.exec(compact);
  if (!match) return null;
  return toE164IndianPhone(match[1]);
}

/**
 * Detect whether a login identifier is a phone number (10 digits, optionally
 * prefixed with +91). Returns the E.164 form, or null for email/username input.
 */
export function parsePhoneLoginIdentifier(value: string): string | null {
  return normalizePhoneNumber(value);
}

/**
 * Detect whether a login identifier is an email address. Returns the trimmed,
 * lower-cased value, or null for phone/username input.
 */
export function parseEmailLoginIdentifier(value: string): string | null {
  const email = value.trim().toLowerCase();
  return email.includes("@") ? email : null;
}
