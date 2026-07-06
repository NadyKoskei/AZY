export default function NotificationsPage() {
  return (
    <main className="min-h-screen bg-(--surface-base) px-6 py-16 text-(--text-primary)">
      <div className="mx-auto max-w-4xl rounded-2xl border border-(--border-subtle) bg-(--surface-cream) p-8 shadow-sm">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-(--azy-red)">
          NOTIFICATIONS
        </p>
        <h1 className="font-display mb-3 text-3xl font-semibold">Your updates</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-(--text-secondary)">
          Stay on top of messages, invitations, and new opportunities that matter to you.
        </p>
      </div>
    </main>
  )
}
