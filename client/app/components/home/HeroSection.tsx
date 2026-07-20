"use client";

import Link from "next/link";


const STATS = [
  { value: "1,200+", label: "Creatives" },
  { value: "340+", label: "Creative spaces" },
  { value: "80+", label: "Collectives" },
  { value: "47", label: "Counties" },
];

export default function HeroSection() {
  return (
    <section className="flex w-full flex-col items-center px-7 pb-12 pt-12 md:px-10">
      <div className="mx-auto max-w-2xl text-center lg:max-w-4xl">
        <div className="mb-3.5 text-[11px] md:text-xs font-medium uppercase tracking-[0.12em] text-(--azy-red)">
          For those who are crazy enough to create
        </div>

        <h1 className="font-display mb-3.5 text-center text-3xl font-semibold leading-[1.1] tracking-tight text-(--text-primary) md:text-5xl lg:text-6xl">
          Where creatives <em className="font-semibold italic text-(--azy-red)">find</em> each other.
        </h1>
        
        <p className="mx-auto mb-2 max-w-md text-sm md:text-base leading-relaxed text-(--text-secondary)">
          Showcase your portfolio, list artworks for sale, discover creative
          spaces, and join the conversation — all in one secure platform
          built for Kenya.
        </p>

        <p className="mb-6 text-xs md:text-sm text-(--text-muted)">
          Built by creatives, for creatives —{" "}
          <span className="font-medium text-(--text-primary)">
            AZY Platform
          </span>{" "}
          · Nairobi, Kenya
        </p>

        <div className="mb-9 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/auth/register"
            className="rounded-lg bg-(--azy-red) px-5 py-2.5 text-[13px] md:text-sm font-medium text-white transition-colors hover:bg-(--azy-red-dark)"
          >
            Join the community
          </Link>
          <Link
            href="/discover"
            className="rounded-lg border border-[rgba(26,24,22,0.3)] px-5 py-2.5 text-[13px] md:text-sm font-medium text-(--text-primary) transition-colors hover:border-(--text-primary)"
          >
            Explore the platform
          </Link>
        </div>

        <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex-1 min-w-[100px] sm:flex-none">
              <div className="font-display text-xl md:text-2xl font-semibold text-(--text-primary)">
                {stat.value}
              </div>
              <div className="mt-0.5 text-[11px] md:text-xs text-(--text-muted)]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
