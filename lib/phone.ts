export type Country = {
  code: string;
  name: string;
  dial: string;
  flag: string;
};

export const COUNTRIES: Country[] = [
  { code: "ZW", name: "Zimbabwe", dial: "+263", flag: "🇿🇼" },
  { code: "ZA", name: "South Africa", dial: "+27", flag: "🇿🇦" },
  { code: "ZM", name: "Zambia", dial: "+260", flag: "🇿🇲" },
  { code: "BW", name: "Botswana", dial: "+267", flag: "🇧🇼" },
  { code: "MW", name: "Malawi", dial: "+265", flag: "🇲🇼" },
  { code: "MZ", name: "Mozambique", dial: "+258", flag: "🇲🇿" },
  { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
  { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
  { code: "AU", name: "Australia", dial: "+61", flag: "🇦🇺" },
  { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
];

export function buildPhone(dial: string, localRaw: string): string {
  const cleaned = localRaw.replace(/[\s\-().]/g, "");

  // If user pasted a full international number
  if (cleaned.startsWith("+") && /^\+\d{8,15}$/.test(cleaned)) {
    return cleaned;
  }
  if (cleaned.startsWith("00") && /^00\d{8,15}$/.test(cleaned)) {
    return "+" + cleaned.slice(2);
  }

  // Strip leading zeros
  const local = cleaned.replace(/^0+/, "");
  if (!/^\d{6,14}$/.test(local)) return "";

  const dialDigits = dial.replace(/^\+/, "");
  const full = dialDigits + local;
  if (!/^\d{8,15}$/.test(full)) return "";

  return "+" + full;
}
