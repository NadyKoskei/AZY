// app/components/ui/index.tsx
// The shared UI kit. Every feature page is built from these, which is why the
// pages themselves stay short and why the look stays consistent across all
// twenty of them (NFR-06 responsive, NFR-09 cross-browser).
//
// Colours come from the tokens in app/globals.css — never hard-coded hexes —
// so the whole theme can be retuned in one file.

'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ImageIcon, Loader2, Play, X } from 'lucide-react'
import type { MediaKind, UserRole } from '@/types'
import { ROLE_LABELS } from '@/types'

/* ===========================================================================
   Motion
   
   Two shared transitions so nothing in the app moves in a way the rest of it
   doesn't. Durations are deliberately short: anything over ~400ms stops
   feeling like feedback and starts feeling like a wait.
   =========================================================================== */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const
export const EASE_SPRING = [0.34, 1.56, 0.64, 1] as const

/**
 * Fades and lifts its children into place the first time they scroll into
 * view. Used to give long pages a sense of unfolding rather than appearing
 * all at once.
 *
 * `once: true` matters — re-animating every time you scroll back up is the
 * single most annoying thing a scroll animation can do.
 */
export function Reveal({
  children, delay = 0, y = 14, className = '',
}: {
  children: React.ReactNode
  delay?: number
  y?: number
  className?: string
}) {
  // Respects the OS "reduce motion" setting: renders the content in its final
  // position with no movement at all.
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  )
}

/* ===========================================================================
   Section heading
   =========================================================================== */

// The eyebrow + display-serif heading pattern used at the top of every page.
export function PageHeader({
  eyebrow, title, subtitle, action, accent = 'red',
}: {
  eyebrow: string
  title: string
  subtitle?: string
  action?: React.ReactNode
  accent?: 'red' | 'green'
}) {
  const accentClass = accent === 'red' ? 'text-azy-red' : 'text-azy-green'

  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT }}
      >
        <div className="mb-2.5 flex items-center gap-2">
          {/* A short rule before the eyebrow — a small editorial detail that
              does more for the page than another font size would. */}
          <span className={`h-px w-6 ${accent === 'red' ? 'bg-azy-red' : 'bg-azy-green'} opacity-50`} />
          <p className={`azy-eyebrow ${accentClass}`}>{eyebrow}</p>
        </div>

        <h1 className="font-display text-[27px] font-semibold leading-[1.15] tracking-tight text-ink md:text-[34px]">
          {title}
        </h1>

        {subtitle && (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">{subtitle}</p>
        )}
      </motion.div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/* ===========================================================================
   Card
   =========================================================================== */

export function Card({
  children, className = '', as = 'div', href, interactive = false,
}: {
  children: React.ReactNode
  className?: string
  as?: 'div' | 'link'
  href?: string
  /** Adds the lift-on-hover treatment. Only use it if the card is clickable. */
  interactive?: boolean
}) {
  const base =
    'rounded-2xl border border-line bg-paper transition-[border-color,box-shadow,transform] duration-200'
  const hover = interactive
    ? ' hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-lift)]'
    : ''

  if (as === 'link' && href) {
    return (
      <Link href={href} className={`group block ${base}${hover} ${className}`}>
        {children}
      </Link>
    )
  }
  return <div className={`${base}${hover} ${className}`}>{children}</div>
}

/* ===========================================================================
   Button
   
   primary = red   (the platform's main call to action)
   accent  = green (confirm / submit inside a form)
   ghost   = outlined, for secondary actions
   danger  = destructive, deliberately plain so it never looks inviting
   quiet   = text-only, for tertiary actions inside dense UI
   =========================================================================== */
type ButtonVariant = 'primary' | 'accent' | 'ghost' | 'danger' | 'quiet'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-azy-red text-white shadow-[var(--shadow-soft)] hover:bg-azy-red-dark',
  accent:  'bg-azy-green text-white shadow-[var(--shadow-soft)] hover:bg-azy-green-dark',
  ghost:   'border border-line-strong bg-paper text-ink hover:border-ink hover:bg-paper-warm',
  danger:  'border border-azy-red/40 text-azy-red hover:bg-azy-red-soft',
  quiet:   'text-ink-muted hover:bg-paper-deep hover:text-ink',
}

