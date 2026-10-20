import { NextResponse } from 'next/server';

import { auth } from '@/auth';

const PUBLIC = [
  /^\/$/,
  /^\/login/,
  /^\/signup/,
  /^\/simulator/,
  /^\/api\//,
  /^\/_next\//,
  /^\/favicon/,
];

/** Signed-out visitors can see the landing page, sign-in/up and the simulator only. */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  if (PUBLIC.some((r) => r.test(pathname))) return NextResponse.next();
  if (!req.auth) {
    const login = new URL('/login', req.nextUrl.origin);
    login.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
});

export const config = { matcher: ['/((?!_next/static|_next/image|.*\\..*).*)'] };
