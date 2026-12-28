import crypto from "crypto";

export function paynowHash(
  values: Record<string, string>,
  integrationKey: string
): string {
  const concatenated = Object.values(values).join("") + integrationKey;
  return crypto.createHash("sha512").update(concatenated).digest("hex").toUpperCase();
}

export function verifyPaynowHash(
  params: Record<string, string>,
  integrationKey: string
): boolean {
  const { hash, ...rest } = params;
  if (!hash) return false;
  const expected = paynowHash(rest, integrationKey);
  return expected === hash.toUpperCase();
}

export type InitiateResult =
  | { ok: true; payurl: string; pollurl: string }
  | { ok: false; error: string };

export async function initiatePaynow(input: {
  reference: string;
  amount: number;
  info: string;
  email?: string;
}): Promise<InitiateResult> {
  const id = process.env.PAYNOW_INTEGRATION_ID;
  const key = process.env.PAYNOW_INTEGRATION_KEY;
  const returnUrl = process.env.PAYNOW_RETURN_URL;
  const resultUrl = process.env.PAYNOW_RESULT_URL;

  if (!id || !key || !returnUrl || !resultUrl) {
    return { ok: false, error: "PayNow env vars missing." };
  }

  const fields: Record<string, string> = {
    id,
    reference: input.reference,
    amount: input.amount.toFixed(2),
    info: input.info,
    returnurl: returnUrl,
    resulturl: resultUrl,
    authemail: input.email || "",
    status: "Message",
  };

  const hash = paynowHash(fields, key);

  const body = new URLSearchParams({ ...fields, hash }).toString();

  // PayNow uses the same endpoint for sandbox and live — sandbox is determined by the Integration ID/Key
  const endpoint = "https://www.paynow.co.zw/interface/initiatetransaction";

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const text = await res.text();
  const params = new URLSearchParams(text);

  const status = params.get("status") || "";
  const browserurl = params.get("browserurl") || "";
  const pollurl = params.get("pollurl") || "";
  const receivedHash = params.get("hash") || "";

  if (status.toLowerCase() !== "ok" || !browserurl || !pollurl) {
    return {
      ok: false,
      error: params.get("error") || `PayNow status: ${status}`,
    };
  }

  // Verify returned hash
  const verifyParams: Record<string, string> = {};
  params.forEach((v, k) => {
    if (k !== "hash") verifyParams[k] = v;
  });
  const expected = paynowHash(verifyParams, key);
  if (receivedHash && expected !== receivedHash.toUpperCase()) {
    return { ok: false, error: "Hash mismatch on initiate." };
  }

  return { ok: true, payurl: browserurl, pollurl };
}

export async function pollPaynow(pollurl: string): Promise<{
  paid: boolean;
  status: string;
  raw: Record<string, string>;
}> {
  const res = await fetch(pollurl, { method: "POST" });
  const text = await res.text();
  const params = new URLSearchParams(text);
  const raw: Record<string, string> = {};
  params.forEach((v, k) => {
    raw[k] = v;
  });
  const status = raw["status"] || "";
  return { paid: status.toLowerCase() === "paid", status, raw };
}
