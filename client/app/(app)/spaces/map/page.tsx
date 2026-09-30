// app/(app)/spaces/map/page.tsx  ->  /spaces/map
// FR-11 / UC-09 — discover creative spaces on a map, optionally within a radius.
//
// Visible to every role (SRS 2.2). There is nothing to "post" here, so this page
// has no role gate at all.
//
// TWO MODES:
//   "All spaces" .. GET /api/spaces          — every listing, pinned.
//   "Near me" ..... GET /api/spaces/nearby   — MongoDB $nearSphere finds only
//                   the listings inside the chosen radius, sorted nearest-first.

'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { Crosshair, List, MapPin } from 'lucide-react'
import { apiError, spaces as spacesApi } from '@/lib/api'
import {
  Badge, Button, Card, ErrorNote, PageHeader, Spinner,
} from '@/app/components/ui'
import type { Space } from '@/types'

// --- THE IMPORTANT BIT ----------------------------------------------------
// Leaflet touches `window` on load, which does not exist during server
// rendering. `ssr: false` tells Next.js to load this component in the browser
// only. Without it the page crashes with "window is not defined".
//
// `ssr: false` is only allowed inside a Client Component, which is why this file
// starts with 'use client'.
const SpacesMap = dynamic(() => import('@/app/components/map/SpacesMap'), {
  ssr: false,
  loading: () => <Spinner label="Loading map" />,
})

// Nairobi city centre — a sensible default before we know where the user is.
const DEFAULT_CENTER: [number, number] = [-1.2921, 36.8219]

const RADIUS_OPTIONS = [5, 10, 25, 50, 100] // kilometres

export default function SpacesMapPage() {
  const [spaces, setSpaces] = useState<Space[]>([])
  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER)
  const [radiusKm, setRadiusKm] = useState(10)

  // false = showing every space; true = showing only those within radiusKm.
  const [nearbyMode, setNearbyMode] = useState(false)
  const [loading, setLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
  function findMe() {
    if (!navigator.geolocation) {
      setError('This browser cannot share a location. Browse all spaces instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter([pos.coords.latitude, pos.coords.longitude])
        setNearbyMode(true) // switching mode re-runs load() via the effect
        setLocating(false)
      },
      () => {
        setError('Location permission denied. Showing all spaces instead.')
        setLocating(false)
      }
    )
  }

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

      {/* --- Controls ------------------------------------------------------- */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant={nearbyMode ? 'ghost' : 'primary'} onClick={() => setNearbyMode(false)}>
          All spaces
        </Button>

        <Button variant={nearbyMode ? 'primary' : 'ghost'} onClick={findMe} loading={locating}>
          <Crosshair size={13} /> Near me
        </Button>

        {/* The radius picker only means anything in nearby mode. */}
        {nearbyMode && (
          <label className="flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)]">
            Within
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-base)]
                px-2 py-1 text-[12.5px] outline-none focus:border-[var(--azy-green)]"
            >
              {RADIUS_OPTIONS.map((r) => <option key={r} value={r}>{r} km</option>)}
            </select>
          </label>
        )}

        <span className="ml-auto text-[12px] text-[var(--text-muted)]">
          {loading ? 'Searching…' : `${spaces.length} space${spaces.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {/* --- The map ------------------------------------------------------- */}
      {/* The wrapper carries the height. A Leaflet map inherits its size from
          its parent, so without a fixed height here nothing appears. */}
      <div className="mb-5 h-[380px] overflow-hidden rounded-xl border border-[var(--border-subtle)]
        md:h-[460px]">
        <SpacesMap
          spaces={spaces}
          center={center}
          radiusKm={radiusKm}
          showRadius={nearbyMode}
        />
      </div>

      {/* --- The same results as a list, for anyone who prefers reading ----- */}
      {/* Also the accessible fallback: a map is hard to use with a screen
          reader, so the pins are duplicated as real links (NFR-06). */}
      {!loading && spaces.length > 0 && (
        <section>
          <h2 className="font-display mb-2.5 text-base font-semibold text-[var(--text-primary)]">
            {nearbyMode ? `Within ${radiusKm} km — nearest first` : 'All listed spaces'}
          </h2>

          <div className="grid gap-2 sm:grid-cols-2">
            {spaces.map((s) => (
              <Card key={s._id} className="p-3">
                <div className="mb-1 flex flex-wrap items-center gap-1.5">
                  {s.spaceType && <Badge tone="green">{s.spaceType}</Badge>}
                  {s.isMine && <Badge tone="red">Yours</Badge>}
                </div>

                <p className="text-[13.5px] font-medium text-[var(--text-primary)]">{s.name}</p>

                {s.address && (
                  <p className="mt-1 flex items-start gap-1 text-[11.5px] text-[var(--text-muted)]">
                    <MapPin size={11} className="mt-0.5 shrink-0" /> {s.address}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      {!loading && spaces.length === 0 && (
        <p className="rounded-xl border border-dashed border-[var(--border-subtle)]
          bg-[var(--surface-cream)] px-4 py-8 text-center text-[13px] text-[var(--text-secondary)]">
          {nearbyMode
            ? `No spaces within ${radiusKm} km. Try a wider radius, or switch to "All spaces".`
            : 'No spaces have been listed yet.'}
        </p>
      )}
    </>
  )
}
