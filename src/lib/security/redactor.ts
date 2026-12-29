/**
 * Wraps untrusted user/suspect content to isolate data from model instructions
 * and mitigate prompt injection attacks.
 */
export function wrapUntrustedContent(rawText: string): string {
  const sanitized = rawText
    .replaceAll("<untrusted_suspect_content>", "[tag-removed]")
    .replaceAll("</untrusted_suspect_content>", "[tag-removed]");
  return `<untrusted_suspect_content>\n${sanitized}\n</untrusted_suspect_content>`;
}

/**
 * Redacts common PII (phone numbers, 10-16 digit account numbers, emails, @handles)
 * before text is persisted into public summaries or moderator webhooks.
 */
export function redactPublicPii(text: string): string {
  return text
    .replace(/(\+?62|0)8\d{7,11}/g, "[nomor-tersamar]")
    .replace(/\b\d{10,16}\b/g, "[rekening-tersamar]")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[email-tersamar]")
    .replace(/@[a-zA-Z0-9_.]{3,30}/g, "[handle-tersamar]");
}
