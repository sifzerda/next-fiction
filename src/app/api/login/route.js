import bcrypt from 'bcrypt';
import { prisma } from '../../../../lib/prisma.config';
import { signJWT } from '../../../../lib/auth';

import { jsonResponse, readBody } from '../../../../lib/apiResponse';

export async function POST(req) {
  try {
    const { email, password } = await readBody(req);

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return jsonResponse({ error: 'Email and password are required' }, 400);
    }

    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, username: true, email: true, password: true } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return jsonResponse({ error: 'Invalid credentials' }, 401);
    }

    const token = await signJWT({ sub: user.id, username: user.username, email: user.email}, { expiresIn: '1h' });

    return jsonResponse({ token }, 200);
  } catch (error) {
    console.error('Login error:', error);
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
}
