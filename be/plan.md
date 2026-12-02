# Daily — Backend Implementation Plan

**Status:** Active  
**Architecture reference:** Backend PRD already attached to the Cursor project  
**Backend directory:** `be/`  
**Frontend directory:** `fe/`  
**Development approach:** Backend first → automated testing → Swagger verification → frontend integration

---

## 1. Project objective

Build the Daily backend using the existing Cookiecutter Django project.

The backend must support:

- Secure user registration and authentication.
- User profiles and preferences.
- Bank account metadata and consent lifecycle.
- Manual and imported transactions.
- Categories and spending groups.
- Monthly budgets.
- Daily allowance calculations.
- Monthly carryover.
- Temporary allowance boosts.
- Budget reallocations.
- Mixed-source trip funding.
- Trip reservations and settlement.
- Bank synchronisation through Setu Account Aggregator.
- Notifications and daily summaries.
- Analytics.
- Future subscription and entitlement support.

The existing React frontend must be preserved. Do not rebuild its UI.

The attached backend PRD is the primary source for product rules, database design, architecture, security and functional requirements. If implementation details are unclear, inspect the existing repository and document the decision before changing the architecture.

## 2. Non-negotiable development rules

1. Inspect the existing Cookiecutter Django project before changing it.
2. Reuse existing settings, authentication, dependencies and conventions wherever appropriate.
3. Do not create a second Django project.
4. Do not replace working Cookiecutter Django functionality unnecessarily.
5. Build and verify backend APIs before connecting the frontend.
6. Every API must have automated tests.
7. Every financial calculation must have unit and edge-case tests.
8. Every financial mutation must be transactional and idempotent where applicable.
9. Every user-owned object must be protected by ownership and permission checks.
10. Never trust frontend-supplied user IDs or financial balances.
11. Use `Decimal` for money, never floating-point arithmetic.
12. Store timestamps with timezone awareness.
13. Keep financial records in PostgreSQL, not browser storage or Redis.
14. Never expose provider credentials or Django secrets to the frontend.
15. Do not commit secrets, real bank data or production credentials.
16. Do not silently change historical financial calculations.
17. Do not proceed to frontend integration until the backend API tests pass.
18. Update this file as implementation progresses.

## 3. Technology stack

| Technology | Responsibility |
|---|---|
| Python | Backend language |
| Django | Application framework |
| Django REST Framework | REST APIs |
| PostgreSQL | Primary database |
| Django ORM | Models and queries |
| Cookiecutter Django | Existing project foundation |
| drf-spectacular | OpenAPI schema, Swagger UI |
| pytest | Automated tests |
| pytest-django | Django test integration |
| Factory Boy | Test data factories |
| Hypothesis | Property-based financial calculation tests |
| Celery | Background processing |
| Redis | Celery broker and temporary cache |
| Celery Beat | Scheduled jobs |
| Setu AA | Consent-based bank data integration |
| Docker Compose | Local development |
| GitHub Actions | CI checks |
| Sentry or equivalent | Error monitoring |
| Web Push | Browser notifications |

Do not add dependencies without checking whether the existing project already includes an equivalent.

## 4. Development workflow

Every backend module follows this sequence:

1. Inspect the existing project and PRD.
2. Define the data model and business rules.
3. Implement migrations.
4. Implement domain services.
5. Implement serializers and validation.
6. Implement API views and URLs.
7. Add permissions and security controls.
8. Write unit tests.
9. Write API integration tests.
10. Test normal cases and edge cases.
11. Verify APIs through Swagger UI.
12. Review the database and logs.
13. Mark the module complete only when its acceptance criteria pass.

Swagger UI is for interactive API verification. Automated pytest tests are mandatory and cannot be replaced by manually testing Swagger.

## 5. Implementation sequence

### Milestone 1 — Authentication and user foundation

Build:
- Registration.
- Login.
- Logout.
- Current user endpoint.
- Password change.
- Password reset.
- Email verification.
- CSRF handling.
- Secure session management.
- User profile.
- User preferences.
- User ownership and permissions.

Use the existing Cookiecutter Django user model and authentication setup after inspecting it.

Prefer secure server-managed sessions for the first-party PWA where deployment permits. Do not store long-lived credentials in localStorage.

