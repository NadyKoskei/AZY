// app/components/ui/index.tsx
// The shared UI kit. Every feature page is built from these, which is why the
// pages themselves stay short and why the red/green-on-black/white theme stays
// consistent (NFR-06 responsive, NFR-09 cross-browser).
//
// All colours come from the CSS variables in app/globals.css — never hard-coded
// hexes — so the theme can be retuned in one file.

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ImageIcon, Loader2, X } from 'lucide-react'
import type { UserRole } from '@/types'
import { ROLE_LABELS } from '@/types'

// --- Section heading ------------------------------------------------------
// The eyebrow + display-serif heading pattern used on every page.
export function PageHeader({
  eyebrow, title, subtitle, action, accent = 'red',
}: {
  eyebrow: string
  title: string
  subtitle?: string
  action?: React.ReactNode
  accent?: 'red' | 'green'
}) {
  const accentVar = accent === 'red' ? 'var(--azy-red)' : 'var(--azy-green)'
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p
          className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em]"
          style={{ color: accentVar }}
        >
          {eyebrow}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] md:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

// --- Card ----------------------------------------------------------------
export function Card({
  children, className = '', as = 'div', href,
}: {
  children: React.ReactNode
  className?: string
  as?: 'div' | 'link'
  href?: string
}) {
  const base =
    'rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-base)] ' +
    'transition-colors hover:border-[rgba(26,24,22,0.2)]'

  if (as === 'link' && href) {
    return <Link href={href} className={`block ${base} ${className}`}>{children}</Link>
  }
  return <div className={`${base} ${className}`}>{children}</div>
}

// --- Button --------------------------------------------------------------
// `primary` = red (the platform's main call to action)
// `accent`  = green (confirm / submit inside forms)
// `ghost`   = outlined, for secondary actions
// `danger`  = destructive, deliberately plain so it never looks inviting
type ButtonVariant = 'primary' | 'accent' | 'ghost' | 'danger'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-[var(--azy-red)] text-white hover:bg-[var(--azy-red-dark)]',
  accent: 'bg-[var(--azy-green)] text-white hover:opacity-90',
  ghost:
    'border border-[rgba(26,24,22,0.25)] text-[var(--text-primary)] hover:border-[var(--text-primary)]',
  danger: 'border border-[rgba(200,51,42,0.4)] text-[var(--azy-red)] hover:bg-[var(--surface-red-tint)]',
}

export function Button({
  children, variant = 'primary', loading, className = '', ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  loading?: boolean
}) {
  return (
    <button
      {...props}
      // A loading button must also be disabled, or a double-click sends two requests.
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2
        text-[13px] font-medium transition-colors disabled:cursor-not-allowed
        disabled:opacity-55 ${VARIANTS[variant]} ${className}`}
    >
      {loading && <Loader2 size={13} className="animate-spin" />}
      {children}
    </button>
  )
}

// --- Badge ---------------------------------------------------------------
export function Badge({
  children, tone = 'neutral',
}: {
  children: React.ReactNode
  tone?: 'red' | 'green' | 'gold' | 'neutral'
}) {
  const tones = {
    red: 'bg-[var(--surface-red-tint)] text-[var(--azy-red-dark)]',
    green: 'bg-[var(--surface-green-tint)] text-[var(--azy-green)]',
    gold: 'bg-[#FBF3DC] text-[#8B6510]',
    neutral: 'bg-[rgba(26,24,22,0.05)] text-[var(--text-secondary)]',
  }
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  )
}

// Role badge with a fixed colour per role, so an Artist looks the same everywhere.
export function RoleBadge({ role }: { role?: UserRole }) {
  if (!role) return null
  const tone = { artist: 'red', collective: 'gold', space: 'green', enthusiast: 'neutral', admin: 'red' } as const
  return <Badge tone={tone[role]}>{ROLE_LABELS[role]}</Badge>
}

// --- Image placeholder ---------------------------------------------------
// Used everywhere an image is expected. There is no file-upload service in this
// version (out of scope), so `src` holds a URL the user pasted. When it's empty
// — or fails to load — this renders a tinted tile instead of a broken image.
export function ImageBox({
  src, alt = '', className = '', tint = 'red', label,
}: {
  src?: string | null
  alt?: string
  className?: string
  tint?: 'red' | 'green' | 'cream'
  label?: string
}) {
  const [failed, setFailed] = useState(false)
  const tints = {
    red: 'bg-[var(--surface-red-tint)] text-[var(--azy-red)]',
    green: 'bg-[var(--surface-green-tint)] text-[var(--azy-green)]',
    cream: 'bg-[var(--surface-cream)] text-[var(--text-muted)]',
  }

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1 ${tints[tint]} ${className}`}
        role="img"
        aria-label={alt || 'Image placeholder'}
      >
        <ImageIcon size={22} strokeWidth={1.5} />
        {label && <span className="px-2 text-center text-[10px] opacity-70">{label}</span>}
      </div>
    )
  }

  // A plain <img>, not next/image: these URLs are arbitrary third-party hosts
  // and next/image requires every remote domain to be whitelisted up front in
  // next.config.ts, which is impossible for user-supplied links.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} onError={() => setFailed(true)}
      className={`object-cover ${className}`} />
  )
}

