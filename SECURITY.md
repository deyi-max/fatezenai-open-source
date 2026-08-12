# Security Policy

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting for this repository. Do not open a public issue containing exploit details, credentials, personal birth data, or production configuration.

Include the affected path, impact, reproduction steps, and any proposed mitigation. The maintainer will acknowledge a valid report as soon as practical and coordinate disclosure after a fix is available.

## Sensitive areas

Security review should pay particular attention to authentication, Supabase row-level access, service-role usage, birth-profile privacy, API rate limits, external requests, database migrations, CI secrets, deployment scripts, dependency updates, and prompt-injection boundaries in the optional AI expression layer.

Never commit `.env` files or real user records. Rotate any credential immediately if exposure is suspected.

