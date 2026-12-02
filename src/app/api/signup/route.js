import bcrypt from 'bcrypt';
import { prisma } from '../../../../lib/prisma.config';
import { signJWT } from '../../../../lib/auth';

import { jsonResponse, readBody } from '../../../../lib/apiResponse';

export async function POST(req) {
  try {
    const { email, password, username } = await readBody(req);

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password || typeof username !== 'string' || !username.trim()) {
      return jsonResponse({ error: 'Email, password and username are required' }, 400);
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      return jsonResponse({ error: 'Invalid email format' }, 400);
    }

    if (password.length < 8) {
      return jsonResponse({ error: 'Password must be at least 8 characters' }, 400);
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
      return jsonResponse({ error: 'Password must not exceed 72 UTF-8 bytes' }, 400);
    }

    const existing = await prisma.user.findMany({ where: { OR: [{ username }, { email }] }, select: { username: true, email: true } });
    if (existing.some((user) => user.username === username)) return jsonResponse({ error: 'Username already taken' }, 400);
    if (existing.length) return jsonResponse({ error: 'User already exists' }, 400);

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        username,
      },
      select: { id: true, email: true, username: true },
    });

    // Automatically sign a token after successful signup
    const token = await signJWT({ sub: user.id, email: user.email, username: user.username }, { expiresIn: '1h' });

    return jsonResponse({ message: 'User created successfully', token }, 201);
  } catch (error) {
    if (error?.code === 'P2002') return jsonResponse({ error: 'Username or email already taken' }, 400);
    console.error('Signup error:', error);
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
}