Required API endpoints:

```text
POST /api/v1/auth/register/
POST /api/v1/auth/login/
POST /api/v1/auth/logout/
GET  /api/v1/auth/me/
GET  /api/v1/auth/csrf/
POST /api/v1/auth/password/change/
POST /api/v1/auth/password/reset/
POST /api/v1/auth/password/reset/confirm/
POST /api/v1/auth/email/verify/

GET   /api/v1/users/me/
PATCH /api/v1/users/me/
GET   /api/v1/users/preferences/
PATCH /api/v1/users/preferences/
```

Acceptance criteria:
- Users can register and log in.
- Invalid credentials are rejected.
- Passwords are securely hashed.
- Logout invalidates the session.
- Protected endpoints reject unauthenticated requests.
- CSRF protections work.
- Password reset tokens expire and cannot be reused.
- Users cannot access another user's profile or records.
- Authentication rate limits work.
- Swagger UI can exercise the authentication flow.

Do not proceed until all tests pass.

### Milestone 2 — Financial foundation

Build:
- Categories.
- Budget groups.
- Manual transactions.
- Transaction history.
- Transaction corrections.
- Refunds and reversals.
- Monthly budgets.
- Budget allocations.
- Dashboard summary.

Required groups:
- Daily.
- Lifestyle.
- Fixed.
- Income.
- Transfer.

Required transaction sources:
- Manual.
- Account Aggregator.
- Future statement import.
- System adjustment.

Required APIs:

```text
GET    /api/v1/categories/
POST   /api/v1/transactions/
GET    /api/v1/transactions/
GET    /api/v1/transactions/{id}/
PATCH  /api/v1/transactions/{id}/
POST   /api/v1/transactions/{id}/categorise/
POST   /api/v1/transactions/{id}/exclude/

GET    /api/v1/budgets/current/
POST   /api/v1/budgets/
PATCH  /api/v1/budgets/{id}/

GET    /api/v1/dashboard/today/
GET    /api/v1/dashboard/month/
```

Acceptance criteria:
- Manual expenses work.
- Transactions are user-scoped.
- Duplicate requests are handled safely.
- Refunds and reversals do not create incorrect spending.
- Daily, lifestyle and fixed expenses are correctly separated.
- Monthly totals reconcile with eligible transactions.
- All endpoints have tests and Swagger verification.

### Milestone 3 — Allowance and budget calculation engine

Implement the confirmed Daily rules.

**Carryover: MONTHLY**
- Eligible unused daily allowance accumulates within the month.
- Carryover expires at month-end.
- Carryover committed to a trip is preserved.
- Historical records are retained.
- Month-end processing is idempotent.

**Trip funding: MIXED**
- Carryover.
- Future daily allocations.
- Additional budget.

**Daily boosts: BOTH**
- Additional planned budget.
- Reallocation from another budget allocation.

Build:
- Allowance policy.
- Allowance overrides.
- Allowance ledger.
- Carryover service.
- Reallocation service.
- Reservation service.
- Month-end processing.
- Historical calculation support.

Required APIs:

```text
GET    /api/v1/allowances/today/
GET    /api/v1/allowances/calendar/
GET    /api/v1/allowances/ledger/
GET    /api/v1/allowances/carryover/
GET    /api/v1/allowances/policy/
PATCH  /api/v1/allowances/policy/
POST   /api/v1/allowances/overrides/
GET    /api/v1/allowances/overrides/
POST   /api/v1/allowances/overrides/{id}/cancel/
POST   /api/v1/budgets/reallocate/
```

Acceptance criteria:
- Every available amount is explainable through ledger movements.
- Historical allowances use the policy that applied on the historical date.
- Reallocation debits and credits balance.
- No allocation can be spent or reserved twice.
- Month-end expiry runs safely more than once.
- Refunds reverse the appropriate spending attribution.
- Tests cover boundary dates, month changes, concurrent requests and negative available balances.

### Milestone 4 — Trip budgeting engine

Build:
- Trip creation and updates.
- Trip dates and status.
- Mixed funding.
- Future allowance allocations.
- Carryover reservations.
- Additional budget allocations.
- Planned expenses.
- Trip-linked transactions.
- Trip settlement.
- Late transaction reconciliation.

