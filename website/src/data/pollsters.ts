/**
 * Canonical registry of Danish polling companies.
 * The `name` field must match the pollster values stored in the polls database table.
 */

export interface Pollster {
  /** Name as it appears in the polls.pollster database column */
  name: string;
  /** Short display name */
  shortName: string;
  /** Logo URL — uses Google Favicon Service as a reliable public source */
  logoUrl: string;
}

const faviconUrl = (domain: string) =>
  `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

export const POLLSTERS: Pollster[] = [
  { name: "Epinion", shortName: "Epinion", logoUrl: faviconUrl("epinion.dk") },
  { name: "Verian", shortName: "Verian", logoUrl: faviconUrl("veriangroup.com") },
];

const POLLSTER_BY_NAME = new Map(POLLSTERS.map((p) => [p.name.toLowerCase(), p]));

/** Return the Pollster entry for a name (case-insensitive), or a fallback that guesses a .dk logo. */
export function getPollster(name: string): Pollster {
  return (
    POLLSTER_BY_NAME.get(name.toLowerCase()) ?? {
      name,
      shortName: name,
      logoUrl: faviconUrl(`${name.toLowerCase().replace(/\s+/g, "")}.dk`),
    }
  );
}
