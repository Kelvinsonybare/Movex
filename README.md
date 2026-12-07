# Movex

**Book it. Track it. Done.** Parcel delivery across Lagos, made simple. A design concept with a working demo.

- **Live demo website:** the `web/` folder (static: home, tracking, demo dashboard). Deployed on Vercel via `vercel.json`.
- **Brand identity:** `brand/` holds the Lagos Yellow logo pack (`brand/logo`, SVG + PNG), the guidelines PDF and the scripts that build them.
- **Full-stack app:** the Python server below (accounts, database, booking workspace), restyled in the same brand.

Brand colours: Danfo Yellow `#FFC700`, Asphalt `#111111`, Chalk `#FAFAF7`, Go Green `#16A34A` (delivered only). Type: Archivo Black for display, Inter for text.

---

## Full-stack app: website, accounts and delivery workspace

A functional full-stack starter expanded from the supplied movex-preview.html. Restyled in the Lagos Yellow brand (logo, colours and type); the original marketing sections and parcel hero are retained, with linked public pages and a database-backed customer dashboard.

**Not a deployed delivery service.** Accounts, booking requests, tracking records and support enquiries work when this server runs. Real courier dispatch, GPS, payments, rates and service coverage are not connected. This build has not received an independent production security audit.

## Start locally

Requires Python 3.11 or newer. No third-party Python packages are needed for local operation.

