// lib/useSession.ts
// Tells a client component who is signed in.
//
// Why a hook at all? The JWT lives in an HttpOnly cookie, so JavaScript cannot
// read it. The only way to know the current user is to ask the backend
// (GET /api/auth/me). This caches that answer for the page's lifetime so ten
// components don't fire ten identical requests.

'use client'

import { useEffect, useState } from 'react'
import { auth } from './api'
import type { SessionUser, UserRole } from '@/types'

// Module-level cache, shared by every component that calls the hook.
let cached: SessionUser | null = null
let inFlight: Promise<SessionUser | null> | null = null

async function fetchSession(): Promise<SessionUser | null> {
  if (cached) return cached
  // If a request is already running, wait for it instead of starting a second.
  if (inFlight) return inFlight

  inFlight = auth.me()
    .then((r) => { cached = r.user; return r.user })
    .catch(() => null) // 401 = signed out, which is a valid answer, not an error
    .finally(() => { inFlight = null })

  return inFlight
}

// Call after logout so the next mount re-fetches instead of reusing a stale user.
export function clearSessionCache() {
  cached = null
}

export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(cached)
  const [loading, setLoading] = useState(!cached)

  useEffect(() => {
    let active = true // guards against setting state after unmount
    fetchSession().then((u) => {
      if (!active) return
      setUser(u)
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  return {
    user,
    loading,
    // --- Permission helpers ------------------------------------------------
    // These mirror the backend's checkRole() so the UI hides an action the API
    // would reject anyway. They are convenience only — the real gate is the
    // server. Hiding a button is not security.
    is: (...roles: UserRole[]) => !!user && roles.includes(user.role),
    canListArtwork: user?.role === 'artist' || user?.role === 'admin',      // FR-17
    canShareCanverse: user?.role === 'artist' || user?.role === 'admin',    // FR-16
    canPostEvent: ['collective', 'space', 'admin'].includes(user?.role ?? ''), // FR-09
    canListSpace: user?.role === 'space' || user?.role === 'admin',         // FR-08
    canEditDiscover: user?.role === 'admin',                               // FR-20
    canJoinCollective: user?.role === 'artist',                            // FR-07
  }
}
