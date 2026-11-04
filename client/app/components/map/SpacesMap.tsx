// app/components/map/SpacesMap.tsx
// FR-11 / UC-09 — the interactive map of creative spaces.
//
// WHY THIS IS A SEPARATE FILE FROM THE PAGE:
// Leaflet reaches for `window` and `document` as soon as it loads. Next.js
// renders components on the server first, where neither exists — so importing
// Leaflet normally crashes the build with "window is not defined".
//
// The fix is in the page (app/(app)/spaces/map/page.tsx): it pulls this file in
// with next/dynamic and `ssr: false`, which skips server rendering for this
// component only. That is why the map lives here rather than inline.
//
// WHY IT LOOKS LIKE A MODERN MAP APP:
//   · the base layers use Esri's public street and satellite tile services
//   · Leaflet's stock zoom buttons are hidden in globals.css and replaced with
//     the floating control below
//   · pins are teardrop SVGs with a category glyph, not the default blue PNG
//   · "my location" is a pulsing blue dot with an accuracy ring
//   · moving the view is an animated flyTo, never a jump
// Neither base layer requires an API key. Keep their attribution visible.

'use client'

import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'

// Leaflet ships its own stylesheet. Without it the tiles stack vertically and
// the map looks broken — it is not optional. The AZY overrides that restyle
// Leaflet's chrome live at the bottom of app/globals.css.
import 'leaflet/dist/leaflet.css'

import type { Space } from '@/types'

/* ===========================================================================
   Base layers
   
   The public Esri tile services need no API key. Attribution is required, so
   the strings below must not be removed.
   =========================================================================== */
export const BASE_LAYERS = {
  map: {
    label: 'Map',
    // Esri World Street Map — no CARTO key-required watermark.
    // ArcGIS tile paths use {z}/{y}/{x}, unlike the usual {z}/{x}/{y}.
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Sources: <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCan, Esri Japan, METI, Esri China (Hong Kong), Esri Korea, Esri (Thailand), NGCC, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, and the GIS User Community',
    maxZoom: 20,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Source: <a href="https://www.esri.com/">Esri</a>, Vantor, Earthstar Geographics, and the GIS User Community',
    maxZoom: 19,
  },
} as const

export type BaseLayerKey = keyof typeof BASE_LAYERS

/* ===========================================================================
   Markers
   
   divIcon draws the pin with HTML + CSS rather than loading an image file.
   Leaflet's default marker is a PNG it locates by relative URL, which breaks
   under every bundler — so this both fixes that and lets the pin carry AZY's
   colour and a glyph for the kind of space.
   =========================================================================== */

// One glyph per space type, so a gallery and a workshop are distinguishable at
// a glance without opening either.
const TYPE_GLYPHS: Record<string, string> = {
  Gallery: 'M4 13h12v1.5H4zM5 5.5h10l1 6H4zM7.5 7.5v2M12.5 7.5v2',
  Studio: 'M10 3.5l5.5 4v7h-11v-7zM8.5 14.5v-4h3v4',
  Workshop: 'M6 12.5l3-3M12.5 5.5l2 2-5 5-2-2zM4.5 14.5h4',
  Venue: 'M10 3.5v9M6 12.5h8l-1 3H7zM7 6.5h6',
  'Co-working': 'M3.5 14.5h13M5.5 11.5h9v3h-9zM7.5 7.5h4v4h-4z',
}

function pinIcon(spaceType?: string) {
  const glyph = TYPE_GLYPHS[spaceType ?? ''] ?? 'M10 6.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z'

  return L.divIcon({
    className: '', // suppress Leaflet's default styling
    // A teardrop with a white glyph — the shape maps apps have trained people
    // to read as "a place", with the AZY red doing the branding.
    html: `
      <svg class="azy-pin" width="30" height="40" viewBox="0 0 30 40" fill="none"
           xmlns="http://www.w3.org/2000/svg">
        <path d="M15 39c0 0 12-14.2 12-23A12 12 0 1 0 3 16c0 8.8 12 23 12 23z"
              fill="#C8332A" stroke="#fff" stroke-width="2.5"/>
        <g transform="translate(5,6) scale(1)" stroke="#fff" stroke-width="1.5"
           fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="${glyph}"/>
        </g>
      </svg>`,
    iconSize: [30, 40],
    iconAnchor: [15, 39],   // the tip of the pin, not its centre, marks the spot
    popupAnchor: [0, -36],  // so the popup opens above the pin
  })
}

