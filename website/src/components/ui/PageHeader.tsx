import type { ReactNode } from "react";

type PageHeaderProps = {
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
};

/** Eyebrow + page title + lead paragraph used at the top of content pages. */
export function PageHeader({ eyebrow, title, children }: PageHeaderProps) {
  return (
    <header>
      {eyebrow && (
        <p className="mb-3 text-xs uppercase tracking-[0.3em] text-slate-500">{eyebrow}</p>
      )}
      <h1 className="text-4xl font-semibold text-slate-900">{title}</h1>
      {children && <p className="mt-4 text-base text-slate-600">{children}</p>}
    </header>
  );
}
