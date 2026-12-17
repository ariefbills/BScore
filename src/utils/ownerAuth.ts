export const APP_OWNER_EMAIL = 'ariefbills@gmail.com';
export const APP_OWNER_PLAYER_ID = 'p-arief';
export const APP_OWNER_ADMIN_ID = 'adm-arief';

const OWNER_SALT = 'bscore-owner-v1:';
// Salted SHA-256 digest of the configured app owner credential.
export const DEFAULT_OWNER_PASSWORD_HASH =
  '9911e97b2ec352f8dc8f825d5bc8f260fcde8929aedc495ccd25bccb573a2566';

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashOwnerPassword(password: string): Promise<string> {
  const payload = new TextEncoder().encode(`${OWNER_SALT}${password}`);
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const digest = await subtle.digest('SHA-256', payload);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('Web Crypto SHA-256 tidak tersedia di browser ini.');
}

export async function verifyOwnerCredentials(
  email: string,
  password: string,
  expectedEmail: string = APP_OWNER_EMAIL,
  expectedHash: string = DEFAULT_OWNER_PASSWORD_HASH
): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) return false;
  if (!constantTimeEqual(normalizedEmail, expectedEmail.trim().toLowerCase())) {
    return false;
  }
  try {
    const computedHash = await hashOwnerPassword(password);
    return constantTimeEqual(computedHash, expectedHash);
  } catch {
    return false;
  }
}