const SIZES = {
  sm: 'px-3 py-1.5 text-[12px]',
  md: 'px-4 py-2 text-[13px]',
  lg: 'px-5 py-2.5 text-sm',
}

export function Button({
  children, variant = 'primary', size = 'md', loading, className = '', ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: keyof typeof SIZES
  loading?: boolean
}) {
  const disabled = props.disabled || loading

  return (
    <motion.button
      {...(props as React.ComponentProps<typeof motion.button>)}
      // A loading button must also be disabled, or a double-click sends two
      // requests — the classic duplicate-record bug.
      disabled={disabled}
      // The press is scale rather than a colour change: it reads as physical,
      // and it fires instantly, before any network round-trip.
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.12, ease: EASE_OUT }}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-medium
        transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50
        ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
    >
      {/* AnimatePresence so the spinner fades rather than popping in. */}
      <AnimatePresence initial={false}>
        {loading && (
          <motion.span
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <Loader2 size={13} className="animate-spin" />
          </motion.span>
        )}
      </AnimatePresence>
      {children}
    </motion.button>
  )
}

// A square button that holds only an icon. Needs an aria-label, since there is
// no text for a screen reader to announce.
export function IconButton({
  children, label, className = '', ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <motion.button
      {...(props as React.ComponentProps<typeof motion.button>)}
      aria-label={label}
      title={label}
      whileTap={{ scale: 0.92 }}
      transition={{ duration: 0.12 }}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted
        transition-colors hover:bg-paper-deep hover:text-ink ${className}`}
    >
      {children}
    </motion.button>
  )
}

/* ===========================================================================
   Badges
   =========================================================================== */

export function Badge({
  children, tone = 'neutral',
}: {
  children: React.ReactNode
  tone?: 'red' | 'green' | 'gold' | 'neutral' | 'dark'
}) {
  const tones = {
    red:     'bg-azy-red-soft text-azy-red-dark',
    green:   'bg-azy-green-soft text-azy-green',
    gold:    'bg-azy-ochre-soft text-azy-ochre',
    neutral: 'bg-paper-deep text-ink-muted',
    dark:    'bg-ink text-paper',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px]
      font-medium tracking-wide ${tones[tone]}`}>
      {children}
    </span>
  )
}

// Role badge with a fixed colour per role, so an Artist looks the same everywhere.
export function RoleBadge({ role }: { role?: UserRole }) {
  if (!role) return null
  const tone = {
    artist: 'red', collective: 'gold', space: 'green', enthusiast: 'neutral', admin: 'dark',
  } as const
  return <Badge tone={tone[role]}>{ROLE_LABELS[role]}</Badge>
}

/* ===========================================================================
   Media
   =========================================================================== */

/**
 * Renders an uploaded photo OR a playable video from Cloudinary.
 *
 * This is the component that makes "the video must be viewable" true: when
 * `kind` is 'video' it renders a real <video> element with native controls,
 * so Cloudinary's CDN streams it and the browser can seek. Rendering a video
 * URL inside an <img> — which is what the old ImageBox did — shows nothing.
 */
