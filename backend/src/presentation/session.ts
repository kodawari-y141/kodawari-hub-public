// Cookie ベースのセッション管理ヘルパ。属性は spec FR-001 を 1 か所で集中管理する。
// 取り違えを防ぐため、set / clear のオプションを共通化。

import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';

const SESSION_COOKIE_NAME = 'session_token';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function getSessionToken(c: Context): string | undefined {
  return getCookie(c, SESSION_COOKIE_NAME);
}

export function setSessionCookie(c: Context, token: string): void {
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
  });
}

export function clearSessionCookie(c: Context): void {
  setCookie(c, SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/',
    maxAge: 0,
  });
}
