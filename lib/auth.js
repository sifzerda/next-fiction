// lib/auth.js
import { SignJWT, jwtVerify } from 'jose';

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret?.trim()) throw new Error('JWT_SECRET is required');
  return new TextEncoder().encode(secret);
}
const alg = 'HS256';

export async function signJWT(payload, options = {}) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg })
    .setIssuedAt()
    .setExpirationTime(options.expiresIn || '7d')
    .sign(getSecret());
}

export async function verifyJWT(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: [alg] });
    return payload;
  } catch {
    return null;
  }
}
