<p align="center">
  <img src="brand/assets/logo/logo-horizontal-v2.0-r1.svg" alt="FateZen AI" width="320">
</p>

<p align="center"><strong>Read Your Life Through Chinese Metaphysics.</strong></p>

<p align="center">
  An open-source reference implementation for structured, non-predictive Chinese astrology readings.
</p>

<p align="center">
  <a href="LICENSE"><img alt="Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-B7F500?labelColor=111111"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-111111">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-B7F500?labelColor=111111">
</p>

## What this project does

FateZen AI turns structured BaZi, Five Elements, Ten Gods, and Zi Wei Dou Shu chart results into clear personal readings for English-speaking adults. Deterministic chart logic establishes the structure; the optional AI layer may explain approved results, but cannot invent chart facts, predictions, probabilities, or life advice.

This repository is useful to teams exploring:

- separation between deterministic domain logic and LLM expression;
- uncertainty-aware handling of exact, approximate, or unknown birth time;
- timezone, solar-time, calendar-boundary, and chart-calculation testing;
- privacy-aware birth-profile storage and authenticated API design;
- automated content, design-system, accessibility, and release gates.

## Product boundaries

FateZen AI offers a reflective interpretation, not a scientific, medical, legal, financial, or psychological service. It does not predict specific future events or make decisions for users. Traditional chart systems are the method source; AI is an optional explanation layer.

## Architecture

```text
Birth profile
    -> validation and timezone handling
    -> deterministic BaZi / Zi Wei chart generation
    -> structured interpretation model
    -> optional constrained AI expression
    -> authenticated reading and share-card UI
```

Core areas:

- `app/` — Next.js pages and API routes
- `components/` — product and design-system components
- `lib/fortune/` — chart calculation and interpretation logic
- `lib/auth/`, `lib/supabase/` — authentication and persistence
- `lib/expression/` — optional constrained OpenAI expression layer
- `tests/` — unit, integration, accessibility, and Playwright tests
- `design-system/` — tokens, component contracts, and release governance

## Local development

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/deyi-max/fatezenai-open-source.git
cd fatezenai-open-source
npm install
cp .env.example .env.local
npm run dev
```

Open `http://127.0.0.1:3000`.

The optional AI expression layer is disabled by default. See `.env.example` for Supabase, OpenAI, Resend, and site configuration.

## Verification

```bash
npm run typecheck
npm run lint
npm run test:fortune
npm run test:e2e
```

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Report vulnerabilities privately using [SECURITY.md](SECURITY.md); do not publish secrets, personal birth data, or exploit details in an issue.

## License and brand

Source code is licensed under [Apache License 2.0](LICENSE). The FateZen AI name, logo, and visual identity are project identifiers and are not granted for use as another product's brand. See [TRADEMARKS.md](TRADEMARKS.md).
