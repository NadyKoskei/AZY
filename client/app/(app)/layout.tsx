// app/(app)/layout.tsx
// The shared shell every signed-in page renders inside — the "same dashboard
// shell after login" required by FR-02.
//
// "(app)" in parentheses is a Next.js ROUTE GROUP: it groups files under one
// layout WITHOUT appearing in the URL. So app/(app)/converse/page.tsx is
// still served at /converse, exactly as listed in architecture.md.
//
// Access is already handled before this renders — proxy.ts redirects anyone
// without a valid JWT cookie, so no page below needs its own auth check.

'use client'

import { useState } from 'react'
import AppNav from '@/app/components/shell/AppNav'
import Sidebar from '@/app/components/shell/Sidebar'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // Sidebar state lives here because both the nav (hamburger) and the sidebar
  // (close button) need it, and this is their closest common parent.
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[var(--surface-base)]">
      <AppNav onOpenSidebar={() => setSidebarOpen(true)} />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* lg:pl-56 leaves room for the fixed sidebar on desktop. Below lg the
          sidebar is an overlay drawer, so no padding is needed (NFR-06). */}
      <main className="px-4 py-7 md:px-7 lg:pl-[15.5rem]">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  )
}