Required APIs:

```text
GET    /api/v1/trips/
POST   /api/v1/trips/
GET    /api/v1/trips/{id}/
PATCH  /api/v1/trips/{id}/
POST   /api/v1/trips/{id}/fund/
POST   /api/v1/trips/{id}/reservations/
GET    /api/v1/trips/{id}/transactions/
POST   /api/v1/trips/{id}/settle/
POST   /api/v1/trips/{id}/close/
```

Acceptance criteria:
- Multiple funding sources can be combined.
- Funding operations are atomic.
- Insufficient funds are rejected.
- Trip expenses are not double-counted against daily allowance.
- Reservations can be consumed or released.
- Closing a trip reconciles unused funds.
- Late transactions can still be attributed to a closed trip.
- All funding and settlement movements are auditable.

### Milestone 5 — Setu Account Aggregator integration

Start Setu onboarding discussions immediately while Milestones 1–4 are being implemented.

Build the sandbox integration once the user, account and transaction foundations are available.

Build:
- Provider adapter.
- Provider authentication.
- Consent creation.
- Hosted consent redirect.
- Consent status handling.
- Data sessions.
- Webhook endpoint.
- Financial data parsing.
- Transaction normalisation.
- Deduplication.
- Sync status.
- Revocation handling.
- Reconciliation.

Initial data scope:
- Deposit accounts.
- Transaction information.
- Historical transaction import.
- Recurring fetching where supported and approved.

Required APIs:

```text
GET  /api/v1/accounts/
POST /api/v1/accounts/connect/
GET  /api/v1/accounts/{id}/
POST /api/v1/accounts/{id}/disconnect/
POST /api/v1/accounts/{id}/sync/
GET  /api/v1/accounts/sync-status/

GET  /api/v1/consents/
GET  /api/v1/consents/{id}/
POST /api/v1/consents/{id}/revoke/

POST /api/v1/integrations/setu/webhook/
```

Acceptance criteria:
- Setu credentials exist only on the backend.
- Consent approval is verified through provider state.
- Browser redirects are not treated as proof of approval.
- Webhooks are authenticated and idempotent.
- Data sessions are tracked.
- Transactions are deduplicated.
- Revoked consent prevents further fetching.
- Missing webhooks are handled through reconciliation.
- Sandbox tests pass.
- Production eligibility remains a separate release gate.

### Milestone 6 — Background jobs and notifications

Build:
- Celery.
- Redis.
- Celery Beat.
- Bank sync scheduling.
- Retry and backoff.
- Webhook reconciliation.
- Transaction import processing.
- Budget recalculation.
- In-app notifications.
- Web Push.
- Daily summaries.
- Budget warnings.
- Sync alerts.

Sync target:
- Attempt updates approximately every 2–3 hours where provider and consent configuration permit.
- Perform evening reconciliation.
- Display last successful sync.
- Never promise an exact update time.

Acceptance criteria:
- Failed tasks can retry safely.
- Duplicate task execution does not duplicate financial records.
- Sync status is visible.
- Notifications do not affect financial transaction commits.
- Push failure does not remove in-app notifications.
- Daily summaries use the user's timezone.

### Milestone 7 — Analytics and commercial readiness

Build:
- Category breakdown.
- Daily and weekly spending.
- Monthly comparisons.
- Carryover trends.
- Trip analytics.
- Export support.
- Subscription model.
- Entitlements.
- Billing-provider adapter.

Subscription billing and production bank onboarding must not block the core budgeting backend.

### Milestone 8 — Complete backend verification and frontend integration

Before connecting React:
- Run the full backend test suite.
- Run security checks.
- Run financial calculation tests.
- Run permission tests.
- Run concurrency tests.
- Verify all API endpoints in Swagger UI.
- Verify all database migrations.
- Verify error responses.
- Verify authenticated and unauthenticated flows.
- Verify the API schema.

Then connect the existing React application:
- Replace mock API functions.
- Retain existing UI components.
- Retain Zustand for UI state.
- Introduce server-state caching.
- Handle loading, error and offline states.
- Verify each page against the live backend.

## 6. API testing requirements

Use drf-spectacular to provide:
- OpenAPI schema.
- Swagger UI.
- ReDoc if useful.

