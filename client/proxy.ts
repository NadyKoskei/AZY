// proxy.ts  (project root — sits next to app/)
//
// NOTE ON THE FILENAME: architecture.md calls this "middleware.ts". From
// Next.js 16 onward the file is named `proxy.ts` instead — same feature, same
// API, new name. Nothing else changes.
//
// This runs on the server BEFORE a page renders, so an unauthenticated visitor
// never even downloads the dashboard HTML.
//
// It is an "optimistic" check: it only confirms a JWT cookie is present and
// readable. The backend still verifies the signature on every API call — this
// layer just avoids rendering pages that are going to fail anyway.

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const AUTH_COOKIE = 'azy_token' // must match utils/token.js on the server

// Pages a signed-out visitor may see. Everything else needs a session.
const PUBLIC_PATHS = ['/', '/auth/login', '/auth/register']

// Reads the `role` claim without verifying the signature.
// SAFE because it is only used to pick which page to show. It is NOT an
// authorisation decision — a forged token would still be rejected by the API.
function readRole(token: string): string | null {
  try {
    const payload = token.split('.')[1]
    // JWTs use base64url; atob needs standard base64, hence the replacements.
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const claims = JSON.parse(json) as { role?: string; exp?: number }

    // exp is in seconds, Date.now() in milliseconds.
    if (claims.exp && claims.exp * 1000 < Date.now()) return null

    return claims.role ?? null
  } catch {
    return null // malformed cookie — treat as signed out
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(AUTH_COOKIE)?.value
  const role = token ? readRole(token) : null

  const isPublic = PUBLIC_PATHS.includes(pathname)

  // Signed in and heading to login/register? Send them to the dashboard.
  if (role && (pathname === '/auth/login' || pathname === '/auth/register')) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Signed out and heading somewhere protected? Send them to login, and
  // remember where they were going so we can return them there afterwards.
  if (!role && !isPublic) {
    const login = new URL('/auth/login', request.url)
    login.searchParams.set('next', pathname)
    return NextResponse.redirect(login)
  }

  // /admin is the one route where the role itself decides access (FR-12).
  // Everywhere else, all roles share the same pages — only *posting* differs
  // (SRS 2.2), and that is enforced by the API's checkRole().
  if (pathname.startsWith('/admin') && role !== 'admin') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  // Skip API requests so unauthenticated login/register calls can reach the
  // rewrite to the backend instead of being redirected to the login page.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|images/).*)'],
}