1. Extract the ZIP.
2. Open a terminal in the extracted project folder.
3. Run `python app.py` (or `python3 app.py`).
4. Open [Movex locally](http://localhost:8000).
5. Select **Get started**, create an account and set a password.
6. Open the newest `instance/dev-outbox/*-verify.eml` file in a text editor or mail reader. Copy the verification link into the browser and select **Verify my email**.
7. Return to the dashboard and create a delivery request.

On Windows, `start.bat` starts the local server. On macOS/Linux, run `sh start.sh`.

**Do not double-click static/index.html expecting working accounts.** The Python server handles authentication, routes and data. This is not a static-only Netlify drop-in. No default account or default password is supplied.

## Public pages

- Home `/`
- Services `/services`
- How it works `/how-it-works`
- For business `/business`
- About `/about`
- Contact `/contact`
- FAQs `/faq`
- Track delivery `/track`
- Sign in `/login`
- Create account `/register`
- Forgot password `/forgot-password`
- Reset password `/reset-password?token=...`
- Verify email `/verify-email?token=...`

All navigation links use real URL routes. Direct navigation and refresh are supported by the server. Content is rendered by the frontend JavaScript; JavaScript must be enabled. This is not server-rendered SEO content.

## Customer dashboard

- Overview: account-specific totals, activity, quick actions and shipment list.
- Shipments: search by reference/recipient, filter by status, details, timeline, tracking links, CSV export and cancellation of Pending requests.
- New delivery: saved destination selector, pickup and recipient details, package weight/date, review dialog and submission.
- Address book: create, reuse and remove addresses.
- Notifications: persisted account activity and mark-as-read.
- Support: save enquiries and view the account's enquiry history.
- Profile: edit name, company and phone. Email changes are not implemented.
- Security: change password, list active sessions and revoke other sessions.

Every account starts with an empty shipment list. No synthetic operational metrics or fake delivery records are seeded. Test scripts use isolated synthetic data in temporary folders only.

## Accounts and email

- Password creation and confirmation in the interface; backend enforces 15 to 128 characters.
- Salted PBKDF2-HMAC-SHA256 password hashes with 600,000 iterations.
- Opaque server-side sessions; browser cookie is HttpOnly and SameSite=Lax. Secure is enabled in production mode.
- Session rotation on sign-in, registration and password change.
- Thirty-minute idle timeout; eight-hour absolute session lifetime.
- CSRF tokens and origin checks on state-changing API calls.
- Per-account ownership checks on private records; parameterised SQL.
- Verification links: single-use, expire after 24 hours.
- Reset links: single-use, expire after 30 minutes; resetting invalidates existing account sessions.
- Rate limits on registration, sign-in, reset, tracking, contact and booking requests.
- Escaped user content, restrictive content security policy and no browser password storage.

These are implemented controls, not a certification or guarantee. The small built-in password blocklist is not a breached-password service. MFA, passkeys, social login, account deletion, email changes and team roles are not included.

### Local outbox versus real email

Without SMTP_HOST in development, messages are saved to `instance/dev-outbox`. They are NOT delivered to an inbox. The folder contains secret links; keep it private and delete old development messages.

For real email, set these environment variables in the server environment:

```text
SMTP_HOST=your-mail-provider-host
SMTP_PORT=587
SMTP_USER=your-mail-provider-user
SMTP_PASSWORD=your-mail-provider-password
SMTP_FROM=Movex <your-verified-sender-address>
MOVEX_BASE_URL=https://your-actual-domain
```

The SMTP implementation uses STARTTLS. Use a provider/port that supports STARTTLS, not implicit-TLS port 465. Credentials are not included. `.env.example` is a reference only: this application does not automatically load .env files. Configure variables in your shell or hosting control panel. Real SMTP delivery has not been tested with a provider in this environment.

## Operator workflow

The customer dashboard cannot invent or edit courier status events. A trusted operator can record actual events with the local server CLI:

```bash
python manage.py shipments
python manage.py status MX-YOURREFERENCE Accepted --note "Booking accepted by the operator."
python manage.py status MX-YOURREFERENCE "Picked up" --note "Pickup recorded by the operator."
python manage.py status MX-YOURREFERENCE "In transit" --note "Shipment recorded in transit."
python manage.py status MX-YOURREFERENCE Delivered --note "Delivery recorded by the operator."
python manage.py tickets
python manage.py resolve-ticket T-YOURREFERENCE
```

Only valid sequential transitions are allowed. Pending/Accepted requests may be cancelled; Delivered and Cancelled are terminal. Public tracking displays event notes, so never include private addresses, phone numbers or other personal data in those notes.

This CLI is controlled by server operating-system access. There is no web admin dashboard or separate operator authentication. Restrict server access. It does not trigger courier dispatch or send status emails. Support enquiries are stored; operator follow-up is manual.

## Production deployment boundary

Local `python app.py` uses a development WSGI server bound to localhost. Do not expose it directly as a production service.

A production WSGI entrypoint is provided as `app:application`. `requirements.txt` includes Waitress for a production-server option. Example after installing requirements:

```bash
waitress-serve --host=127.0.0.1 --port=8000 app:application
```

This command is a provided deployment option, not a deployment performed here. Configure a trusted HTTPS reverse proxy in front of the application. Set MOVEX_ENV=production, MOVEX_BASE_URL to the exact HTTPS origin, SMTP settings and MOVEX_DATA to a private persistent directory. Production startup rejects missing HTTPS origin or SMTP host.

- The proxy must supply a trustworthy REMOTE_ADDR for IP rate limits. Do not blindly trust arbitrary client forwarded headers.
- Persist and back up the SQLite database. Use a single server with local persistent storage for this starter; multi-instance/shared database deployment needs redesign.
- Do not expose `instance`, database files, dev-outbox, tests, source files or server logs through a static file server.
- Restrict filesystem permissions and configure encryption/backup handling appropriate to your deployment.
- Redact reset/verification tokens and tracking keys from access logs; configure proxy request-size limits and abuse protection.
- Establish data retention, privacy information, service terms, prohibited-item rules and support processes before launch. No final legal policies are supplied.
- Connect real courier operations, rates, payments and coverage only after validating those integrations.
- Complete independent security, accessibility, load and cross-browser testing before using real customer data.

No hosting account was accessed, no public deployment was made and no external email or courier integration was activated.

## Logo assets

- `static/movex-logo.pdf`: one-page vector logo, outlined shapes and lettering, no raster image.
- `static/movex-logo.svg`: matching scalable, outlined SVG.
- `static/movex-icon.svg`: cropped vector mark for the favicon.

The logo recreates the earlier HTML's green rounded-square m/arrow and wordmark concept. Lettering is outlined from Liberation Sans Bold for portability; it is not an exact extraction of the original CSS Manrope font. The website uses system Arial/sans-serif to avoid remote font dependencies. The vector mark is used consistently across the new pages.

## Files

```text
app.py                  WSGI server, database, authentication and API
manage.py               Trusted local operator CLI
static/index.html       Shared application shell
static/home.html        Retained homepage content
static/styles.css       Original visual base plus expanded responsive layouts
static/app.js           Page rendering and connected UI workflows
static/movex-logo.*      Vector logo files
static/movex-icon.svg    Favicon
original-reference.html Supplied earlier standalone demo, retained as reference only
requirements.txt        Optional production WSGI server dependency
.env.example            Environment-variable reference (not automatically loaded)
test_app.py             Isolated backend integration tests
test_browser.py        Optional Playwright browser smoke tests
TEST-RESULTS.md          Checks performed and remaining limitations
```

## Tests

Run `python test_app.py` for the backend integration suite. It uses a temporary database and development outbox.

For optional browser tests, install Playwright and its Chromium browser, then run `python test_browser.py`. An existing browser can be selected with CHROMIUM_EXECUTABLE. The script starts a temporary local server, uses synthetic records and stops the server when finished. Do not run it against a production service.

## Security references used during implementation

- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

The references inform implementation choices; this project is not OWASP-certified or independently audited.
