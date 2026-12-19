# I.R.K Computers

Corporate umbrella brand for digital products and IT solutions.

## Initial structure

- `/` — corporate landing page.
- `/profile-makeover/` — Profile Makeover product landing page.
- `/workers/api/` — reserved for the future Cloudflare Worker API.
- `/migrations/` — reserved for Cloudflare D1 SQL migrations.

## Deployment

The initial website is plain static HTML, CSS, and JavaScript. No build step or package installation is required.

For Cloudflare Pages connected to this repository:

- Production branch: `main`
- Framework preset: `None`
- Build command: leave empty
- Build output directory: `.`
- Root directory: leave empty

Do not deploy the Worker from the Pages project. The API will be configured and deployed separately after the static site is live.

## Current implementation status

The landing pages are an initial frontend scaffold. Checkout, payment processing, customer intake form integration, PDF generation, and the production API are not connected yet.
