"use client";

import { Link } from "@/components/ui/Link";
import { usePathname } from "next/navigation";
import { HeaderButton } from "@/components/ui/HeaderButton";
import { useEffect, useRef, useState } from "react";

const defaultActiveClassName = "text-slate-950 underline underline-offset-8";
const defaultInactiveClassName =
  "text-slate-500 hover:text-slate-950";

const navLinks = [
  { href: "/", label: "Overblik" },
  { href: "/polls", label: "Målingerne" },
  { href: "/fv26", label: "Prognose" },
];

const omLinks = [
  { href: "/om", label: "Om siden" },
  { href: "/om/metoder", label: "Metoder" },
  { href: "/om/privatliv", label: "Privatliv" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const omDetailsRef = useRef<HTMLDetailsElement | null>(null);
  const [isOmOpen, setIsOmOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (!omDetailsRef.current) return;
      const target = event.target as Node | null;
      if (omDetailsRef.current.contains(target)) return;
      if (isOmOpen) setIsOmOpen(false);
    }
    document.addEventListener("click", handleDocumentClick);
    return () => document.removeEventListener("click", handleDocumentClick);
  }, [isOmOpen]);

  return (
    <header className="site-header">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        {/* Logo */}
        <Link
          href="/"
          className="site-wordmark"
          aria-label="Gå til forsiden"
        >
          <span>Hvem vinder valget?</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-2 md:flex md:gap-3">
          {navLinks.map((link) => (
            <HeaderButton key={link.href} href={link.href} label={link.label} />
          ))}

          <details ref={omDetailsRef} className="relative" open={isOmOpen}>
            <summary
              className={`list-none cursor-pointer px-4 py-2 text-sm font-medium transition ${
                pathname?.startsWith("/om") ? defaultActiveClassName : defaultInactiveClassName
              }`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsOmOpen((prev) => !prev);
              }}
            >
              Om
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-sm border border-slate-200 bg-white shadow-sm">
              <div className="py-2">
                {omLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="block px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                    onClick={() => setIsOmOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </details>
        </div>

        {/* Mobile hamburger button */}
        <button
          className="flex items-center justify-center rounded-sm p-3 text-slate-700 transition hover:bg-slate-100 md:hidden"
          aria-label={isMobileMenuOpen ? "Luk menu" : "Åbn menu"}
          aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
        >
          {isMobileMenuOpen ? (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  pathname === link.href ? defaultActiveClassName : "text-slate-700 hover:bg-slate-50"
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}

            <div className="my-1 border-t border-slate-100" />
            <p className="px-4 pb-1 pt-0.5 text-xs font-medium uppercase tracking-wider text-slate-400">Om</p>

            {omLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  pathname === link.href ? defaultActiveClassName : "text-slate-700 hover:bg-slate-50"
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
