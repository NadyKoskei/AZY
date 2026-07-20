
// app/(auth)/login/page.tsx
// Roadmap 2.3: Login Page. Public route — no auth guard needed here;
// middleware.ts only guards routes under app/(dashboard).

import LoginForm from "@/app/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6">
        {/* Logo mark — swap for the real AZY wordmark/logo asset */}
        <div className="mb-5 flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-green-700" />
          <span className="text-sm font-medium">AZY</span>
        </div>

        <h1 className="mb-1 text-lg font-medium">Welcome back</h1>
        <p className="mb-5 text-sm text-gray-500">
          Log in to continue creating
        </p>

        <LoginForm />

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
