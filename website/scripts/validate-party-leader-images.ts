/**
 * Validates that all party leader images are accessible.
 * Checks HTTP status codes and content types for each image URL.
 */

import { partyLeaders, type PartyLeader } from "../src/data/party-leaders";

type ValidationResult = {
  leader: PartyLeader;
  error?: string;
  statusCode?: number;
  contentType?: string;
};

const REQUEST_TIMEOUT_MS = 10000;
const REQUEST_DELAY_MS = 1000; // delay between requests to avoid rate limiting
const MAX_RETRIES = 2; // retries for HTTP 429

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function describeError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  if (error.name === "AbortError" || error.name === "TimeoutError") return `Request timeout after ${REQUEST_TIMEOUT_MS}ms`;
  if (error instanceof AggregateError) {
    const messages = error.errors.map((e) => (e instanceof Error ? e.message : String(e)));
    return `${error.message} (${messages.join(", ")})`;
  }
  if (error.cause) return `${error.message} (cause: ${error.cause})`;
  return error.message || String(error);
}

async function validateImage(leader: PartyLeader, retryCount = 0): Promise<ValidationResult> {
  try {
    const response = await fetch(leader.imageUrl, {
      method: "HEAD",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ImageValidator/1.0)" },
    });
    const statusCode = response.status;

    if (statusCode === 429 && retryCount < MAX_RETRIES) {
      const retryDelay = (retryCount + 1) * 2000;
      console.log(`  ⚠ Rate limited, retrying in ${retryDelay}ms (attempt ${retryCount + 1}/${MAX_RETRIES})...`);
      await sleep(retryDelay);
      return validateImage(leader, retryCount + 1);
    }

    if (!response.ok) {
      return { leader, statusCode, error: `HTTP ${statusCode}: ${response.statusText}` };
    }

    const contentType = response.headers.get("content-type") ?? undefined;
    if (!contentType?.startsWith("image/")) {
      return {
        leader,
        statusCode,
        contentType,
        error: `Invalid content type: ${contentType ?? "unknown"}. Expected image/*`,
      };
    }

    return { leader, statusCode, contentType };
  } catch (error) {
    return { leader, error: describeError(error) };
  }
}

async function main() {
  console.log(`Validating ${partyLeaders.length} party leader images...\n`);

  // Sequential with a delay between requests to avoid rate limiting.
  const results: ValidationResult[] = [];
  for (const [i, leader] of partyLeaders.entries()) {
    if (i > 0) await sleep(REQUEST_DELAY_MS);
    results.push(await validateImage(leader));
  }

  for (const { leader, error, statusCode, contentType } of results) {
    const label = `${leader.partyLetter} (${leader.partyName}) - ${leader.leaderName}`;
    if (!error) {
      console.log(`✓ ${label}`);
      continue;
    }
    console.error(`✗ ${label}`);
    console.error(`  URL: ${leader.imageUrl}`);
    console.error(`  Error: ${error}`);
    if (statusCode) console.error(`  Status: ${statusCode}`);
    if (contentType) console.error(`  Content-Type: ${contentType}`);
    console.error("");
  }

  const failures = results.filter((r) => r.error).length;
  console.log(`\nSummary: ${results.length - failures} passed, ${failures} failed`);

  if (failures > 0) {
    console.error(`\n❌ Validation failed: ${failures} image(s) are inaccessible`);
    process.exit(1);
  }
  console.log(`\n✅ All images are accessible`);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
