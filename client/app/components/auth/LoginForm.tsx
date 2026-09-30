// components/auth/LoginForm.tsx
// Roadmap 2.3: LoginForm.tsx — email and password fields, client-side validation,
// POST /api/auth/login, decode role from JWT cookie, redirect to correct dashboard.

"use client";

import { useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/axios";
import { LoginPayload, DecodedUser, UserRole } from "@/types/auth";

type FormErrors = Partial<Record<"email" | "password", string>>;

// Roadmap 3.1 / 3.2: Artist, Space, and Enthusiast land on the shared
// dashboard; Collective and Admin get their own dashboards.
const DASHBOARD_BY_ROLE: Record<UserRole | "admin", string> = {
  artist: "/dashboard",
  space: "/dashboard",
  enthusiast: "/dashboard",
  collective: "/dashboard",
  admin: "/admin",
};

export default function LoginForm() {
  const router = useRouter();
  // Reads ?next=… , which proxy.ts sets when it redirects a signed-out visitor
  // away from a protected page. The login page wraps this component in
  // <Suspense> because useSearchParams cannot resolve during prerendering.
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validate(): boolean {
    const next: FormErrors = {};
    if (!email.trim()) next.email = "Enter your email.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    if (!validate()) return;

    const payload: LoginPayload = { email, password };

    setIsSubmitting(true);
    try {
      // Backend: POST /api/auth/login — finds user, compares bcrypt hash,
      // signs JWT, sets it as an HttpOnly cookie (System Architecture 3.2, 9.3).
      // The cookie itself is never readable here — only the response body
      // (or a follow-up "whoami" call) tells us the user's role for routing.
      const res = await api.post<{ user: DecodedUser }>("/api/auth/login", payload);
      const { role } = res.data.user;

      // proxy.ts (the Next 16 rename of middleware.ts) re-checks this role
      // server-side on every protected route — this redirect is just for a
      // smooth first landing.
      //
      // If proxy.ts bounced the user here from a protected page it appended
      // ?next=/that-page, so send them back there instead of the dashboard.
      // Only same-site paths are honoured: a value like "https://evil.example"
      // would otherwise turn this form into an open redirect.
      const next = searchParams.get("next");
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;

      router.push(safeNext ?? DASHBOARD_BY_ROLE[role] ?? "/dashboard");
    } catch (err) {
      // Roadmap 2.3: "Show error message on invalid credentials"
      // Axios errors are typed as `unknown` here, so narrow before reading.
      const e = err as { response?: { status?: number; data?: { message?: string } } };
      setServerError(
        e?.response?.status === 401
          ? "Incorrect email or password."
          : e?.response?.data?.message ?? "Something went wrong. Try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    
    <form onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-(--azy-red-dark)">
          {serverError}
        </div>
      )}

      {/* Email */}
      <label htmlFor="email" className="mb-1 block text-sm text-(--text-primary)">
        Email
      </label>
      <input
        id="email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="name@example.com"
        className="mb-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-(--azy-green) focus:outline-none"
      />
      {errors.email && <p className="mb-3 text-xs text-(--azy-red)">{errors.email}</p>}

      {/* Password */}
      <label htmlFor="password" className="mb-1 block text-sm text-(--text-primary)">
        Password
      </label>
      <input
        id="password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••"
        className="mb-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-(--azy-green) focus:outline-none"
      />
      {errors.password && <p className="mb-1 text-xs text-(--azy-red)">{errors.password}</p>}

      {/* Password reset is not part of this version — the SRS scopes it out —
          so there is deliberately no "Forgot password?" link here. A dead link
          to /forgot-password would just 404.
          TO ADD IT LATER you would need: a POST /api/auth/forgot endpoint that
          emails a signed, single-use token, plus a /auth/reset page that posts
          the token and new password back. That needs an email service, which is
          why it is out of scope for now. */}
      <div className="mb-6" />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-md bg-(--azy-green) py-2.5 font-medium text-white transition-opacity disabled:opacity-60"
      >
        {isSubmitting ? "Logging in…" : "Log in"}
      </button>

      <p className="mt-4 text-center text-sm text-(--text-primary)">
        New to AZY?{" "}
        <a href="/auth/register" className="text-(--azy-red)">
          Create an account
        </a>
      </p>
    </form>
  );
}
