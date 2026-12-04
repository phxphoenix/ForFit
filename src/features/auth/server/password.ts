import crypto from "node:crypto";

const SCRYPT_KEY_LENGTH = 64;
const SALT_BYTES = 16;

function scryptAsync(
  password: string,
  saltHex: string,
  keyLength: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, saltHex, keyLength, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

/**
 * Hashes a user password using Node's scrypt with a 16-byte random salt.
 * Format: "scrypt$<saltHex>$<hashHex>"
 */
export async function hashPassword(password: string): Promise<string> {
  const saltHex = crypto.randomBytes(SALT_BYTES).toString("hex");
  const derivedKey = await scryptAsync(password, saltHex, SCRYPT_KEY_LENGTH);
  return `scrypt$${saltHex}$${derivedKey.toString("hex")}`;
}

/**
 * Verifies a plaintext password against a stored scrypt hash in constant time.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 3) {
    return false;
  }
  const [algorithm, saltHex, expectedHex] = parts;
  if (
    algorithm !== "scrypt" ||
    !saltHex ||
    !expectedHex ||
    !/^[0-9a-f]+$/i.test(saltHex) ||
    !/^[0-9a-f]+$/i.test(expectedHex)
  ) {
    return false;
  }

  const expectedBuffer = Buffer.from(expectedHex, "hex");
  if (expectedBuffer.length !== SCRYPT_KEY_LENGTH) {
    return false;
  }

  const derivedBuffer = await scryptAsync(password, saltHex, SCRYPT_KEY_LENGTH);
  if (derivedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(derivedBuffer, expectedBuffer);
}
