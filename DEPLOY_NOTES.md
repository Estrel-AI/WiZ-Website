# Deploying the redesigned website (28 Dec 2026)

Base: the source zip wiiz-website-20261228.zip. Built and tested here with `npm ci && npm run build`.
Not tested here: Docker image build, nginx, real payments/checkout, sign-in, chat, form e-mails.

## Before deploying
1. Back up the production database and the assets/uploads folders and volumes.
2. Keep the production `.env`. It is not in this package. Values such as the hub login URLs and the Google Analytics ID are read at build time.
3. `certbot/` and `.git/` are not in this package: keep the server's own.
4. Do not replace a newer production `assets/` folder with the copy in this package (it is the copy from the source zip).

## What is unchanged
- Existing API endpoint addresses and their request/response formats, and `backend/`.
- Pricing page journey and payment calls.

## What is added
- Admin APIs: /api/admin/site-settings, /api/admin/solutions, /api/admin/data, /api/admin/developer, /api/admin/site-media, /api/admin/enquiries
- New public API: POST /api/enquiries (keeps a copy of Contact and Partner submissions; forms still send to the utility service as before)
- Tables: site_settings, solution_industries, solution_use_cases, connectors, site_enquiries. The app creates them on first run
  (also in database/migrations/20261228_create_site_settings_and_solutions.sql).
- Pages: /platform and /solutions. /ai-agents redirects to /solutions; individual agent pages still work.
- Env DEVELOPER_ACCESS_KEY (24+ characters): REQUIRED to view Admin > Enquiries (personal data), and switches on the developer screen.

## Enquiries
- E-mail delivery is done by the utility service, not this site. Confirm with its owner which inbox receives Contact and Partner mail, and send one test of each.
- /api/enquiries cannot re-check reCAPTCHA, so it limits each address to 5 per 10 minutes. If nginx does not set X-Real-IP or X-Forwarded-For, all visitors share that limit: check this.
- Entries are kept until deleted in the database. Decide a retention period and confirm the privacy policy covers it.

## One-time content change
The first visit to /about after deployment writes the new Vision and four Mission statements into section_headers and our_missions.
Old missions are switched off (is_active = 0), not deleted. The old Vision text is overwritten: the database backup holds it.
The Leaderboard of agents is no longer shown on /platform; its data is kept and individual agent pages still open by their address.

## After deploying
Check /, /platform, /solutions, /pricing (real prices load), sign-up, Login menu, contact and partner forms, policy pop-ups.

## Latest update (28 Dec)
- No database migration, API route or endpoint changes in this update.
- Partner page section headers now read from the existing public /api/section-headers/{key}, so Admin edits reach visitors.
- Solutions: industries in a left menu, three stages (names editable in Admin > Page Text); more labels editable.
- Platform architecture section and Home spacing redesigned.

## Design update (28 Dec, evening)
- No database migration, API route or endpoint changes.
- Home: Healthcare and Real Estate highlight tiles (editable in Admin).
- About: shorter "Who We Are" text; the default mission picture is hidden (an uploaded one still shows).
- One header style on inner pages, restyled forms, readable form success/error messages.

## Badges and typography (28 Dec)
- SOC badge labelled "SOC 2 Type II"; "In progress: ISO 42001 and DPDP" line (both editable in Admin > Page Text).
- CMS font and size settings now apply more widely, including the Solutions page. No API or database changes.
- Home "operating system" section is now 3D floors that light up on scroll (engine.tsx, globals.css). Same CMS fields; no API or database changes.
- Home floors now read Platform Content > Architecture (same data as the Platform page). Platform banner layers reworded. No API or database changes.
- Platform banner redrawn as glass floors (platform-layers.tsx, globals.css). No API or database changes.
- AI Gateway floor added to the default architecture; dark glass banner and bands; Solutions opens on Home. No API or database changes.

## 28 Dec (late)
- Home case study cards: light glass, shadow, whole card clickable.
- Dark feature bands returned to light glass.
- Login menu now opens on click/tap as well as hover (links unchanged).
No API or database changes.

## 29 Dec
- House wording: "WiiZ" everywhere; "Agentification/Agentified" replaces "automation", also applied to public content read from the database (src/lib/house-style.ts). Legal policies and customer quotes are not reworded.
- Audience wording: Businesses, Enterprises, Regulated Entities and Governments.
- One heading size scale; key words in headings use the logo colours (*stars* in a CMS heading pick the words).
- Forced capitals removed. CMS defaults: H1 48, H3 18 (a saved Design and Brand setting overrides).
No API endpoint or database schema changes.

## 29 Dec (features)
DO BEFORE GOING LIVE
1. Set ADMIN_SESSION_SECRET in .env (32+ random characters, e.g. openssl rand -hex 32). Without it CMS sign-in is refused. Passwords are unchanged (checked by the utility service).
2. Set DEVELOPER_ACCESS_KEY (24+ characters) so Admin > Enquiries (leads) can be opened.
3. Set NEXT_PUBLIC_GA_MEASUREMENT_ID and rebuild.
- Signed admin session cookie (anyone already signed in signs in again).
- ROI calculator on Home and Solutions; estimates saved to Enquiries. Status and note added (two columns added to site_enquiries on first use; new PATCH on /api/admin/enquiries).
- By role view in Solutions. Home type scale. Google Analytics events with Consent Mode.
Existing API endpoints unchanged.

