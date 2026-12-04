"use client";

import { Link } from "@/components/ui/Link";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";

interface HeaderButtonProps {
  href: string;
  label: string;
  activeClassName?: string;
  inactiveClassName?: string;
}

const defaultActiveClassName =
  "text-slate-950 underline underline-offset-8";
const defaultInactiveClassName =
  "text-slate-500 hover:text-slate-950";

export function HeaderButton({
  href,
  label,
  activeClassName = defaultActiveClassName,
  inactiveClassName = defaultInactiveClassName,
}: HeaderButtonProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = pathname?.startsWith(href);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const supportsViewTransitions =
      typeof document !== "undefined" &&
      "startViewTransition" in document;

    // Basic logging so we can see how often and from where nav clicks happen.
    // This helps validate that the nav-based view transitions are wired correctly.
    console.log("[HeaderButton] navigate", {
      from: pathname,
      to: href,
      supportsViewTransitions,
    });

    if (pathname === href) return;

    // Use the View Transitions API when available for smoother nav changes.
    if (supportsViewTransitions) {
      event.preventDefault();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (document as any).startViewTransition(() => {
        router.push(href);
      });
    }
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      aria-current={isActive ? "page" : undefined}
      className={`header-nav-button px-4 py-2 text-sm font-medium ${
        isActive
          ? `header-nav-button--active ${activeClassName}`
          : inactiveClassName
      }`}
    >
      {label}
    </Link>
  );
}
