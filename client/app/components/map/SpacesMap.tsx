// app/components/map/SpacesMap.tsx
// FR-11 / UC-09 — the Leaflet map itself.
//
// WHY THIS IS A SEPARATE FILE FROM THE PAGE:
// Leaflet reaches for `window` and `document` as soon as it loads. Next.js
// renders components on the server first, where neither exists — so importing
// Leaflet normally crashes the build with "window is not defined".
//
// The fix is in the page (app/(app)/spaces/map/page.tsx): it pulls this file in
// with next/dynamic and `ssr: false`, which skips server rendering for this
// component only. That is why the map lives here rather than inline.

'use client'

import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { useEffect } from 'react'
import L from 'leaflet'

// Leaflet ships its own stylesheet. Without it the tiles stack vertically and
// the map looks broken — it is not optional.
import 'leaflet/dist/leaflet.css'

import type { Space } from '@/types'

// --- Marker icon ----------------------------------------------------------
// Leaflet's default marker is a PNG it locates by relative URL, which breaks
// under any bundler. Rather than patching those paths, we draw the pin with a
// divIcon (plain HTML + CSS), so there is no image to go missing and the pin
// matches the AZY red.
const pinIcon = L.divIcon({
  className: '', // suppress Leaflet's default styling
  html: `<div style="
    width:18px;height:18px;border-radius:50% 50% 50% 0;
    background:#C8332A;border:2px solid #fff;
    transform:rotate(-45deg);box-shadow:0 1px 4px rgba(0,0,0,.4);
  "></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 18],   // the tip of the pin, not its centre, marks the spot
  popupAnchor: [0, -18], // so the popup opens above the pin
})

// A visually distinct pin for "you are here".
const youIcon = L.divIcon({
  className: '',
  html: `<div style="
    width:14px;height:14px;border-radius:50%;
    background:#1A6B3A;border:3px solid #fff;
    box-shadow:0 1px 4px rgba(0,0,0,.4);
  "></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
})

// --- Recentre helper -----------------------------------------------------
// <MapContainer center> is only read on first render, so changing it later does
// nothing. To follow the search centre we need the map instance itself, which
// useMap() provides to any child of MapContainer.
function Recenter({ center, radiusKm }: { center: [number, number]; radiusKm: number }) {
  const map = useMap()

  useEffect(() => {
    // Zoom out as the radius grows, so the whole search circle stays visible.
    const zoom = radiusKm > 100 ? 8 : radiusKm > 40 ? 9 : radiusKm > 15 ? 11 : 12
    map.setView(center, zoom)
  }, [center, radiusKm, map])

  return null
}

export default function SpacesMap({
  spaces, center, radiusKm, showRadius,
}: {
  spaces: Space[]
  center: [number, number] // [lat, lng] — Leaflet's order, not GeoJSON's
  radiusKm: number
  showRadius: boolean      // false when browsing all spaces rather than searching nearby
}) {
  return (
    <MapContainer
      center={center}
      zoom={11}
      scrollWheelZoom
      // A map with no height renders as a 0px-tall strip, so this is required.
      style={{ height: '100%', width: '100%' }}
    >
      {/* OpenStreetMap tiles — free and needs no API key. The attribution is a
          condition of use, so do not remove it. */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <Recenter center={center} radiusKm={radiusKm} />

      {/* The search area, drawn only in "nearby" mode. Leaflet wants metres. */}
      {showRadius && (
        <>
          <Circle
            center={center}
            radius={radiusKm * 1000}
            pathOptions={{ color: '#1A6B3A', fillColor: '#1A6B3A', fillOpacity: 0.06, weight: 1 }}
          />
          <Marker position={center} icon={youIcon}>
            <Popup>Search centre</Popup>
          </Marker>
        </>
      )}

      {/* One pin per space. The API already flipped GeoJSON's [lng, lat] into
          plain lat/lng for us (see spaceController's decorate), so we can use
          them directly. Spaces missing coordinates are skipped rather than
          pinned at [0,0] in the Atlantic. */}
      {spaces
        .filter((s) => s.lat !== null && s.lng !== null)
        .map((s) => (
          <Marker key={s._id} position={[s.lat as number, s.lng as number]} icon={pinIcon}>
            <Popup>
              <div style={{ minWidth: 140 }}>
                <strong style={{ fontSize: 13 }}>{s.name}</strong>
                {s.spaceType && (
                  <div style={{ fontSize: 11, color: '#5A5754' }}>{s.spaceType}</div>
                )}
                {s.address && (
                  <div style={{ fontSize: 11, color: '#5A5754', marginTop: 4 }}>{s.address}</div>
                )}
                {s.contactInfo?.phone && (
                  <div style={{ fontSize: 11, marginTop: 4 }}>{s.contactInfo.phone}</div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  )
}
