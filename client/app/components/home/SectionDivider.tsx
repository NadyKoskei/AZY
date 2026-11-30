// app/components/home/SectionDivider.tsx
// A hairline between landing-page sections. It fades out at both ends rather
// than running edge to edge, which keeps the page feeling composed instead of
// ruled into boxes.

export default function SectionDivider() {
  return (
    <div className="w-full px-7 md:px-10">
      <div className="mx-auto h-px max-w-5xl bg-gradient-to-r
        from-transparent via-[var(--color-line)] to-transparent" />
    </div>
  )
}
