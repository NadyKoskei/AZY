import Link from 'next/link'

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-(--surface-cream) px-6 py-16 text-(--text-primary)">
      <div className="mx-auto flex max-w-5xl flex-col overflow-hidden rounded-2xl border border-(--border-subtle) bg-white shadow-sm md:flex-row">
        <section className="flex-1 bg-(--surface-cream) p-8 md:p-12">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-(--azy-red)">
            AZY ACCESS
          </p>
          <h1 className="font-display mb-4 text-3xl font-semibold text-(--text-primary)">
            Welcome back
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-(--text-secondary)">
            Sign in to discover talent, join creative circles, and keep your work moving.
          </p>
        </section>

        <section className="flex-1 p-8 md:p-12">
          <div className="rounded-xl border border-(--border-subtle) bg-(--surface-base) p-6 shadow-sm">
            <h2 className="mb-2 text-xl font-semibold text-(--text-primary)">Log in</h2>
            <p className="mb-6 text-sm text-(--text-secondary)">
              Use your email and password to continue.
            </p>

            <form className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-(--text-primary)" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  className="w-full rounded-lg border border-(--border-subtle) px-3 py-2 text-sm outline-none ring-0"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-(--text-primary)" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  className="w-full rounded-lg border border-(--border-subtle) px-3 py-2 text-sm outline-none ring-0"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-(--azy-red) px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-(--azy-red-dark)"
              >
                Sign in
              </button>
            </form>

            <p className="mt-5 text-sm text-(--text-secondary)">
              New here?{' '}
              <Link href="/auth/register" className="font-medium text-(--azy-green)">
                Create an account
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