Expose Swagger UI in development and staging. Restrict or disable public interactive API documentation in production unless access is explicitly protected.

Test every endpoint for:
- Successful requests.
- Missing authentication.
- Invalid authentication.
- Invalid input.
- Missing required fields.
- Invalid IDs.
- Wrong user ownership.
- Duplicate requests.
- Boundary values.
- Concurrent requests where financial state can change.
- Correct HTTP status.
- Correct response schema.
- Correct database state after the request.

Automated tests must be repeatable and run through CI.

## 7. Security requirements

- Secure password hashing.
- HttpOnly and Secure session cookies in production.
- CSRF protection.
- CORS allowlist.
- Login and registration rate limiting.
- User-scoped querysets and object permissions.
- Decimal money calculations.
- Atomic financial mutations.
- Idempotency keys.
- Encrypted database and backups.
- Managed secrets.
- No credentials in Git.
- No sensitive data in logs.
- Authenticated provider webhooks.
- Audit trail for financial changes.
- Tested database restoration.

No critical or high-severity unresolved security issue may be ignored at production release.

## 8. Definition of complete

A milestone is complete only when:
- Models and migrations are correct.
- Business logic is implemented in services.
- APIs are documented.
- Permissions are implemented.
- Automated tests pass.
- Edge cases are tested.
- Swagger verification is complete.
- No unresolved critical defects remain.
- Implementation notes are updated.

## 9. Progress tracking

Update this section as work progresses.

| Milestone | Status |
|---|---|
| 1. Authentication and user foundation | **Complete** (2026-11-29) |
| 2. Financial foundation | **Complete** (2026-12-01) |
| 3. Allowance engine | Not started |
| 4. Trip engine | Not started |
| 5. Setu integration | Not started |
| 6. Background jobs and notifications | Not started |
| 7. Analytics and commercial readiness | Not started |
| 8. Verification and frontend integration | Not started |

**Important:** Do not mark a milestone complete merely because code was generated. Its tests and acceptance criteria must pass.

### Milestone 1 verification record

- Django system check: passed (`python manage.py check`)
- Migrations: `users.0002_userprofile_userpreference_securityevent` applied; `makemigrations --check` clean
- Automated tests: **84 passed** (`docker compose run --rm django pytest`)
- OpenAPI schema: generated; security schemes `cookieAuth` + `csrfHeader` (no Bearer JWT)
- Swagger UI: `http://localhost:8000/api/schema/swagger-ui/` HTTP 200
- ReDoc: `http://localhost:8000/api/schema/redoc/` HTTP 200
- Manual curl flow verified: register → email verify → login → me → logout
- Auth model: Django session cookies + CSRF (Argon2 hashing retained from Cookiecutter)
- Intentional PRD deviation: User PK remains BigAutoField (Cookiecutter migration compatibility); email verified status derived from allauth `EmailAddress`

### Milestone 2 verification record

- Django system check: passed
- Migrations applied: `audit.0001`, `categories.0001`+`0002` (system seed), `budgets.0001`, `transactions.0001`
- Automated tests: **100 passed** (`docker compose run --rm django pytest`)
- APIs: categories, transactions (CRUD/categorise/exclude + Idempotency-Key), budgets (current/create/patch), dashboard today/month
- Money: `Decimal` with string JSON representation; amounts stored as positive magnitudes
- OpenAPI: all M2 paths present; `csrfHeader` only (no Bearer); Swagger UI HTTP 200
- External keys doc: [`be/docs/EXTERNAL_API_KEYS.md`](docs/EXTERNAL_API_KEYS.md) (placeholders only; no secrets integrated)
- Intentional deviations: BigAutoField PKs; dashboard `carryover`/`boost`/`reserved` stubbed at `"0.00"` until Milestone 3; no Setu/bank sync wiring

## 10. Execution instruction

Work incrementally and efficiently. Do not generate the entire backend in one pass.

For each milestone:
1. Inspect existing code.
2. Implement the smallest complete vertical slice.
3. Run migrations.
4. Run automated tests.
5. Fix failures.
6. Verify through Swagger UI.
7. Review security and database behaviour.
8. Update this plan.
9. Move to the next milestone.

Keep the implementation aligned with the Daily Backend PRD. Document any necessary deviation before implementing it.