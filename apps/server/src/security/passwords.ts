import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `scrypt-32768-8-3$${salt}$${(await derive(password, salt)).toString('hex')}`;
}
export async function checkPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split('$');
  if (
    scheme !== 'scrypt-32768-8-3' ||
    !/^[a-f0-9]{32}$/.test(salt ?? '') ||
    !/^[a-f0-9]{128}$/.test(hash ?? '')
  )
    return false;
  return timingSafeEqual(await derive(password, salt!), Buffer.from(hash!, 'hex'));
}
