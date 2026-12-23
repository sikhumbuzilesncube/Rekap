export type Country = {
  code: string;
  name: string;
  dial: string;
  flag: string;
  localLength?: number;
};

export const COUNTRIES: Country[] = [
  { code: "ZW", name: "Zimbabwe", dial: "+263", flag: "🇿🇼", localLength: 9 },
  { code: "ZA", name: "South Africa", dial: "+27", flag: "🇿🇦", localLength: 9 },
  { code: "ZM", name: "Zambia", dial: "+260", flag: "🇿🇲", localLength: 9 },
  { code: "BW", name: "Botswana", dial: "+267", flag: "🇧🇼", localLength: 8 },
  { code: "MW", name: "Malawi", dial: "+265", flag: "🇲🇼", localLength: 9 },
  { code: "MZ", name: "Mozambique", dial: "+258", flag: "🇲🇿", localLength: 9 },
  { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧", localLength: 10 },
  { code: "US", name: "United States", dial: "+1", flag: "🇺🇸", localLength: 10 },
  { code: "AU", name: "Australia", dial: "+61", flag: "🇦🇺", localLength: 9 },
  { code: "IN", name: "India", dial: "+91", flag: "🇮🇳", localLength: 10 },
];

/**
 * Combines selected dial code + local number input into E.164 format (+263771234567).
 * Also supports if someone pastes a full +number into the local field.
 */
export function buildPhone(dial: string, localRaw: string): string {
  const cleaned = localRaw.replace(/[\s\-().]/g, "");

  // If they pasted a full international number into the local field
  if (cleaned.startsWith("+") && /^\+\d{8,15}$/.test(cleaned)) {
    return cleaned;
  }
  if (cleaned.startsWith("00") && /^00\d{8,15}$/.test(cleaned)) {
    return "+" + cleaned.slice(2);
  }

  // If local starts with 0 (e.g. Zimbabwe 0771234567), strip the leading 0
  let local = cleaned.replace(/^0+/, "");

  if (!/^\d{6,14}$/.test(local)) return "";

  const dialDigits = dial.replace(/^\+/, "");
  const full = dialDigits + local;

  if (!/^\d{8,15}$/.test(full)) return "";

  return "+" + full;
}