// Circular avatar. Falls back to the user's initial on a tinted disc.
export function Avatar({ name, src, size = 36 }: { name?: string; src?: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  const initial = (name?.trim()[0] ?? '?').toUpperCase()

  if (!src || failed) {
    return (
      <div
        className="flex shrink-0 items-center justify-center rounded-full bg-[var(--surface-red-tint)]
          font-display font-semibold text-[var(--azy-red)]"
        style={{ width: size, height: size, fontSize: size * 0.42 }}
        aria-hidden
      >
        {initial}
      </div>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name ?? ''} onError={() => setFailed(true)}
      className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  )
}

// --- Form inputs ---------------------------------------------------------
// A label + control + error message in one component, so no form has to repeat
// twelve Tailwind classes per field.
export function Field({
  label, error, hint, children,
}: {
  label: string
  error?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-[13px] font-medium text-[var(--text-primary)]">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-[var(--text-muted)]">{hint}</span>}
      {error && <span className="mt-1 block text-[11px] text-[var(--azy-red)]">{error}</span>}
    </label>
  )
}

// Shared class string so <input>, <textarea> and <select> look identical.
export const inputClass =
  'w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 py-2 ' +
  'text-sm text-[var(--text-primary)] outline-none transition-colors ' +
  'placeholder:text-[var(--text-muted)] focus:border-[var(--azy-green)]'

// --- Feedback states -----------------------------------------------------
export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border-subtle)]
      bg-[var(--surface-cream)] px-6 py-12 text-center">
      <p className="font-display text-base text-[var(--text-primary)]">{title}</p>
      {hint && <p className="mx-auto mt-1.5 max-w-sm text-[13px] text-[var(--text-secondary)]">{hint}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-14 text-[13px] text-[var(--text-muted)]">
      <Loader2 size={15} className="animate-spin" /> {label}…
    </div>
  )
}

// Inline error strip — for a failed request, not for field validation.
export function ErrorNote({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <div className="mb-4 rounded-lg border border-[rgba(200,51,42,0.3)] bg-[var(--surface-red-tint)]
      px-3 py-2 text-[13px] text-[var(--azy-red-dark)]">
      {message}
    </div>
  )
}

// Green confirmation strip that clears itself after a few seconds.
export function SuccessNote({ message, onDone }: { message?: string | null; onDone?: () => void }) {
  useEffect(() => {
    if (!message || !onDone) return
    const t = setTimeout(onDone, 3500)
    return () => clearTimeout(t) // cancel if the message changes or we unmount
  }, [message, onDone])

  if (!message) return null
  return (
    <div className="mb-4 rounded-lg border border-[rgba(26,107,58,0.3)] bg-[var(--surface-green-tint)]
      px-3 py-2 text-[13px] text-[var(--azy-green)]">
      {message}
    </div>
  )
}

// --- Modal ---------------------------------------------------------------
// Used for every "create" form so a page never has to navigate away.
export function Modal({
  open, onClose, title, children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}) {
  // Escape closes it, and the page behind can't scroll while it's open.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto
        bg-[rgba(26,24,22,0.55)] p-4 pt-[8vh]"
      onClick={onClose} // clicking the backdrop closes
    >
      <div
        className="w-full max-w-md rounded-xl border border-[var(--border-subtle)]
          bg-[var(--surface-base)] p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()} // ...but clicking inside does not
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
          <button onClick={onClose} aria-label="Close"
            className="text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]">
            <X size={17} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// --- Small helpers -------------------------------------------------------

// "3h ago" / "2 Mar" — short enough for a feed line.
export function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })
}

// Prices are stored as plain numbers; the currency lives beside them.
export function formatPrice(amount: number, currency = 'KES'): string {
  return `${currency} ${amount.toLocaleString('en-KE')}`
}

export function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-KE', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  })
}
