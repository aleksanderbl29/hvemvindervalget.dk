import Link from "next/link";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="mx-auto flex max-w-6xl items-center flex-wrap justify-between gap-4 px-6 py-6 text-sm">
        <p className="flex items-center gap-1.5">
          <span aria-hidden="true">©</span>
          <span>{year} Hvem vinder valget?</span>
        </p>

        <nav className="flex flex-wrap gap-x-6 gap-y-3" aria-label="Læs videre">
          <Link className="footer-link" href="/valg/2022">Valget i 2022</Link>
          <Link className="footer-link" href="/om/metoder">Metode</Link>
        <a
          href="https://github.com/aleksanderbl29/hvemvindervalget.dk"
          target="_blank"
          rel="noreferrer"
          className="footer-link"
        >
          Besøg på GitHub
        </a>
        </nav>
      </div>
    </footer>
  );
}

