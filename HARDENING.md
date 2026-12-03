# fenix — Hardening

How the web app (`apps/web`) and its database are protected and why. Any security change must respect it. Tools and versions live in `STACK.md`.

fenix promises that nobody will know who answered (`MANIFESTO.md`). Each measure here protects that promise, and each one is cheap. They don't replace writing safe code: they limit the damage when something fails (a bug, an injected script, a compromised dependency).

## Outbound calls
The app makes no call home. Updates come only through Dependabot. The one outbound call is sending survey emails.

| Measure | What it does | Why |
|---|---|---|
| Resend is the one allowed outbound call | Only the Resend email sender calls out, to `https://api.resend.com/emails`, to deliver a survey email. Without `RESEND_API_KEY` the console sender is used and nothing leaves. | The person's email address goes only to the provider that delivers the email, and only to send it. |
| `NEXT_TELEMETRY_DISABLED=1` in every `next` script and in the image | Next.js sends no usage telemetry. | Nothing leaves our machines unless we decide it. |
| `experimental.agentUpgrade: false` in `next.config.ts` | `next dev` and `next build` don't query npm for advisories and don't stop coding agents to suggest `next upgrade`. | Upgrades go only through Dependabot and the 72h minimum release age (`STACK.md`), never through an agent following a prompt. |

## Security headers
Set in `next.config.ts` on every response.

| Header | What it does | Threat it stops | Why in fenix |
|---|---|---|---|
| No `X-Powered-By` (`poweredByHeader: false`) | Doesn't announce the framework. | An attacker targeting known Next.js vulnerabilities directly. | It gives nothing to the person and something to an attacker. |
| `Referrer-Policy: no-referrer` | The browser never sends the page URL to other sites (links, external resources). | Leaking sensitive data in the URL. | Survey links carry a token. If it leaks, someone else could open the person's survey or tie it to them: it breaks "nobody will know it was you". |
| `X-Content-Type-Options: nosniff` | The browser trusts the declared `Content-Type` and never guesses it. | A file served as text or image being run as a script (XSS). | Closes a classic XSS path at no cost. |
| `X-Frame-Options: DENY` | No site can embed fenix in an `<iframe>`. | Clickjacking: a hidden fenix page under a fake one tricks the person into clicking (an answer, deleting their data). | Answers and actions must be the person's own choice. The company dashboard can't be embedded either. |
| `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()` | Blocks browser APIs fenix doesn't use. | An injected script asking for camera, microphone or location; interest-based ad tracking. | "We keep only what you share": what can't be asked for can't be taken. |

## Events API
`POST /api/events` (`STACK.md`, Events API).

| Measure | What it does | Why |
|---|---|---|
| API key on every request (`Authorization: Bearer`) | The key is hashed and looked up; missing or unknown → `401`. A company only reaches its own events. | Nobody can create surveys, and send emails, on behalf of a company. |
| Body validated at the edge | `event`, `email` and `occurredAt` are checked before anything runs; invalid → `422`. | Inside, the code trusts its types (`CONVENTIONS.md`). |

## Survey links
Each survey email carries a link `<PUBLIC_APP_URL>/s/<token>`.

| Measure | What it does | Why |
|---|---|---|
| Token of 256 random bits | The link can't be guessed or enumerated. | Whoever has the link can open the survey: it must belong to the person alone. |
| Only the token's SHA-256 hash stored, unique | The database never holds the token in clear. | A leaked database or backup can't open anyone's survey. Tokens are long and random, so a fast hash is enough. |
| Expires 7 days after the event (`occurredAt`); events whose window already passed, or dated in the future (beyond 5 minutes of clock skew), are rejected | An old link found in a mailbox is useless, and no link lives longer than 7 days. | Less time for a leaked link to be used; fenix only asks about something the person just lived. |

## Container
`apps/web/Dockerfile`.

| Measure | What it does | Why |
|---|---|---|
| Base image pinned by digest, updated by Dependabot with the 3-day cooldown | The image is exactly the one reviewed; a retagged image can't slip in. | Same supply chain rules as npm dependencies. |
| Same install rules as the repo (frozen lockfile, `pnpm-workspace.yaml` settings) | The image installs exactly what the lockfile says, with build scripts blocked. | No different trust level inside the image. |
| Only the standalone output in the final image | No source, dev dependencies or pnpm at runtime. | Less code to attack. |
| Runs as the non-root `node` user, code owned by root | The app has no root rights and can't change its own code; only the Next.js cache is writable. | A compromised app can do less and can't persist changes to itself. |

## Database
| Measure | What it does | Why |
|---|---|---|
| API keys stored only as a SHA-256 hash | The key is shown once when it's created; the database never holds it in clear. | A leaked database or backup can't be used to send events as a company. Keys are long and random, so a fast hash is enough. |
| Local PostgreSQL bound to `127.0.0.1` | Only the local machine reaches the database. | Local credentials are simple; nobody on the network can use them. |
| Image pinned by digest, updated by Dependabot with the 3-day cooldown | The database image is exactly the one reviewed. | Same supply chain rules as the web image. |
| Deleting a survey cascades to its response, answers and finding links | One delete removes everything the person shared. | "Your data is yours": deleting can't leave answers behind. |

## Not covered here
- **Content Security Policy (CSP):** the strongest defense against XSS, but it must fit the real app code (scripts, styles, Next.js nonces).
- **HSTS (`Strict-Transport-Security`):** only applies over HTTPS and depends on where TLS ends in deployment; hard to undo once browsers cache it.
