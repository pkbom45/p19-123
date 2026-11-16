/** Slip verification against Slip2Go — server only (secret never reaches the client). */

const SLIP2GO_BASE = process.env.SLIP2GO_BASE_URL?.replace(/\/+$/, "") || "https://connect.slip2go.com/api";

/** Store PromptPay target — compared against the slip's receiver (last 4 digits). */
export const PROMPTPAY_TARGET = "0896993979";

export interface SlipImage { buffer: Buffer; mime: string }

export interface SlipVerifyResult {
  code: string | null;
  message: string | null;
  found: boolean;
  duplicate: boolean;
  amount: number | null;
  amountMatches: boolean | null;
  receiverText: string | null;
  receiverMatches: boolean | null;
  transRef: string | null;
  transDate: string | null;
}

export function parseSlipImageDataUrl(dataUrl: string): SlipImage | null {
  const match = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  return { mime: match[1], buffer: Buffer.from(match[2], "base64") };
}

export function hasSlip2GoSecret(): boolean {
  const secret = process.env.SLIP2GO_SECRET;
  return typeof secret === "string" && secret.trim() !== "";
}

export async function verifySlipWithSlip2Go(
  image: SlipImage,
  expectedAmount?: number
): Promise<
  | { ok: true; result: SlipVerifyResult }
  | { ok: false; status: number; reason: "no-secret" | "upstream-http" | "network"; detail?: string }
> {
  const secret = process.env.SLIP2GO_SECRET;
  if (!secret || secret.trim() === "") return { ok: false, status: 500, reason: "no-secret" };

  const ext = image.mime === "image/png" ? "png" : "jpg";
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(image.buffer)], { type: image.mime }), `slip.${ext}`);
  form.append("payload", JSON.stringify({ checkDuplicate: true }));

  let response: Response;
  try {
    response = await fetch(`${SLIP2GO_BASE}/verify-slip/qr-image/info`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
      body: form,
      cache: "no-store",
    });
  } catch (error) {
    console.error("Slip2Go verify failed", error);
    return { ok: false, status: 502, reason: "network" };
  }

  const raw: unknown = await response.json().catch(() => null);
  if (!response.ok || typeof raw !== "object" || raw === null) {
    console.error("Slip2Go verify non-ok response", response.status, raw);
    return { ok: false, status: 502, reason: "upstream-http", detail: String(response.status) };
  }

  const payload = raw as { code?: string | number; message?: string; data?: Record<string, unknown> };
  const data = payload.data ?? {};
  const amount = typeof data.amount === "number" ? data.amount : null;

  const receiver = (data.receiver ?? {}) as Record<string, unknown>;
  const receiverAccount = (receiver.account ?? {}) as Record<string, unknown>;
  const receiverProxy = (receiverAccount.proxy ?? {}) as Record<string, unknown>;
  const receiverBank = (receiverAccount.bank ?? {}) as Record<string, unknown>;
  const receiverText = [receiverProxy.account, receiverBank.account, receiverAccount.name]
    .filter((value): value is string => typeof value === "string" && value.length > 0)
    .join(" · ");

  const code = payload.code != null ? String(payload.code) : null;
  const duplicate = code === "200501";
  const found = !duplicate && (code === "200000" || code === "200200");
  const amountMatches =
    typeof expectedAmount === "number" && amount !== null ? Math.abs(amount - expectedAmount) < 0.01 : null;

  const last4 = PROMPTPAY_TARGET.replace(/\D/g, "").slice(-4);
  const receiverDigits = [receiverProxy.account, receiverBank.account]
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.replace(/\D/g, ""))
    .filter((value) => value.length >= 4);
  const receiverMatches = receiverDigits.length > 0 ? receiverDigits.some((digits) => digits.endsWith(last4)) : null;

  return {
    ok: true,
    result: {
      code, message: payload.message ?? null, found, duplicate, amount, amountMatches,
      receiverText: receiverText || null, receiverMatches,
      transRef: typeof data.transRef === "string" ? data.transRef : null,
      transDate: typeof data.transDate === "string" ? data.transDate : null,
    },
  };
}

export function isSlipFullyVerified(result: SlipVerifyResult): boolean {
  return result.found === true && result.duplicate === false && result.amountMatches === true && result.receiverMatches === true;
}
