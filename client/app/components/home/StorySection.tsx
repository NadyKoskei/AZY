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

          <blockquote className="mb-3.5 rounded-r-lg border-l-[3px] border-(--azy-red) bg-white px-5 py-4">
            <p className="font-display text-base md:text-lg italic leading-relaxed text-(--text-primary)">
              &ldquo;Talent alone is not enough when the infrastructure to support it is missing.&rdquo;
            </p>
          </blockquote>
          <p className="pl-5 text-xs md:text-sm text-(--text-muted)">— AZY Platform, Concept Note</p>

          <p className="mt-3.5 text-xs md:text-sm leading-relaxed text-(--text-muted)">
            Built in Nairobi, for every creative in Kenya — connecting artists,
            collectives, creative spaces and enthusiasts in one trusted space.
          </p>
        </div>

      </div>
    </section>
  )
}

