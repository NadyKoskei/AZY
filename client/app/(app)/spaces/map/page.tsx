// app/(app)/spaces/map/page.tsx  ->  /spaces/map
// FR-11 / UC-09 — discover creative spaces on a map, optionally within a radius.
//
// Visible to every role (SRS 2.2). There is nothing to "post" here, so this page
// has no role gate at all.
//
// TWO MODES:
//   "All spaces" .. GET /api/spaces          — every listing, pinned, and the
//                   map zooms to fit them all.
//   "Near me" ..... GET /api/spaces/nearby   — MongoDB's $nearSphere (backed by
//                   the 2dsphere index on spaces.coordinates) returns only the
//                   listings inside the chosen radius, sorted nearest-first.
//
// The user's position comes from the browser's own navigator.geolocation. No
// paid geocoding service is involved anywhere on this page.

'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Crosshair, List, MapPin, Navigation, Search, X } from 'lucide-react'
import { apiError, spaces as spacesApi } from '@/lib/api'
import {
  Badge, Button, Card, EASE_OUT, ErrorNote, PageHeader, Skeleton,
} from '@/app/components/ui'
import type { Space } from '@/types'
import { SPACE_TYPES } from '@/types'

// --- THE IMPORTANT BIT ----------------------------------------------------
// Leaflet touches `window` on load, which does not exist during server
// rendering. `ssr: false` tells Next.js to load this component in the browser
// only. Without it the page crashes with "window is not defined".
//
// `ssr: false` is only allowed inside a Client Component, which is why this file
// starts with 'use client'.
const SpacesMap = dynamic(() => import('@/app/components/map/SpacesMap'), {
  ssr: false,
  loading: () => <div className="azy-skeleton h-full w-full" />,
})

// Nairobi city centre — a sensible default before we know where the user is.
const DEFAULT_CENTER: [number, number] = [-1.2921, 36.8219]

const RADIUS_OPTIONS = [5, 10, 25, 50, 100] // kilometres