## 29 Dec - pilot grouping, hidden use cases, phone screens
- The three deployment statuses now show publicly as one group, "Pilot use cases" (CMS still keeps the detail).
- GOV-002, HLS-001 and HLS-005 are unpublished (confidential / health client). They stay in the CMS as hidden.
- Working screens have a phone layout; laptop layout unchanged apart from a smaller title.
- Google Analytics: set NEXT_PUBLIC_GA_MEASUREMENT_ID in the production .env before `npm run build` (the current production .env already has it).

## 29 Dec (2) - headline, sign-up, click stream
- Home: product name and a one-line headline; definitions now list Build, Orchestrate, Connect, Monitor, Govern and Deploy at scale.
- Sign-up opens on Business (display default only; same forms, same API calls). Fixed unreadable error messages, Google icon colour, social button styling and the Monthly toggle.
- NEW (no existing endpoint changed): POST /api/events and GET /api/admin/analytics, CMS page /admin/analytics "Click Stream".
  New table site_events is created on first use (database user needs CREATE TABLE). Kept 180 days. Records only after analytics cookies are accepted; no names, emails or IP addresses.
  Please have the cookie/privacy policy mention this first-party measurement.
- To check with the dev team (unchanged from production): the business sign-up shows reCAPTCHA but does not send its token to the server.
- Google Analytics: confirm G-H3VD5FK5QL is the web stream of the property you report from (property IDs 515679891 / 377117815 cannot be used in the site itself).

## 29 Dec: terms records, email addresses, email templates
- Run database/migrations/20261229_move_contact_emails_to_wiiz.sql once on the CMS database (policy addresses move to wiiz.it).
- If Admin > Page Text or the policies were edited in Production, check them for estrel.ai addresses too.
- New, additive only: POST /api/acceptances (write only, same origin) and GET /api/admin/acceptances (admin). Tables policy_acceptances and policy_versions are created on first use; the database user needs CREATE TABLE.
- Sign-up entries record a ticked Terms and Privacy box. "Checkout started" entries record the wording in force; payment is not confirmed to the website, and the purchase step has no checkbox.
- Entries come from the visitor's browser. For proof that does not depend on it, have the sign-up and billing services store the terms version as well.
- Email is sent by the backend services, not the website. Templates and switching steps: email-templates/README.md.
- Test sign-up and one purchase on staging: they were tested here only against stand-in services.

## 29 Dec: purchase checks
- Confirm the Business annual plan code with billing. The Business card (Admin > Pricing) binds monthly to WIIZ_MONTHLY_BUSINESS_ENTRY_PLAN_V2 but annual to WIIZ_ANNUAL_BUSINESS_STANDARD_PLAN_V2. This is how the Production data is; it was not changed.
- The website sends the same checkout request for a first purchase and an upgrade. On staging, check that free to monthly, free to annual and monthly to annual leave exactly one active subscription with the right charge.
- Platform architecture: Business OS and Intent Studio is now the top output layer. If Platform Content > Architecture was saved in Production, those saved values override the new ones.

- Run database/migrations/20261229_fix_deployment_spelling.sql (one spelling fix on the Platform page).

## Use case content update (29 Dec)
- All 222 use cases now have their own agents, potential integrations, measures and demo records. No API endpoint or table changes (the extra detail is stored inside agent_flow).
- "Any industry" is renamed to "Other Use Cases". Five titles changed to use Agentification and five had internal notes removed.
- New server: nothing to do. database/devops and the first-run seed already contain the new content.
- Server that has ALREADY run the new website: the app does not reseed. Back up solution_industries and solution_use_cases, then run database/updates/refresh_use_cases.sql (it replaces CMS edits to those two tables).

## 29 Dec - security fixes, database sync (DEPLOY URGENTLY)
- Closed: file reading outside the assets folder (/api/assets), upload without sign-in (/api/media/upload), arbitrary file types on upload, database details on the health check.
- Added: sign-in check inside every admin API, admin login rate limit, safer return address after CMS sign-in, HSTS, no version banners.
- Libraries updated (Next 16.5.3, mysql2 3.27). mysql2 now needs allowPublicKeyRetrieval for MySQL 8 without TLS; set in src/lib/mysql.ts.
- Compose reads DB_PASSWORD and DB_ROOT_PASSWORD from .env; the old values remain as fallbacks so existing volumes still work. Change them.
- New migration 20261229_create_tracking_tables.sql. database/mysql-schema.sql is now the complete schema.

## Still open (owner decision or another team)
- The users table (written by the backend service) holds many passwords as plain text, and the website sign-in cookie carries the stored password field. Hash passwords in the backend, force resets, and remove the field from the token.
- /api-docs and /api/openapi are public (as today). Restrict in nginx if not needed.
- src/features/auth/website-auth.ts has HUB_LOGIN_URL fixed to https://sandbox.wiiz.it/aistudio/login (as today in production); used by the pricing page. Not changed.
- One home feature image is a Google Drive share link and does not display: replace it in Admin > Features.
- Customer testimonials keep the word "automation" (their words).
- One low-severity advisory remains in the text editor library (quill).
