export type MaskableInputType =
  | "url"
  | "phone"
  | "bank_account"
  | "message"
  | "screenshot";

/**
 * Defangs a URL so it cannot be accidentally clicked in UI or reports.
 * Example: https://jnt-cek-paket.xyz/login -> jnt-cek-paket[.]xyz/[redacted-path]
 */
export function defangUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    const safeHost = parsed.hostname.replaceAll(".", "[.]");
    const hasPath = parsed.pathname && parsed.pathname !== "/";
    return hasPath ? `${safeHost}/[redacted-path]` : safeHost;
  } catch {
    return rawUrl.replaceAll("http://", "hxxp://").replaceAll("https://", "hxxps://").replaceAll(".", "[.]");
  }
}

/**
 * Masks an Indonesian phone number deterministically.
 * Example: 081234567891 -> 0812-****-7891
 */
export function maskPhoneNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 8) {
    return "****";
  }
  const prefix = digits.slice(0, 4);
  const suffix = digits.slice(-4);
  return `${prefix}-****-${suffix}`;
}

/**
 * Masks a bank account number while keeping optional bank label.
 * Example: BCA 1234564190 -> BCA ****-4190
 */
export function maskBankAccount(rawAccount: string, bankLabel?: string): string {
  const digits = rawAccount.replace(/\D/g, "");
  const suffix = digits.length >= 4 ? digits.slice(-4) : "****";
  return bankLabel ? `${bankLabel.toUpperCase()} ****-${suffix}` : `****-${suffix}`;
}

/**
 * Placeholder dispatcher for masking primary identifier based on input type.
 */
export function maskIdentifier(type: MaskableInputType, value: string): string {
  switch (type) {
    case "url":
      return defangUrl(value);
    case "phone":
      return maskPhoneNumber(value);
    case "bank_account":
      return maskBankAccount(value);
    case "message":
    case "screenshot":
    default:
      return value.trim().slice(0, 64) || "[redacted]";
  }
}
