'use client'

export default function StorySection() {
  return (
    <section className="w-full bg-(--surface-cream) px-7 py-11 md:px-10">
      <div className="grid grid-cols-1 items-center gap-6 ">
        <div>
          <div className="mb-2.5 text-center text-[11px] md:text-xs font-medium uppercase tracking-widest text-(--azy-red)">
            Our story
          </div>
          <h2 className="font-display mb-2.5 text-center text-2xl md:text-3xl font-semibold text-(--text-primary)">
            Built because the gap was too obvious to ignore.
          </h2>
          <p className="mx-auto mb-3.5 max-w-lg text-center text-[13px] md:text-base leading-relaxed text-(--text-secondary)">
            AZY Platform was built by two Kenyan creatives who got tired of watching
            talent go unseen — painters, poets, sculptors and musicians scattered
            across the same city, with no single place to find each other.
          </p>


        </div>

      </div>
    </section>
  )
}

