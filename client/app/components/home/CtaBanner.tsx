'use client'

import Link from 'next/link'

export default function CtaBanner() {
  return (
    <div className="mx-7 mb-11 flex flex-col items-center justify-between gap-4 rounded-xl bg-(--azy-black) p-7 sm:flex-row">
      <div className="text-center sm:text-left">
        <div className="font-display mb-1 text-xl font-semibold text-white">
          Ready to join the movement?
        </div>
        <div className="text-xs text-white/50">
          Free to join. Built for Kenya&rsquo;s creative community.
        </div>
      </div>
      <Link
        href="/auth/register"
        className="shrink-0 whitespace-nowrap rounded-lg bg-(--azy-red) px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-(--azy-red-dark)"
      >
        Get started — it&rsquo;s free
      </Link>
    </div>
  )
}