# atlas

A local-first brand intelligence tool built for marketers and strategists. atlas ingests a brand's source materials (website, Instagram, ads, brand docs) and synthesizes a strategist-grade Codex that grounds downstream concept generation, ad copy, and marketing planning.

Open source. Not affiliated with ChatGPT Atlas, Search Atlas, or any other tool sharing the name.

## What it does

You add a brand and feed atlas its materials — website URL, PDFs and brand-pack images, Instagram screenshots, Meta Ad Library screenshots. Each source goes through a per-channel ingest prompt that pulls out concrete artifacts (headlines verbatim, footer disclaimers, on-creative text, voice samples) with provenance attached to every claim. Those structured ingests feed a Codex synthesis pass that produces a single tiered strategy document — positioning, audience, voice, messaging pillars, hooks that work, hard rules, strategic risks — with every claim tagged `evidenced`, `inferred`, or `recommended` so downstream layers know what's grounded and what's a bet. From the Codex, you generate concepts as creative briefs, expand any concept into a full ad-copy deck, or commission a strategic marketing plan or launch campaign. Every step writes to local files under `data/brands/<slug>/` — nothing leaves your machine except API calls to Anthropic.

## What you need

- Node.js 18 or higher
- An Anthropic API key (get one at <https://console.anthropic.com/>)
- ~$1–5 in Anthropic API credits per brand you onboard (Codex synthesis is the largest line item; downstream generation is cheaper)
- Windows, macOS, or Linux

## Installation

1. Clone the repository

   ```bash
   git clone https://github.com/donmicheletto/atlas.git
   cd atlas
   ```

2. Install dependencies

   ```bash
   npm install
   ```

3. Configure your API key

   **On macOS / Linux:**
```bash
   cp .env.example .env.local
```

   **On Windows (Command Prompt):**
```cmd
   copy .env.example .env.local
```

   **On Windows (PowerShell):**
```powershell
   Copy-Item .env.example .env.local
```

   Then open `.env.local` in your editor and paste your Anthropic API key on the `ANTHROPIC_API_KEY=` line.

4. (Optional) Seed the demo brand so you have something to look at before onboarding your own

   ```bash
   npm run seed-demo
   ```

   This drops a fictional brand (Lantern Wick Press — a solo journaling RPG publisher) into `data/brands/demo/` with a full Codex, a concept batch, a deck, and a strategic plan already built.

5. Start the development server

   ```bash
   npm run dev
   ```

6. Open atlas in your browser at <http://localhost:3000>

## Using atlas

The core flow:

1. Click **Onboard new brand** from the sidebar.
2. Name the brand.
3. Add sources — paste a website URL, upload brand PDFs, upload Instagram screenshots, upload Meta Ad Library screenshots. More is better; atlas reads everything.
4. **Build the Codex.** This takes 60–180 seconds depending on how many sources you added.
5. From the brand page, generate **concepts** from the Codex (a batch of 4–10 creative briefs).
6. Expand any concept into a full **ad-copy deck** (headlines, primary text, CTAs, organic adaptation, story/reel adaptation).
7. From the **Marketing** tab, generate **strategic plans** (quarter / 6 months / year) or **launch campaigns** (three-phase Pre-Launch / Launch / Post-Launch).

Every artifact saves to `data/brands/<slug>/`:

- `meta.json` — the brand record
- `raw/*.json` — per-source ingest output with provenance on every leaf
- `codex.json` + `codex.md` — the synthesized Codex
- `outputs/*.md` — concept batches, decks, plans, campaigns

## How it works

Local-only Next.js 16 app with no database — everything is files on disk.

**Pipeline:**

1. **Ingest** — Per-source prompts in `lib/prompts.ts` (`PROMPT_WEBSITE_SYSTEM`, `PROMPT_INSTAGRAM_SYSTEM`, `PROMPT_META_ADS_SYSTEM`, `PROMPT_BRAND_DOCS_SYSTEM`) produce structured JSON where every leaf claim wraps as `{ value, provenance: { method, source, raw } }`. Method values are `quoted` / `shown` / `interpreted` / `inferred` depending on source type.
2. **Synthesize** — `PROMPT_CODEX_SYSTEM` consumes the raw ingest JSON as system context and produces a two-part output: a machine-readable JSON Codex with tier-tagged leaves, plus a long-form Markdown version humans read. Tiers: `evidenced` (extracted from sources), `inferred` (reasoned from evidence), `recommended` (strategic judgment, used sparingly).
3. **Generate** — `PROMPT_CONCEPTS_SYSTEM`, `PROMPT_DECK_SYSTEM`, `PROMPT_STRATEGIC_PLAN_SYSTEM`, and `PROMPT_LAUNCH_CAMPAIGN_SYSTEM` consume the Codex as system context. Each one carries the Codex's tier information forward — concepts flag whether they're built on evidenced anchors or test-grade speculation; plans grade every strategic move as Commit/Test/Hypothesis based on the underlying Codex evidence.

**All prompts are documented in `docs/prompts/`** — exported from `lib/prompts.ts` via `npm run export-prompts`. The `.md` files are read-only documentation; the runtime source of truth is `lib/prompts.ts`.

**Streaming:** generation routes use Server-Sent Events. Each route emits `start` / `delta` / `done` / `error` events; clients consume via `consumeSse()` in `lib/sse.ts` with stall detection and silent-completion fallback.

## Costs

Rough per-brand costs at the time of writing (using Claude Opus 4.7 for Codex synthesis, Sonnet 4.6 for everything else):

- Codex synthesis: ~$1–1.50 per full build
- Concept generation: ~$0.05–0.10 per batch
- Ad copy expansion: ~$0.10–0.20 per deck
- Marketing plan / launch campaign: ~$0.30–0.50 per document

Real costs vary by source volume and model selection. Override models via the environment variables in `.env.local` — see `.env.example` for the available knobs.

## What this isn't

- **Not a SaaS** — install and run locally; your sources and Codex stay on your machine.
- **Not affiliated with** ChatGPT Atlas, Search Atlas, Atlas AI, or any other tool using the name.

## License

MIT — see [LICENSE](./LICENSE).

## Acknowledgments

Built with Claude Sonnet 4.6 and Opus 4.7 via the Anthropic API. The prompt system was iteratively refined against real brand audits.
