# REA Capability Check — Empirical Results

Every row below was **tested in this session**, not assumed. Where a capability
is unavailable I say so plainly and give the evidence.

Test date: 2026-11-27 · Host: Debian 12, x86_64, sandboxed

## Summary

| # | Capability | Available? | Evidence |
|---|---|---|---|
| 1 | Web search | **YES** | `web_search` returned live 2025-era results for Duolingo UI/mechanics |
| 2 | Fetch public web pages (text) | **YES (partial)** | `fetch_page` retrieved `duolingo.com` splash and the official Duolingo blog article in full, including image URLs. Returns parsed text + main image; **does not execute JavaScript** |
| 3 | Open/inspect Duolingo's live web interface | **NO** | The logged-in app (`/learn`) requires auth and a JS runtime. `fetch_page` only gets server-rendered marketing pages |
| 4 | Interact with web pages (click/type) | **NO** | No browser automation available (see #7) |
| 5 | Capture/inspect screenshots of live app | **NO** | No browser or rasterizer. I cannot produce a screenshot of Duolingo |
| 6 | View real Duolingo screenshots (as visual reference) | **YES** | `image_search` returned authentic app screenshots which I opened and inspected (path screen, unit header, lesson word-bank screen) |
| 7 | Browser automation (Playwright/Puppeteer/Selenium) | **NO** | No chromium/firefox binary; no `playwright`/`selenium` modules; `cdn.playwright.dev` unreachable; no browser cache dirs |
| 8 | Raw outbound HTTP from the shell | **NO (restricted)** | `curl https://www.duolingo.com` → status `000`. Only `github.com`, `codeload.github.com`, `api.github.com`, `registry.npmjs.org`, `pypi.org`, `files.pythonhosted.org` resolve |
| 9 | Inspect local application files | **YES** | Full filesystem access; REA installed and operational |
| 10 | Analyze Android APK | **NO** | No APK obtainable (Play/Google storage blocked), no `jadx`/`apktool`/`java`. **If you supply an APK into the workspace, REA + a jadx JAR could analyze it** — that path is technically open |
| 11 | REA local artifact/binary analysis | **YES** | `rea` 6.10.1, 263 MCP tools verified; JS/Electron + ELF inspection smoke-tested |
| 12 | Write/run code + dev server | **YES** | npm registry reachable; Node 24.22.3 + npm 11.21.3 working |

## What this means for the Duolingo analysis

**Available evidence base:**
- Official Duolingo product/engineering blog (server-rendered, fetchable).
- Authentic screenshots of the path home screen and the lesson player
  (via image search) — inspected directly, so layout facts are *observed*.
- Third-party UX write-ups enumerating exercise types and interaction mechanics.
- Duolingo's own marketing pages (splash, course catalog).

**Not available:**
- The live authenticated app, its DOM/CSS, its network payloads, its JS bundle.
- Runtime behaviour, animation timings, exact copy strings beyond screenshots.
- REA cannot help here: it analyzes **local** artifacts, and the Duolingo web
  bundle is not reachable from this sandbox.

**Consequence:** the blueprint distinguishes **OBSERVED** (from screenshots/blog),
**REPORTED** (third-party description) and **INFERRED** (reasonable design
guess). Nothing is presented as inspected when it was not.

## One security finding (unprompted, important)

The connected Supabase account has one healthy project, `Vercel`
(`vyfyklneeenghruamgkt`), which is a **crypto custody / exchange / compliance
platform**: 83 tables including `custody_withdrawals`, `custody_signing_audits`,
`kyc_applications`, `ledger_entries`, `travel_rule_transfers`,
`fiat_purchase_settlements`, `external_futures_orders`.

I did not create, alter or drop anything there. A language-learning app must not
share that database or its project, and I will not point app code at it.
