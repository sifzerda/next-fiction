import { verifyJWT } from './auth';

export async function getUserFromRequest(req) {
  const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return null;
  const payload = await verifyJWT(token);
  return typeof payload?.sub === 'string' && payload.sub ? payload : null;
}
