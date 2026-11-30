/** The one email normaliser for sign-in and invites (C7): trimmed and
 *  lowercased, so "  Anna@Example.com " is the same guest everywhere
 *  (whitelist, invite redeem, OTP request and verify). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}