export function MediaFrame({
  src, kind = 'image', alt = '', className = '', tint = 'red', label, rounded = '',
  autoPlayMuted = false, fit = 'cover',
}: {
  src?: string | null
  kind?: MediaKind
  alt?: string
  className?: string
  tint?: 'red' | 'green' | 'cream'
  label?: string
  rounded?: string
  fit?: 'cover' | 'contain'
  /** Silent looping preview, for grid thumbnails. Never with sound. */
  autoPlayMuted?: boolean
}) {
  const [failed, setFailed] = useState(false)

  const tints = {
    red:   'bg-azy-red-soft text-azy-red',
    green: 'bg-azy-green-soft text-azy-green',
    cream: 'bg-paper-deep text-ink-faint',
  }

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 ${tints[tint]} ${rounded} ${className}`}
        role="img"
        aria-label={alt || 'No media'}
      >
        <ImageIcon size={22} strokeWidth={1.5} className="opacity-60" />
        {label && <span className="px-3 text-center text-[10px] opacity-70">{label}</span>}
      </div>
    )
  }

  if (kind === 'video') {
    return (
      <video
        src={src}
        // `controls` is what gives the user play/pause/seek/volume for free,
        // with correct keyboard and screen-reader behaviour in every browser.
        controls={!autoPlayMuted}
        muted={autoPlayMuted}
        loop={autoPlayMuted}
        autoPlay={autoPlayMuted}
        // Tells iOS Safari to play inline instead of hijacking the screen with
        // its fullscreen player.
        playsInline
        // "metadata" fetches only enough to know the duration and show a first
        // frame. "auto" would download entire videos nobody chose to watch.
        preload="metadata"
        onError={() => setFailed(true)}
        className={`bg-ink ${fit === 'contain' ? 'object-contain' : 'object-cover'} ${rounded} ${className}`}
      />
    )
  }

  return (
    // A plain <img>, not next/image: these are Cloudinary URLs that already
    // arrive optimised (f_auto/q_auto), so next/image would re-process an
    // image that is already the right size and format.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${fit === 'contain' ? 'object-contain' : 'object-cover'} ${rounded} ${className}`}
    />
  )
}

/**
 * Kept so the twenty pages written against it keep working. New code should
 * use MediaFrame, which can also render video.
 */
export function ImageBox(props: Omit<React.ComponentProps<typeof MediaFrame>, 'kind'>) {
  return <MediaFrame {...props} kind="image" />
}

// A small play triangle to overlay on a video thumbnail, so a still frame is
// visibly a video and not a photo.
export function PlayOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full
        bg-ink/55 text-white backdrop-blur-sm transition-transform duration-200
        group-hover:scale-110">
        <Play size={17} fill="currentColor" className="ml-0.5" />
      </div>
    </div>
  )
}

