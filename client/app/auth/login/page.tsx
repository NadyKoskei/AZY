
// app/auth/login/page.tsx  ->  /auth/login
// Public route — no auth guard needed here. proxy.ts (the Next 16 rename of
// middleware.ts) guards the signed-in pages under app/(app) and sends anyone
// without a session here.

import { Suspense } from "react";
import Image from "next/image";
import LoginForm from "@/app/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6">
        <div className="mb-5 flex items-center gap-2">
          <Image
            src="/images/logowhite.png"
            alt="AZY"
            width={36}
            height={37}
            className="h-9 w-9 rounded-md object-cover"
          />
          <span className="text-sm font-medium">AZY</span>
        </div>

        <h1 className="mb-1 text-lg font-medium">Welcome back</h1>
        <p className="mb-5 text-sm text-gray-500">
          Log in to continue creating
        </p>

        {/* LoginForm reads ?next= via useSearchParams, which cannot resolve
            while Next.js prerenders this page. The Suspense boundary is what
            lets the rest of the page stay prerendered. */}
        <Suspense fallback={<p className="text-sm text-gray-400">Loading…</p>}>
          <LoginForm />
        </Suspense>

        {/* Small reminder of how auth works under the hood, per
            System Architecture 2.2 — harmless to leave visible in dev,
            worth removing or hiding behind a debug flag before production. */}
        <p className="mt-5 border-t border-gray-100 pt-3 text-center text-xs text-gray-400">
          JWT stored in HttpOnly cookie · redirects to your dashboard
        </p>
      </div>
    </main>
  );
}