// "You are here" — the pulsing blue dot every maps app uses. The outer ring is
// a CSS animation (see .azy-locate-pulse in globals.css), so it costs nothing.
const youIcon = L.divIcon({
  className: '',
  html: `
    <div style="position:relative;width:18px;height:18px;">
      <div class="azy-locate-pulse" style="
        position:absolute;inset:0;border-radius:50%;background:#1A73E8;"></div>
      <div style="
        position:absolute;inset:0;border-radius:50%;
        background:#1A73E8;border:2.5px solid #fff;
        box-shadow:0 1px 4px rgba(0,0,0,.35);"></div>
    </div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

/* ===========================================================================
   Map behaviour helpers
   
   Each of these is a child of <MapContainer>, which is the only place
   useMap() can reach the Leaflet instance.
   =========================================================================== */

// <MapContainer center> is only read on first render, so changing it later does
// nothing. This watches the prop and animates the map there instead.
function Recenter({ center, radiusKm, animate }: {
  center: [number, number]; radiusKm: number; animate: boolean
}) {
  const map = useMap()

  useEffect(() => {
    // Zoom out as the radius grows, so the whole search circle stays visible.
    const zoom = radiusKm > 100 ? 8 : radiusKm > 40 ? 9 : radiusKm > 15 ? 11 : 12

    // flyTo is the eased, curved move a maps app makes; setView teleports.
    // The first render uses setView so the map does not visibly swoop on load.
    if (animate) map.flyTo(center, zoom, { duration: 0.9 })
    else map.setView(center, zoom)
  }, [center, radiusKm, animate, map])

  return null
}

// Fits every pin on screen at once. Without this, a space in Mombasa and one in
// Nairobi means the user has to zoom out by hand to discover the second exists.
function FitToSpaces({ spaces, enabled }: { spaces: Space[]; enabled: boolean }) {
  const map = useMap()

  useEffect(() => {
    if (!enabled) return
    const points = spaces
      .filter((s) => s.lat !== null && s.lng !== null)
      .map((s) => [s.lat as number, s.lng as number] as [number, number])

    if (points.length < 2) return // one pin has no bounds worth fitting

    map.flyToBounds(L.latLngBounds(points), {
      padding: [56, 56], // keeps pins clear of the floating controls
      maxZoom: 14,
      duration: 0.9,
    })
  }, [spaces, enabled, map])

  return null
}

// The floating +/- stack and "centre on me" button, bottom-right, the way
// every maps app places them. Leaflet's own control is hidden in globals.css.
function MapControls({ onLocate, locating }: { onLocate?: () => void; locating: boolean }) {
  const map = useMap()
  const ref = useRef<HTMLDivElement>(null)

  // These buttons sit INSIDE the Leaflet container, so without this a click on
  // "+" also reaches the map underneath — which zooms a second time — and a
  // drag on the control pans the map. Leaflet ships the two helpers for
  // exactly this case.
  useEffect(() => {
    if (!ref.current) return
    L.DomEvent.disableClickPropagation(ref.current)
    L.DomEvent.disableScrollPropagation(ref.current)
  }, [])

  return (
    <div ref={ref} className="absolute bottom-6 right-3 z-[1000] flex flex-col gap-2">
      {onLocate && (
        <button
          type="button"
          onClick={onLocate}
          aria-label="Centre on my location"
          title="Centre on my location"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-line
            bg-paper text-ink-muted shadow-[var(--shadow-lift)] transition-colors
            hover:text-azy-green active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round"
            className={locating ? 'animate-spin' : ''}>
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
            <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" />
          </svg>
        </button>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-paper shadow-[var(--shadow-lift)]">
        <button
          type="button"
          onClick={() => map.zoomIn()}
          aria-label="Zoom in"
          className="flex h-10 w-10 items-center justify-center text-ink-muted
            transition-colors hover:bg-paper-deep hover:text-ink active:scale-95"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor"
            strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <div className="h-px bg-line" />
        <button
          type="button"
          onClick={() => map.zoomOut()}
          aria-label="Zoom out"
          className="flex h-10 w-10 items-center justify-center text-ink-muted
            transition-colors hover:bg-paper-deep hover:text-ink active:scale-95"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor"
            strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14" /></svg>
        </button>
      </div>
    </div>
  )
}

/* ===========================================================================
   The map
   =========================================================================== */

export default function SpacesMap({
  spaces, center, radiusKm, showRadius, onLocate, locating = false,
  accuracyMetres = 0, fitAll = false,
}: {
  spaces: Space[]
  center: [number, number] // [lat, lng] — Leaflet's order, not GeoJSON's
  radiusKm: number
  showRadius: boolean      // false when browsing all spaces rather than searching nearby
  /** Wired to the page's geolocation call, so the in-map button works too. */
  onLocate?: () => void
  locating?: boolean
  /** From the browser's geolocation reading. Drawn as the lighter outer ring. */
  accuracyMetres?: number
  /** Zoom to fit every pin instead of honouring `center`. */
  fitAll?: boolean
}) {
  const [layer, setLayer] = useState<BaseLayerKey>('map')

  // The very first render should not animate — a swoop on page load reads as a
  // glitch. Every change after that does.
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const base = BASE_LAYERS[layer]

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom
        // Replaced by our own control, bottom-right.
        zoomControl={false}
        // A map with no height renders as a 0px-tall strip, so this is required.
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          // Changing the key forces React to mount a fresh tile layer when the
          // user switches base map, instead of trying to reuse the old one.
          key={layer}
          attribution={base.attribution}
          url={base.url}
          maxZoom={base.maxZoom}
        />

        {fitAll
          ? <FitToSpaces spaces={spaces} enabled={fitAll} />
          : <Recenter center={center} radiusKm={radiusKm} animate={mounted} />}

        {/* --- "Near me" overlay ------------------------------------------- */}
        {showRadius && (
          <>
            {/* The search area. Leaflet wants metres, the UI talks kilometres. */}
            <Circle
              center={center}
              radius={radiusKm * 1000}
              pathOptions={{
                color: '#1A73E8', fillColor: '#1A73E8',
                fillOpacity: 0.06, weight: 1.5, dashArray: '6 6',
              }}
            />

            {/* How precise the browser said the reading was. On a laptop with
                no GPS this can be hundreds of metres, and showing it is more
                honest than a dot that implies certainty. */}
            {accuracyMetres > 0 && (
              <Circle
                center={center}
                radius={accuracyMetres}
                pathOptions={{
                  color: '#1A73E8', fillColor: '#1A73E8',
                  fillOpacity: 0.12, weight: 0,
                }}
              />
            )}

            <Marker position={center} icon={youIcon}>
              <Popup>
                <div className="px-3.5 py-3">
                  <p className="text-[13px] font-medium text-ink">You are here</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Searching within {radiusKm} km
                  </p>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {/* --- One pin per space -------------------------------------------
            The API already flipped GeoJSON's [lng, lat] into plain lat/lng for
            us (see spaceController's decorate), so we can use them directly.
            Spaces missing coordinates are skipped rather than pinned at [0,0]
            in the Atlantic. */}
        {spaces
          .filter((s) => s.lat !== null && s.lng !== null)
          .map((s) => (
            <Marker
              key={s._id}
              position={[s.lat as number, s.lng as number]}
              icon={pinIcon(s.spaceType)}
            >
              <Popup>
                {/* Styled as an info card rather than Leaflet's default text
                    bubble — the wrapper's padding and radius are overridden in
                    globals.css so this div fills it edge to edge. */}
                <div className="w-full">
                  {s.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.imageUrl} alt="" className="h-24 w-full object-cover" />
                  )}

                  <div className="px-3.5 py-3">
                    {s.spaceType && (
                      <span className="mb-1.5 inline-block rounded-full bg-azy-green-soft px-2
                        py-0.5 text-[9.5px] font-medium text-azy-green">
                        {s.spaceType}
                      </span>
                    )}

                    <p className="font-display text-[14px] font-semibold leading-snug text-ink">
                      {s.name}
                    </p>

                    {s.address && (
                      <p className="mt-1 text-[11.5px] leading-relaxed text-ink-muted">{s.address}</p>
                    )}

                    {s.contactInfo?.phone && (
                      <a href={`tel:${s.contactInfo.phone}`}
                        className="mt-2 block text-[11.5px] font-medium text-azy-red hover:underline">
                        {s.contactInfo.phone}
                      </a>
                    )}

                    {/* Hands the coordinates to whatever navigation app the
                        user actually has. We are not trying to replace
                        turn-by-turn directions — just to get them there. */}
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg
                        bg-azy-green px-3 py-1.5 text-[11.5px] font-medium text-white
                        transition-opacity hover:opacity-90"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
                        strokeLinejoin="round"><path d="M3 11l19-9-9 19-2-8-8-2z" /></svg>
                      Directions
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

        <MapControls onLocate={onLocate} locating={locating} />
      </MapContainer>

      {/* --- Base-layer switcher ------------------------------------------
          Bottom-left, as a live thumbnail of the other style — the same
          affordance Google Maps uses. z-[1000] puts it above Leaflet's panes,
          which sit in the 400-700 range. */}
      <button
        type="button"
        onClick={() => setLayer((l) => (l === 'map' ? 'satellite' : 'map'))}
        aria-label={`Switch to ${layer === 'map' ? 'satellite' : 'map'} view`}
        className="absolute bottom-6 left-3 z-[1000] overflow-hidden rounded-xl border-2
          border-paper bg-paper shadow-[var(--shadow-lift)] transition-transform
          hover:scale-105 active:scale-95"
      >
        <span
          className="block h-14 w-14 bg-cover bg-center"
          style={{
            // A single tile of the *other* style, so the button previews what
            // tapping it will do.
            backgroundImage: layer === 'map'
              ? "url('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/11/1035/1215')"
              : "url('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/11/1035/1215')",
          }}
        />
        <span className="absolute inset-x-0 bottom-0 bg-ink/65 py-0.5 text-center
          text-[9px] font-medium text-white backdrop-blur-sm">
          {layer === 'map' ? 'Satellite' : 'Map'}
        </span>
      </button>
    </div>
  )
}