// Circular avatar. Falls back to the user's initial on a tinted disc.
export function Avatar({
  name, src, size = 36, ring = false,
}: {
  name?: string; src?: string; size?: number; ring?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const initial = (name?.trim()[0] ?? '?').toUpperCase()
  const ringClass = ring ? 'ring-2 ring-paper shadow-[var(--shadow-soft)]' : ''

  if (!src || failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-full bg-azy-red-soft
          font-display font-semibold text-azy-red ${ringClass}`}
        style={{ width: size, height: size, fontSize: size * 0.42 }}
        aria-hidden
      >
        {initial}
      </div>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src} alt={name ?? ''} onError={() => setFailed(true)}
      className={`shrink-0 rounded-full object-cover ${ringClass}`}
      style={{ width: size, height: size }}
    />
  )
}

/* ===========================================================================
   Form inputs
   =========================================================================== */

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
    <label className="mb-4 block">
      <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
      {children}
      {hint && !error && <span className="mt-1.5 block text-[11px] text-ink-faint">{hint}</span>}
      {error && (
        <motion.span
          initial={{ opacity: 0, y: -3 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1.5 block text-[11px] text-azy-red"
        >
          {error}
        </motion.span>
      )}
    </label>
  )
}

// Shared class string so <input>, <textarea> and <select> look identical.
// The focus ring is a green glow rather than a hard border, which reads as
// softer without losing the "this is where you are" signal.
export const inputClass =
  'w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink ' +
  'outline-none transition-all duration-200 placeholder:text-ink-faint ' +
  'hover:border-line-strong focus:border-azy-green focus:ring-4 focus:ring-azy-green/10'

/* ===========================================================================
   Feedback states
   =========================================================================== */

export function EmptyState({
  title, hint, action, icon,
}: {
  title: string; hint?: string; action?: React.ReactNode; icon?: React.ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: EASE_OUT }}
      className="azy-grain rounded-2xl border border-dashed border-line bg-paper-warm px-6 py-14 text-center"
    >
      {icon && (
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl
          bg-paper text-ink-faint shadow-[var(--shadow-soft)]">
          {icon}
        </div>
      )}
      <p className="font-display text-lg text-ink">{title}</p>
      {hint && <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-ink-muted">{hint}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </motion.div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-ink-faint">
      <Loader2 size={15} className="animate-spin" /> {label}…
    </div>
  )
}

/**
 * A grey block in the shape of the content that is coming.
 *
 * Better than a spinner for lists: the layout does not jump when the real data
 * lands, because the space was already the right size.
 */
export function Skeleton({
  className = '', style,
}: {
  className?: string
  /** For heights that vary per instance, e.g. masonry placeholders. */
  style?: React.CSSProperties
}) {
  return <div className={`azy-skeleton rounded-xl ${className}`} style={style} aria-hidden />
}

// Inline error strip — for a failed request, not for field validation.
export function ErrorNote({ message }: { message?: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, height: 0, marginBottom: 0 }}
          animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          role="alert"
          className="overflow-hidden"
        >
          <div className="rounded-xl border border-azy-red/25 bg-azy-red-soft px-3.5 py-2.5
            text-[13px] text-azy-red-dark">
            {message}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Green confirmation strip that clears itself after a few seconds.
export function SuccessNote({ message, onDone }: { message?: string | null; onDone?: () => void }) {
  useEffect(() => {
    if (!message || !onDone) return
    const t = setTimeout(onDone, 3500)
    return () => clearTimeout(t) // cancel if the message changes or we unmount
  }, [message, onDone])

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, height: 0, marginBottom: 0 }}
          animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          role="status"
          className="overflow-hidden"
        >
          <div className="rounded-xl border border-azy-green/25 bg-azy-green-soft px-3.5 py-2.5
            text-[13px] text-azy-green">
            {message}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ===========================================================================
   Modal
   =========================================================================== */

// Used for every "create" form so a page never has to navigate away.
export function Modal({
  open, onClose, title, subtitle, children, wide = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  wide?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  // Escape closes it, and the page behind can't scroll while it's open.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'

    // Move focus into the dialog so a keyboard user is not left tabbing
    // through the page behind it.
    panelRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return (
    // AnimatePresence is what allows an exit animation — without it React
    // unmounts the node instantly and there is nothing left to animate out.
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose} // clicking the backdrop closes
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto
            bg-ink/45 p-4 pt-[7vh] backdrop-blur-[3px]"
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            onClick={(e) => e.stopPropagation()} // ...but clicking inside does not
            className={`w-full rounded-2xl border border-line bg-paper p-6
              shadow-[var(--shadow-float)] outline-none ${wide ? 'max-w-2xl' : 'max-w-md'}`}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
                {subtitle && <p className="mt-1 text-[13px] text-ink-muted">{subtitle}</p>}
              </div>
              <IconButton label="Close" onClick={onClose} className="-mr-1.5 -mt-1">
                <X size={17} />
              </IconButton>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ===========================================================================
   Tabs — a segmented control for switching views without leaving the page.
   =========================================================================== */

export function Tabs<T extends string>({
  tabs, value, onChange,
}: {
  tabs: { value: T; label: string; count?: number }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div role="tablist" className="inline-flex gap-1 rounded-xl bg-paper-deep p-1">
      {tabs.map((t) => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className="relative rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium transition-colors"
          >
            {/* One shared layoutId means Motion animates this pill BETWEEN
                tabs instead of cross-fading two separate backgrounds. That
                sliding motion is the whole effect. */}
            {active && (
              <motion.span
                layoutId="azy-tab-pill"
                transition={{ duration: 0.25, ease: EASE_OUT }}
                className="absolute inset-0 rounded-lg bg-paper shadow-[var(--shadow-soft)]"
              />
            )}
            <span className={`relative ${active ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}>
              {t.label}
              {t.count !== undefined && (
                <span className="ml-1.5 text-[10px] text-ink-faint">{t.count}</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/* ===========================================================================
   Small helpers
   =========================================================================== */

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

// "4.2 MB" — for the upload library, where file size is the thing users care
// about when a video won't upload.
export function formatBytes(bytes: number): string {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// "1:04" — video duration.
export function formatDuration(seconds: number): string {
  if (!seconds) return ''
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}
