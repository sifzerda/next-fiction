import { NextResponse } from 'next/server';

export function jsonResponse(body, status = 200) {
  return NextResponse.json(body, { status, headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' } });
}

export async function readBody(req) {
  const body = await req.json().catch(() => null);
  return body && typeof body === 'object' && !Array.isArray(body) ? body : {};
}
