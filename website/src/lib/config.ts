// Waiting mode is on when NEXT_PUBLIC_WAITING_MODE is "true" or unset; any other value turns it off.
export const waitingMode = (process.env.NEXT_PUBLIC_WAITING_MODE ?? "true") === "true";

// Current election configuration - update this when the current election changes
export const currentElection = {
  name: "Folketingsvalg 2026",
  slug: "fv26",
} as const;

// The date of the last general election (Folketingsvalg)
export const LAST_ELECTION_DATE = "2022-11-01";
