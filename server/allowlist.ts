export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getAllowedEmail(): string {
  return normalizeEmail(process.env.ALLOWED_EMAIL ?? '');
}

export function isEmailAllowed(
  email: string,
  allowedEmail: string = getAllowedEmail(),
): boolean {
  if (!allowedEmail) {
    return false;
  }
  return normalizeEmail(email) === allowedEmail;
}