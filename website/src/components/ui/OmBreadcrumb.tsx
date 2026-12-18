import { Link } from "@/components/ui/Link";

const REPO_URL = "https://github.com/aleksanderbl29/hvemvindervalget.dk";

type OmBreadcrumbProps = {
  /** Label of the current sub-page, e.g. "Metoder". */
  current: string;
  /** Repo-relative path of the page source, used for the version-history link. */
  sourcePath: string;
};

export function OmBreadcrumb({ current, sourcePath }: OmBreadcrumbProps) {
  return (
    <nav className="mb-8 flex items-center justify-between text-sm text-slate-500">
      <div>
        <Link href="/om" className="transition hover:text-slate-700">
          Om
        </Link>
        <span className="mx-2">/</span>
        <span className="text-slate-800">{current}</span>
      </div>
      <a
        href={`${REPO_URL}/commits/main/${sourcePath}`}
        target="_blank"
        rel="noopener noreferrer"
        className="transition hover:text-slate-700"
      >
        Versionshistorik
      </a>
    </nav>
  );
}
