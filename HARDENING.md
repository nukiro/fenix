# fenix — Hardening

How the web app (`apps/web`), its database and the review report (`tools/review`) are protected and why. Any security change must respect it. Tools and versions live in `STACK.md`.

fenix promises that nobody will know who answered (`MANIFESTO.md`). Each measure here protects that promise, and each one is cheap. They don't replace writing safe code: they limit the damage when something fails (a bug, an injected script, a compromised dependency).

## Outbound calls
The app makes no call home. Updates come only through Dependabot.

| Measure | What it does | Why |
|---|---|---|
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

## Review report
`tools/review`. A dev-only tool, run by the reviewer on their machine.

| Measure | What it does | Why |
|---|---|---|
| Viewer listens only on `127.0.0.1`, on a random port | Only the local machine reaches it. | The report holds the PR's code and notes; nobody on the network should read it. |
| Requests whose `Host` or `Origin` isn't the viewer's own are rejected | Another site open in the browser can't read the report or post a check. | Stops DNS rebinding and cross-site requests that could set `human-review` in the reviewer's name. |
| All report text is HTML-escaped | Code, notes and test names show as text, never as markup. | A PR can't inject scripts into the reviewer's browser. |
| `Content-Security-Policy` with `default-src 'none'` and `script-src 'self'`; forms only to itself; no framing | Only the viewer's own script files run (its small script and Mermaid's bundle, served from the dev dependency); no inline script, nothing from outside. | Markup a PR managed to inject still runs nothing, even if escaping ever fails. |
| Mermaid at `securityLevel: 'strict'` | The flow is sanitized and can't add click handlers or scripts. | The flow text comes from the worker's notes, not from us. |
| `Referrer-Policy: same-origin`, `X-Content-Type-Options: nosniff` | Links out (to the PR) don't leak the local URL; responses are never sniffed as another type. | Not `no-referrer` as in the web app: with it, browsers send `Origin: null` on form posts and the `Origin` check would reject every check. |
| `.review/` is git-ignored | The bundle (notes, report, checks) is never committed. | It's a review aid, not source; it stays out of history. |
| GitHub writes (`human-review` status, comment, line comments) use the reviewer's own `gh` | They are attributed to the person reviewing. | Checking files and commenting are human acts; the bot never claims them. |
| Line comments go to the reviewer's pending review | Nobody sees them until the reviewer submits the review on GitHub. | Approving or requesting changes stays an explicit act on GitHub. |
| GitHub comments shown in the viewer are plain text, escaped | Other people's comments never render as markup. | A comment can't inject scripts into the reviewer's browser. |

## Not covered here
- **Content Security Policy (CSP) for the web app:** the strongest defense against XSS, but it must fit the real app code (scripts, styles, Next.js nonces).
- **HSTS (`Strict-Transport-Security`):** only applies over HTTPS and depends on where TLS ends in deployment; hard to undo once browsers cache it.
