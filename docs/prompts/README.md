# Prompts

Read-only Markdown export of every prompt atlas sends to Claude.

These files are documentation; the runtime source of truth is
[`lib/prompts.ts`](../../lib/prompts.ts). To regenerate this folder after
editing a prompt, run:

```sh
npm run export-prompts
```

## Index

- [`PROMPT_BRAND_DOCS_SYSTEM`](./brand-docs.md) — Extracts brand identity from PDFs and brand-pack images (guidelines, decks, transcripts, identity manuals).
- [`PROMPT_WEBSITE_SYSTEM`](./website.md) — Extracts brand intelligence from a company's home page after a cheerio-based scrape.
- [`PROMPT_INSTAGRAM_SYSTEM`](./instagram.md) — Reads a single Instagram screenshot (feed post, reel, story, or carousel) and emits a structured analysis.
- [`PROMPT_META_ADS_SYSTEM`](./meta-ads.md) — Reads Meta Ad Library screenshots (or scraped Ad Library HTML) and emits a per-ad analysis array.
- [`PROMPT_CODEX_SYSTEM`](./codex.md) — Synthesises every raw source into one strategist-grade Codex document (both a machine-readable JSON block and the long-form Markdown the reader sees).
- [`PROMPT_CONCEPTS_SYSTEM`](./concepts.md) — Generates monthly ad concepts grounded in the Codex.
- [`PROMPT_DECK_SYSTEM`](./deck.md) — Expands a single picked concept into a full ad copy deck. Branches variant generation on the Codex's evidenced / inferred / recommended tiers and ends with concept- and Codex-fidelity audits.
- [`PROMPT_STRATEGIC_PLAN_SYSTEM`](./strategic-plan.md) — Produces a long-form Strategic Marketing Plan grounded in the Codex for a specified timeframe (quarter / 6 months / year).
- [`PROMPT_LAUNCH_CAMPAIGN_SYSTEM`](./launch-campaign.md) — Produces a Launch Campaign in the three-phase Pre-Launch / Launch / Post-Launch model for one specific product or initiative.
