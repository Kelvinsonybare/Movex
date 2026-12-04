# Verification results

## Passed

- 16 isolated backend integration tests: registration, password hashing, login/logout/session rotation, CSRF/origin checks, email verification and single-use links, booking validation, private account isolation, public tracking privacy, cancellation, password reset/expiry/session revocation, password change, address/profile/support/notifications, rate limiting, route protection and operator status progression.
- Chromium browser smoke test: registration, email verification via local outbox, booking review and submission.
- 13 public routes and 8 dashboard routes loaded.
- 20 discovered internal links returned successful responses.
- Horizontal overflow checks passed at 1,440 px and 390 px for the selected public pages and all dashboard routes.
- No JavaScript page errors were observed in the browser smoke test.
- JavaScript syntax check and Python compilation passed.
- Logo PDF rendered for inspection; one page, vector paths, no raster images. SVG lettering is outlined.

## Not verified / not connected

- No public deployment, real SMTP provider delivery, live courier service, GPS, payment processing, pricing engine or coverage configuration.
- Production WSGI hosting, reverse proxy and backups are configuration options, not tested deployments.
- No independent security audit, penetration test, load test, complete accessibility audit or Safari/Firefox test.
- No multi-factor authentication, team roles, web admin interface, email change or account deletion.
- Screenshots contain synthetic browser-test records, not real customers or deliveries.

Tests and local browser servers were stopped after verification. No user account or database is shipped in the source archive.
