// app/(auth)/register/page.tsx
// Roadmap 2.2: Register Page. Public route — no auth guard needed here;
// middleware.ts only guards routes under app/(dashboard).

import { Suspense } from "react";
import RegisterForm from "@/app/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6">
        {/* Logo mark — swap for the real AZY wordmark/logo asset */}
        <div className="mb-5 flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-red-600" />
          <span className="text-sm font-medium">AZY</span>
        </div>

        <h1 className="mb-1 text-lg font-medium">Create your account</h1>
        <p className="mb-5 text-sm text-gray-500">
          Join Kenya&apos;s creative community
        </p>

        <Suspense
          fallback={<div className="text-sm text-gray-500">Loading form…</div>}
        >
          <RegisterForm />
        </Suspense>
      </div>
    </main>
  );
}
