import { NextResponse } from 'next/server';

/** Tüm API uç noktaları Freebuff / harici istemcilerden çağrılabilir. */
export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

export function json(
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
): NextResponse {
  return NextResponse.json(data, { status, headers: { ...CORS_HEADERS, ...headers } });
}

export function errorJson(
  message: string,
  status = 400,
  headers: Record<string, string> = {},
): NextResponse {
  return NextResponse.json({ error: message }, { status, headers: { ...CORS_HEADERS, ...headers } });
}

export function preflight(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
