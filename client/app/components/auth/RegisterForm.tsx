// components/auth/RegisterForm.tsx
// Roadmap 2.2: RegisterForm.tsx — name, email, password, confirm password fields
// + role selector + ?role= pre-select + client-side validation + POST /api/auth/register

"use client";

import { useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/axios";
import { ROLE_OPTIONS, UserRole, RegisterPayload } from "@/types/auth";

// One entry per field we validate client-side. Keeping this as a record
// (rather than one big string) lets us show an error under the exact
// field it belongs to, instead of one banner at the top of the form.
type FormErrors = Partial<Record<"name" | "email" | "password" | "confirmPassword", string>>;

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Roadmap 2.2: "Read ?role= query param to pre-select dropdown".
  // e.g. a "Register as an Artist" link on the home page can deep-link here
  // via /register?role=artist so the user doesn't have to pick again.
  const roleFromQuery = searchParams.get("role") as UserRole | null;
  const initialRole: UserRole =
    roleFromQuery && ROLE_OPTIONS.some((r) => r.value === roleFromQuery)
      ? roleFromQuery
      : "artist";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<UserRole>(initialRole);

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Client-side validation only. The backend re-validates everything with
  // express-validator (System Architecture 3.1) — never trust the client.
  function validate(): boolean {
    const next: FormErrors = {};

    if (!name.trim()) next.name = "Enter your name.";

    if (!email.trim()) {
      next.email = "Enter your email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = "Enter a valid email address.";
    }

    if (!password) {
      next.password = "Enter a password.";
    } else if (password.length < 8) {
      next.password = "Password must be at least 8 characters.";
    }

    if (confirmPassword !== password) {
      next.confirmPassword = "Passwords don't match.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    if (!validate()) return;

    const payload: RegisterPayload = { name, email, password, role };

    setIsSubmitting(true);
    try {
      // Backend: POST /api/auth/register — validates input, hashes password,
      // creates User + Profile docs, see System Architecture 3.2 and 9.3.
      await api.post("/api/auth/register", payload);

      // Send them to the login page. NOTE the "/auth/" prefix — the route is
      // app/auth/login/page.tsx, so "/login" alone would 404.
      router.push("/auth/login");
    } catch (err) {
      // Common case: email already registered (backend returns 409/400).
      // Axios errors are typed `unknown`, so narrow before reading.
      const e = err as { response?: { data?: { message?: string } } };
      setServerError(
        e?.response?.data?.message ?? "Something went wrong. Try again."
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

      {/* Name */}
      <label htmlFor="name" className="mb-1 block text-sm text-(--text-primary)">
        Full name
      </label>
      <input
        id="name"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Wanjiru Kamau"
        className="mb-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-(--azy-red) focus:outline-none"
      />
      {errors.name && <p className="mb-3 text-xs text-(--azy-red)">{errors.name}</p>}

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
        className="mb-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-(--azy-red) focus:outline-none"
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
        className="mb-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-(--azy-red) focus:outline-none"
      />
      {errors.password && <p className="mb-3 text-xs text-(--azy-red)">{errors.password}</p>}

      {/* Confirm password */}
      <label htmlFor="confirmPassword" className="mb-1 block text-sm text-(--text-primary)">
        Confirm password
      </label>
      <input
        id="confirmPassword"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        placeholder="••••••••"
        className="mb-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-(--azy-red) focus:outline-none"
      />
      {errors.confirmPassword && (
        <p className="mb-3 text-xs text-(--azy-red)">{errors.confirmPassword}</p>
      )}

      {/* Role selector — cards instead of a <select>, matching the earlier mockup.
          Only four roles exist, so cards give better affordance than a dropdown
          while keeping the same underlying value/label data as Roadmap 2.2. */}
      <p className="mb-2 mt-4 text-sm text-(--text-primary)">I am a</p>
      <div className="mb-6 grid grid-cols-2 gap-2">
        {ROLE_OPTIONS.map((option) => {
          const isActive = role === option.value;
          return (
            <button
              type="button"
              key={option.value}
              onClick={() => setRole(option.value)}
              aria-pressed={isActive}
              className={`rounded-md border p-2 text-center text-sm transition-colors ${
                isActive
                  ? "border-2 border-(--azy-red) font-medium text-(--azy-red-dark)"
                  : "border-gray-300 text-(--text-primary) hover:border-(--azy-red) hover:text-(--azy-red-dark)"
              }`}
            >
              <i className={`ti ${option.icon} mb-1 block text-lg`} aria-hidden="true" />
              {option.label}
            </button>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-md bg-(--azy-red) py-2.5 font-medium text-white transition-opacity disabled:opacity-60"
      >
        {isSubmitting ? "Creating account…" : "Create account"}
      </button>

      <p className="mt-4 text-center text-sm text-(--text-primary)">
        Already have an account?{" "}
        <a href="/auth/login" className="text-(--azy-green)">
          Log in
        </a>
      </p>
    </form>
  );
}