export default function SpacesMapPage() {
  const [spaces, setSpaces] = useState<Space[]>([])
  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER)
  const [radiusKm, setRadiusKm] = useState(10)
  const [accuracy, setAccuracy] = useState(0)

  // false = showing every space; true = showing only those within radiusKm.
  const [nearbyMode, setNearbyMode] = useState(false)
  const [loading, setLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Client-side filters. These narrow what is already loaded rather than
  // re-querying — at this scale filtering 100 spaces in the browser is
  // instant, and it keeps the map responsive while typing.
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('')

  // Loads whichever mode is active. useCallback keeps the effect below stable.
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      if (nearbyMode) {
        const r = await spacesApi.nearby(center[0], center[1], radiusKm)
        setSpaces(r.spaces)
      } else {
        const r = await spacesApi.list()
        setSpaces(r.spaces)
      }
    } catch (err) {
      setError(apiError(err))
    } finally {
      setLoading(false)
    }
  }, [nearbyMode, center, radiusKm])

  // load() sets state as its first act, and React forbids that synchronously
  // inside an effect body — so it is called through an inner async function.
  useEffect(() => {
    const run = async () => { await load() }
    run()
  }, [load])

  // --- Ask the browser where the user is (FR-11) --------------------------
  // The browser shows its own permission prompt; we cannot read a location
  // without the user agreeing, and a refusal is normal rather than an error.
  const findMe = useCallback(() => {
    if (!navigator.geolocation) {
      setError('This browser cannot share a location. Browse all spaces instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter([pos.coords.latitude, pos.coords.longitude])
        // How confident the browser is, in metres. Drawn as the lighter ring
        // around the blue dot, so a 500m reading doesn't look like a 5m one.
        setAccuracy(pos.coords.accuracy ?? 0)
        setNearbyMode(true) // switching mode re-runs load() via the effect
        setLocating(false)
      },
      (err) => {
        setError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Showing all spaces instead.'
            : 'Could not get your location. Showing all spaces instead.'
        )
        setLocating(false)
      },
      // A cached fix up to a minute old is fine and far faster than forcing a
      // fresh GPS lock; 10s stops the button spinning forever indoors.
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    )
  }, [])

  // What actually gets pinned and listed, after the filters.
  const visible = spaces.filter((s) => {
    const matchesType = !typeFilter || s.spaceType === typeFilter
    const q = query.trim().toLowerCase()
    const matchesQuery = !q ||
      s.name.toLowerCase().includes(q) ||
      s.address?.toLowerCase().includes(q) ||
      s.spaceType?.toLowerCase().includes(q)
    return matchesType && matchesQuery
  })

  return (
    <>
      <PageHeader
        eyebrow="Map"
        title="Spaces near you"
        subtitle="Every listed studio, gallery and workshop, pinned. Share your location to narrow it down."
        accent="green"
        action={
          <Link href="/spaces">
            <Button variant="ghost"><List size={13} /> Directory view</Button>
          </Link>
        }
      />

      <ErrorNote message={error} />

      {/* --- Search + filters ---------------------------------------------
          Styled as the floating search bar a maps app puts over its canvas. */}
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-line
          bg-paper px-3.5 py-2.5 shadow-[var(--shadow-soft)]
          transition-colors focus-within:border-azy-green">
          <Search size={15} className="shrink-0 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search spaces by name, type or address…"
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-ink-faint"
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear search"
              className="text-ink-faint hover:text-ink">
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant={nearbyMode ? 'ghost' : 'primary'} onClick={() => setNearbyMode(false)}>
            All spaces
          </Button>
          <Button variant={nearbyMode ? 'primary' : 'ghost'} onClick={findMe} loading={locating}>
            <Crosshair size={13} /> Near me
          </Button>
        </div>
      </div>

      {/* Type chips — horizontally scrollable on a phone rather than wrapping
          into four rows and pushing the map off screen. */}
      <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1">
        <FilterChip active={!typeFilter} onClick={() => setTypeFilter('')}>
          All types
        </FilterChip>
        {SPACE_TYPES.map((t) => (
          <FilterChip key={t} active={typeFilter === t} onClick={() => setTypeFilter(t)}>
            {t}
          </FilterChip>
        ))}
      </div>

      {/* The radius picker only means anything in nearby mode. */}
      <AnimatePresence>
        {nearbyMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="mb-3 flex items-center gap-2 text-[12.5px] text-ink-muted">
              <Navigation size={13} className="text-azy-green" />
              Within
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="rounded-lg border border-line bg-paper px-2.5 py-1 text-[12.5px]
                  outline-none transition-colors focus:border-azy-green"
              >
                {RADIUS_OPTIONS.map((r) => <option key={r} value={r}>{r} km</option>)}
              </select>
              of where you are
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- The map ------------------------------------------------------- */}
      {/* The wrapper carries the height. A Leaflet map inherits its size from
          its parent, so without a fixed height here nothing appears. */}
      <div className="relative mb-5 h-[420px] overflow-hidden rounded-2xl border border-line
        shadow-[var(--shadow-lift)] md:h-[540px]">
        <SpacesMap
          spaces={visible}
          center={center}
          radiusKm={radiusKm}
          showRadius={nearbyMode}
          onLocate={findMe}
          locating={locating}
          accuracyMetres={accuracy}
          // In "all spaces" mode there is no meaningful centre, so frame every
          // pin instead of guessing one.
          fitAll={!nearbyMode}
        />

        {/* Result count, floating top-left the way a maps app shows it. */}
        <div className="pointer-events-none absolute left-3 top-3 z-[1000] rounded-xl
          border border-line bg-paper/90 px-3 py-1.5 text-[12px] font-medium
          text-ink shadow-[var(--shadow-soft)] backdrop-blur-sm">
          {loading
            ? 'Searching…'
            : `${visible.length} space${visible.length === 1 ? '' : 's'}`}
        </div>
      </div>

      {/* --- The same results as a list, for anyone who prefers reading -----
          Also the accessible fallback: a map is hard to use with a screen
          reader, so the pins are duplicated as real links (NFR-06). */}
      <section>
        <h2 className="font-display mb-3 text-base font-semibold text-ink">
          {nearbyMode ? `Within ${radiusKm} km — nearest first` : 'All listed spaces'}
        </h2>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
          </div>
        ) : visible.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-paper-warm
            px-4 py-10 text-center text-[13px] text-ink-muted">
            {query || typeFilter
              ? 'Nothing matches those filters. Try clearing them.'
              : nearbyMode
                ? `No spaces within ${radiusKm} km. Try a wider radius, or switch to "All spaces".`
                : 'No spaces have been listed yet.'}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {visible.map((s, i) => (
              <motion.div
                key={s._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                // A tiny stagger so the list assembles rather than flashing in.
                // Capped at 8 so a long list does not take a visible second.
                transition={{ duration: 0.3, delay: Math.min(i, 8) * 0.035, ease: EASE_OUT }}
              >
                <Card interactive className="flex gap-3 overflow-hidden p-3">
                  <button
                    onClick={() => {
                      // Clicking a card flies the map to that pin.
                      if (s.lat !== null && s.lng !== null) {
                        setCenter([s.lat, s.lng])
                        setRadiusKm(5)
                      }
                    }}
                    className="flex min-w-0 flex-1 gap-3 text-left"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center
                      rounded-xl bg-azy-green-soft text-azy-green">
                      <MapPin size={15} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="mb-1 flex flex-wrap items-center gap-1.5">
                        {s.spaceType && <Badge tone="green">{s.spaceType}</Badge>}
                        {s.isMine && <Badge tone="red">Yours</Badge>}
                      </span>

                      <span className="block truncate text-[13.5px] font-medium text-ink">
                        {s.name}
                      </span>

                      {s.address && (
                        <span className="mt-0.5 block truncate text-[11.5px] text-ink-faint">
                          {s.address}
                        </span>
                      )}
                    </span>
                  </button>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

// A pill filter. Kept local because nothing else in the app needs this exact
// shape yet — move it into the UI kit the moment a second page wants one.
function FilterChip({
  children, active, onClick,
}: {
  children: React.ReactNode; active: boolean; onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium
        transition-colors
        ${active
          ? 'border-azy-green bg-azy-green text-white'
          : 'border-line bg-paper text-ink-muted hover:border-line-strong hover:text-ink'}`}
    >
      {children}
    </button>
  )
}
