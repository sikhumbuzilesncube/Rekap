/**
 * Validates and normalizes phone numbers:
 * - Accepts Zimbabwe local format: 0771234567 -> +263771234567
 * - Accepts international format: +447911123456 or 00263771234567
 * - Strips spaces, dashes, brackets
 */
export function normalizePhone(raw: string): string {
  let cleaned = raw.replace(/[\s\-().]/g, "");

  // Convert 00 prefix to +
  if (cleaned.startsWith("00")) {
    cleaned = "+" + cleaned.slice(2);
  }

  // Local Zimbabwe number: 07XXXXXXXX -> +2637XXXXXXXX
  if (/^07\d{8}$/.test(cleaned)) {
    return "+263" + cleaned.slice(1);
  }

  // General international: + followed by 8 to 15 digits
  if (/^\+\d{8,15}$/.test(cleaned)) {
    return cleaned;
  }

  return "";
}

export function isValidPhone(raw: string): boolean {
  return normalizePhone(raw) !== "";
}
