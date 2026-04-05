"use client";

import clsx from "clsx";
import { MoonStar } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/nightbreath", label: "Signals" },
  { href: "/pulse", label: "Pulse" },
  { href: "/map", label: "Map" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/toolkit", label: "Toolkit" },
  { href: "/sources", label: "Sources" },
];

export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#05070fcc]/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 py-3 md:px-8">
        <Link href="/" className="group inline-flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/5 text-cyan-200 transition group-hover:border-cyan-300/60 group-hover:text-cyan-100">
            <MoonStar size={18} />
          </span>
          <div>
            <p className="font-display text-lg font-semibold tracking-tight text-white">NightBreath</p>
            <p className="text-[10px] uppercase tracking-[0.28em] text-slate-400">Heat Justice Observatory</p>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "rounded-xl px-4 py-2 text-sm font-medium transition",
                  isActive
                    ? "bg-gradient-to-r from-cyan-500/25 to-violet-500/25 text-white shadow-[0_0_30px_rgba(34,211,238,0.18)]"
                    : "text-slate-300 hover:bg-white/8 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
