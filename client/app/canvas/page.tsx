export default function CanvasPage() {
  return (
    <main className="min-h-screen bg-(--surface-base) px-6 py-16 text-(--text-primary)">
      <div className="mx-auto max-w-4xl rounded-2xl border border-(--border-subtle) bg-white p-8 shadow-sm">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-(--azy-red)">
          CANVAS
        </p>
        <h1 className="font-display mb-3 text-3xl font-semibold">Creative workspace</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-(--text-secondary)">
          Sketch ideas, plan your next move, and organize your creative process in one place.
        </p>
      </div>
    </main>
  )
}
