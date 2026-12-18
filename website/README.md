## hvemvindervalget.dk frontend

Website for hvemvindervalget.dk, built with the Next.js App Router, TypeScript, Tailwind CSS, and PNPM.
Pages read tables from Neon Postgres. The R pipeline in [`../pipeline`](../pipeline) publishes the poll tables (`parties`, `polls`, `pollsters`, `latest_poll`, `weighted_poll`). The forecast tables read on `/` (`vote_forecast_summary`, `seat_summary`) are **not** published by the pipeline yet: they exist only as local targets, so on a fresh database the forecast sections show an error until those tables are loaded separately. Because `/`, `/fv26` and `/polls` are prerendered, the site only shows new data after a rebuild and redeploy: do one after each pipeline run and after loading the forecast tables.

## Requirements

- Node.js 24 from the repository Nix shell
- PNPM `^10`
- Nix with `nix-command` and `flakes` enabled. Add `experimental-features = nix-command flakes` to `~/.config/nix/nix.conf`.
- A `DATABASE_URL` for the Neon database (pages render an empty state without it)

## Setup

```bash
nix develop -c pnpm --dir website install
cp website/env.example website/.env.local   # populate DATABASE_URL + flags
nix develop -c pnpm --dir website dev        # http://localhost:3000
```

## Scripts

| Command        | Description                           |
| -------------- | ------------------------------------- |
| `nix develop -c pnpm --dir website dev`     | Start Next dev server                 |
| `nix develop -c pnpm --dir website build`   | Production build                      |
| `nix develop -c pnpm --dir website start`   | Run the compiled server               |
| `nix develop -c pnpm --dir website lint`    | Run `eslint . --max-warnings=0`       |
| `nix develop -c pnpm --dir website typecheck` | Run TypeScript in `--noEmit` mode   |
| `nix develop -c pnpm --dir website validate:images` | Check that party leader images resolve |

## Environment variables

| Variable | Description | Default |
| -------- | ----------- | ------- |
| `DATABASE_URL` | Neon/Postgres connection string (server only). Needed at **build time** too: `/`, `/fv26` and `/polls` are prerendered during `pnpm build`, so a build without it serves empty states until the next build, even if it is set at startup. | unset |
| `NEXT_PUBLIC_WAITING_MODE` | Show the holding page instead of the model: `"true"` or unset enables it, any other value disables it | `true` |
| `NEXT_PUBLIC_ANALYTICS_PROXY_PATH` | Path segment for the Vercel analytics proxy rewrites | `_backend` |

Set these in `.env.local`. Only `NEXT_PUBLIC_*` variables are exposed to the browser.

## Project layout

- `src/app` – App Router routes (`/`, `/fv26`, `/polls`, `/om/*`, plus placeholder and legacy analysis routes).
- `src/components` – Layout, charts and small UI primitives (`PartyBadge`, `PageHeader`, `ChartShell`, …).
- `src/data` – Static registries: parties, pollsters and party leaders.
- `src/lib` – Config, the `queryDb` database helper, forecast loaders and color utilities.

## Charts

- The forecast charts on `/` are hand-written SVG server components.
- `/polls` uses Recharts on the client.
- `/analyse/kv25` renders a legacy Plotly spec stored in the `plots` table.

## Deployment

- **Serverless**: Deploy the `website/` directory directly to Vercel/Netlify/Fly.io.
- **Containers**: Build using `pnpm install --frozen-lockfile && pnpm build` and run `pnpm start`.
