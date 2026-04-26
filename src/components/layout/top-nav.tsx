"use client";

import clsx from "clsx";
import { Menu, MoonStar, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/nightbreath", label: "Signals" },
  { href: "/pulse", label: "Pulse" },
  { href: "/map", label: "Map" },
  { href: "/toolkit", label: "Toolkit" },
  { href: "/sources", label: "Sources" },
];

export function TopNav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Prevent scroll when mobile menu open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#05070fcc]/90 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-4 py-3 md:px-8">
          <Link href="/" className="group inline-flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/5 text-cyan-200 transition group-hover:border-cyan-300/60 group-hover:text-cyan-100">
              <MoonStar size={18} />
            </span>
            <div>
              <p className="font-display text-lg font-semibold tracking-tight text-white">NightBreath</p>
              <p className="text-[10px] uppercase tracking-[0.28em] text-slate-400">Heat Justice Observatory</p>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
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

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/10"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile menu overlay */}
      <div
        className={clsx(
          "fixed inset-0 z-40 md:hidden transition-all duration-300",
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        )}
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
        {/* Slide-in panel */}
        <nav
          className={clsx(
            "absolute right-0 top-0 h-full w-72 border-l border-white/10 bg-[#080d1a]/95 backdrop-blur-2xl p-6 pt-20 transition-transform duration-300 flex flex-col gap-2",
            mobileOpen ? "translate-x-0" : "translate-x-full",
          )}
        >
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={clsx(
                  "rounded-xl px-4 py-3 text-base font-medium transition",
                  isActive
                    ? "bg-gradient-to-r from-cyan-500/20 to-violet-500/20 text-white shadow-[0_0_20px_rgba(34,211,238,0.12)]"
                    : "text-slate-300 hover:bg-white/8 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
