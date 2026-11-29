# DAILY
# Backend Product Requirements Document & Technical Architecture

**Product:** Daily — Personal Finance and Daily Allowance Manager  
**Document:** Backend PRD, System Architecture and Security Specification  
**Version:** 1.0  
**Status:** Proposed implementation specification  
**Platform:** India-first, INR-first, web/PWA  
**Frontend:** Existing React application in `/fe`  
**Backend:** New Django application in `/be`  
**Database:** PostgreSQL  
**Architecture:** Secure modular monolith with asynchronous background workers

---

# 1. Executive Summary

## 1.1 Product overview

Daily is a personal finance and allowance-management platform that helps users understand how much they can comfortably spend, plan their monthly finances, manage occasional expenses, and track bank transactions automatically.

It is not intended to be another conventional expense tracker.

The central feature is a personalised daily spending allowance.

A user might configure:
- Daily spending allowance: ₹2,000
- Monthly budget: ₹60,000
- Lifestyle budget: ₹10,000
- Fixed expense allocation: ₹20,000
- Carryover: Monthly
- Bank transaction synchronisation: Periodic, subject to provider availability

Daily calculates the user's remaining allowance using eligible transactions, approved budget changes, carryover and reservations.

Users can also:
- Increase their allowance temporarily.
- Increase their permanent allowance.
- Plan spending in advance.
- Create trips with independent budgets.
- Fund trips through multiple sources.
- Carry forward unused allowance until the end of the month.
- Receive notifications when transactions are imported, budgets are approaching limits or a sync is delayed.

## 1.2 Primary product promise

Daily should answer four questions accurately:

1. How much can I spend today?
2. How much have I spent this month?
3. How much money have I allocated to future plans and trips?
4. Are my financial records up to date?

The backend must ensure that all four answers are calculated consistently.

## 1.3 Core engineering principle

**PostgreSQL and the Django domain layer are the source of truth for all financial information and calculations.**

The frontend must never independently decide:
- How much carryover exists.
- Whether a trip is funded.
- Whether an allowance boost is valid.
- How much of the monthly budget remains.
- Whether an imported transaction should count against a particular budget.
- Whether a reservation has been consumed or released.

The React application requests these calculations from Django and displays the results.

---

# 2. Product Requirements and Confirmed Business Rules

The following rules are confirmed and must be treated as the baseline for the backend implementation.

## 2.1 Budget groups

Every expense must belong to one primary budget group.

### A. Daily spending

Examples:
- Food and beverages
- Coffee
- Local transportation
- Uber and other cab services
- Rickshaw
- Everyday shopping
- Small purchases

These transactions reduce the daily allowance.

### B. Lifestyle spending

Examples:
- Salon
- Nails
- Clothing
- Shopping
- Entertainment
- Personal care
- Occasional purchases

These transactions reduce the lifestyle budget, not the daily allowance, unless the user explicitly reallocates funds.

### C. Fixed expenses

Examples:
- Rent
- Electricity
- Internet
- Subscriptions
- EMIs
- Other recurring obligations

These are tracked against fixed allocations.

### D. Income

Examples:
- Salary
- Freelance income
- Other income
- Reimbursements

Income must be tracked separately from spending.

It must not automatically increase the daily allowance unless the user has configured an allocation rule.

### E. Transfers and non-expense records

Examples:
- Transfers between the user's own bank accounts
- Credit-card bill payments
- Reversals
- Non-spending bank movements

These must not be incorrectly counted as consumption.

---

## 2.2 Confirmed carryover policy

**Carryover mode: MONTHLY**

Unused eligible daily allowance accumulates during the current calendar month.

At the start of the next calendar month:
- Unallocated carryover expires.
- The new month starts with its configured budget.
- Historical carryover remains recorded.
- Previous month calculations remain unchanged.

Example:

| Day | Daily allowance | Spending | Carryover generated |
|---|---:|---:|---:|
| Monday | ₹2,000 | ₹1,500 | ₹500 |
| Tuesday | ₹2,500 | ₹1,800 | ₹700 |
| Wednesday | ₹2,700 | ₹2,200 | ₹500 |

The next day's allowance includes the accumulated eligible carryover.

### Carryover rules

1. Carryover is generated only from eligible daily allowance.
2. Lifestyle and fixed underspending do not automatically become daily carryover.
3. A transaction classified as lifestyle must not create daily carryover.
4. Trip funding can reserve carryover before month-end.
5. Carryover committed to a trip remains committed to that trip even if the original monthly carryover pool expires.
6. The expiry process must be idempotent.
7. Historical carryover records must never be deleted when a month closes.

**Recommended v1 default:** only positive unused daily allowance is carried forward. Overspending reduces the current available amount but does not create an unlimited negative debt that rolls into future months. This is a proposed default to be configurable later.

---

## 2.3 Confirmed trip funding policy

**Trip funding mode: MIXED**

A trip can receive funding from:

1. Existing monthly carryover.
2. Future daily allocations.
3. Additional planned budget.

The user may combine all three.

Example:

| Funding source | Amount |
|---|---:|
| Carryover | ₹5,000 |
| Future daily allocations | ₹5,000 |
| Additional budget | ₹10,000 |
| **Total trip budget** | **₹20,000** |

Every funding source must be stored independently.

The system must be able to explain where the trip's money came from.

Trip spending must not also reduce the ordinary daily allowance when it has already been allocated to the trip.

---

## 2.4 Confirmed allowance boost policy

**Boost funding mode: BOTH**

Users can choose between:

### Additional budget

The user increases the planned monthly budget or creates an additional allocation.

Example:
- Original daily allowance: ₹2,000
- Boost: ₹1,000
- New daily allowance: ₹3,000
- Monthly planned allocation increases by ₹1,000.

### Reallocation

The user transfers an allocation from another budget group or future daily allocation.

Example:
- Original daily allowance: ₹2,000
- Lifestyle allocation reduced by ₹1,000
- Daily allowance increases to ₹3,000
- Total planned budget remains unchanged.

The frontend must ask the user which method they want for each boost.

---

## 2.5 Other mandatory product rules

- Daily allowance changes must be effective-dated.
- Historical calculations must remain historically accurate.
- Trip budgets must be separate from ordinary daily budgets.
- Imported and manual transactions must coexist.
- Duplicate imports must not create duplicate spending.
- Bank sync must be asynchronous.
- A failed sync must not corrupt existing transactions.
- A failed push notification must not roll back a successful financial transaction.
- User corrections to transaction categorisation must be preserved.
- All financial changes must be auditable.

---

# 3. Existing Frontend: Integration Requirements

The backend must be built around the existing frontend rather than forcing a UI rebuild.

## 3.1 Existing frontend technology

The uploaded repository contains the following technologies:

| Technology | Current purpose |
|---|---|
| React 19 | Frontend application |
| TypeScript | Typed frontend development |
| Vite 8 | Development server and production build |
| Mantine UI 9 | UI components |
| TanStack Router | File-based application routing |
| Zustand 5 | Frontend state management |
| Recharts 3 | Charts and analytics |
| Day.js | Date handling |
| Motion | Animations |
| Vite PWA plugin | Progressive Web App functionality |
| Tabler Icons | Icons |
| CSS Modules | Component-specific styles |

These are existing frontend dependencies. The backend should not replace them.

## 3.2 Existing route mapping

| Frontend route | Backend responsibility |
|---|---|
| `/` | Daily dashboard and allowance summary |
| `/transactions` | Transaction history and filtering |
| `/budgets` | Budget allocations, history and analytics |
| `/accounts` | Bank accounts and synchronisation |
| `/settings` | User preferences and notification settings |
| `/insights` | Analytics information |
| `/settings/banks` | Bank account management |

## 3.3 Existing frontend modules to integrate

| Frontend file | Backend integration |
|---|---|
| `src/api/client.ts` | Replace local Zustand API stubs with Django HTTP requests |
| `src/store/financeStore.ts` | Retain UI state; stop treating local persisted finance data as authoritative |
| `src/types/index.ts` | Align frontend interfaces with API response schemas |
| `src/utils/dailyAllowance.ts` | Replace authoritative calculations with backend responses |
| `src/utils/spendingLimits.ts` | Replace limit-period authority with backend overrides |
| `src/utils/insights.ts` | Use backend analytics and insight responses |
| `src/utils/duplicates.ts` | Keep UI assistance; backend enforces deduplication |
| `src/features/add-expense/AddExpenseSheet.tsx` | Manual transaction API |
| `src/features/limits/SpendingLimitSheet.tsx` | Allowance override API |
| `src/features/limits/TripModeSheet.tsx` | Trip creation and funding API |
| `src/features/bank-connect/BankConnectWizard.tsx` | Real consent initiation and provider redirect |
| `src/routes/accounts.tsx` | Bank account and sync APIs |
| `src/routes/transactions.tsx` | Transaction query APIs |
| `src/routes/budgets.tsx` | Budget and allowance APIs |
| `src/routes/index.tsx` | Dashboard API |

## 3.4 Frontend behaviour changes required

The frontend currently uses local mock data and calculations.

The production implementation must:

- Fetch finance records from Django.
- Use server-generated IDs.
- Display server-calculated balances.
- Use server timestamps.
- Handle loading, empty, delayed and error states.
- Avoid optimistic updates for financial balances unless the UI can safely reconcile them.
- Never mark a bank account connected without verified consent status.
- Preserve the user's financial data across devices.

Zustand can continue to manage:
- Open sheets.
- Selected tabs.
- Modal visibility.
- Temporary form state.
- UI preferences that are not security-sensitive.

Server financial records should be fetched and cached separately.

**Recommended addition:** TanStack Query for API request caching, refetching, invalidation and mutation lifecycle management. It is not currently present in the uploaded frontend dependencies.

---

# 4. System Architecture

## 4.1 Architecture style

Use a **modular monolith**.

Do not start with microservices.

Daily is initially one application with clear internal Django domains. This gives us:
- One deployment unit for the API.
- One primary relational database.
- Transaction-safe financial operations.
- Easier debugging.
- Lower infrastructure costs.
- Clear separation of business responsibilities.
- The option to extract individual services later if scale requires it.

## 4.2 High-level architecture

```text
                       USER
                        |
                        v
              REACT + TYPESCRIPT PWA
              -----------------------
              Dashboard / Activity
              Budgets / Trips
              Accounts / Settings
              Notifications
                        |
                        | HTTPS / REST / JSON
                        v
              REVERSE PROXY / WAF
              TLS / Security Headers
              Rate Limiting
                        |
                        v
                DJANGO REST API
              ---------------------
              Authentication
              Authorization
              Input Validation
              Domain Services
              API Versioning
                        |
          +-------------+-------------+
          |             |             |
          v             v             v
      POSTGRESQL      REDIS       EXTERNAL APIs
      -----------     -----       -------------
      Users           Cache       Setu AA
      Accounts        Broker      Billing Provider
      Transactions    Queue       Email Provider
      Budgets         Locks       Push Delivery
      Allowance
      Ledger
      Trips
      Notifications
      Audit Logs
          |
          |
          v
      CELERY WORKERS
      ---------------
      Bank Sync
      Data Parsing
      Deduplication
      Categorisation
      Reconciliation
      Budget Calculation
      Notification Delivery
      Daily Summary
      Month-End Processing
```

## 4.3 External bank integration flow

```text
USER
 |
 v
REACT APPLICATION
 |
 | Request bank connection
 v
DJANGO API
 |
 | Create consent request
 v
SETU ACCOUNT AGGREGATOR
 |
 | Return hosted consent URL
 v
REACT REDIRECTS USER
 |
 | User reviews and approves
 v
ACCOUNT AGGREGATOR JOURNEY
 |
 | Consent status notification
 v
DJANGO WEBHOOK
 |
 | Verify and persist event
 v
CELERY WORKER
 |
 | Request / retrieve FI data
 v
SETU DATA SESSION
 |
 | Financial transaction data
 v
NORMALISATION PIPELINE
 |
 | Deduplicate and categorise
 v
POSTGRESQL
 |
 | Recalculate affected budgets
 v
DASHBOARD + NOTIFICATIONS
```

The React application must never communicate directly with Setu using privileged credentials.

---

# 5. Technology Stack and Exact Responsibilities

## 5.1 Backend language — Python

**Technology:** Python

Purpose:
- Implement business logic.
- Implement allowance calculations.
- Process bank data.
- Run categorisation rules.
- Handle background tasks.
- Integrate with third-party services.
- Generate financial summaries.

Why:
- Mature backend ecosystem.
- Excellent Django support.
- Strong decimal and date/time handling.
- Well-suited to data processing.
- Good testing ecosystem.

Financial calculations must use `Decimal`, not binary floating-point values.

## 5.2 Web framework — Django

**Technology:** Django

Purpose:
- Application configuration.
- User authentication.
- Database models.
- Business services.
- Permissions.
- Admin interfaces.
- Data migrations.
- Application security.

Django will be the central backend framework.

Recommended project structure:

```text
be/
├── manage.py
├── config/
│   ├── settings/
│   │   ├── base.py
│   │   ├── development.py
│   │   ├── production.py
│   │   └── test.py
│   ├── urls.py
│   ├── celery.py
│   ├── asgi.py
│   └── wsgi.py
│
├── apps/
│   ├── users/
│   ├── accounts/
│   ├── integrations/
│   ├── consents/
│   ├── transactions/
│   ├── categories/
│   ├── budgets/
│   ├── allowances/
│   ├── trips/
│   ├── analytics/
│   ├── notifications/
│   ├── subscriptions/
│   └── audit/
│
├── shared/
├── requirements/
├── tests/
└── Dockerfile
```

## 5.3 API framework — Django REST Framework

**Technology:** Django REST Framework (DRF)

Purpose:
- REST endpoints.
- Serializers.
- Request validation.
- Response formatting.
- Authentication integration.
- Permission checks.
- Pagination.
- Filtering.
- API versioning.

All frontend APIs will use:

`/api/v1/`

DRF must not contain complex financial calculations directly inside views or serializers.

Views should:
1. Authenticate the request.
2. Check permissions.
3. Validate the request.
4. Call a domain service.
5. Return the service result.

## 5.4 Database — PostgreSQL

**Technology:** PostgreSQL

Purpose:
- Store users.
- Store linked bank account metadata.
- Store consents.
- Store transactions.
- Store budget allocations.
- Store allowance ledger entries.
- Store trips and funding records.
- Store notifications.
- Store audit events.

Why PostgreSQL:
- ACID transactions.
- Foreign-key constraints.
- Unique constraints.
- Row-level security as an additional isolation layer.
- Reliable relational data modelling.
- JSONB for limited provider metadata.
- Strong indexing and reporting support.

Recommended data types:

| Data | PostgreSQL type |
|---|---|
| IDs | UUID |
| Money | NUMERIC(18,2) |
| Currency | CHAR(3) |
| Dates | DATE |
| Timestamps | TIMESTAMPTZ |
| Status | VARCHAR / constrained choices |
| Provider metadata | JSONB, restricted |
| Boolean flags | BOOLEAN |

Do not use floating-point columns for financial values.

## 5.5 ORM — Django ORM

Purpose:
- Define database models.
- Query and filter records.
- Apply relationships.
- Perform migrations.
- Use transaction blocks.
- Enforce model-level validation.

Critical financial operations must use `transaction.atomic()` and appropriate row locking.

Use `select_for_update()` where concurrent requests could allocate the same funds twice.

## 5.6 Background processing — Celery

**Technology:** Celery

Purpose:
- Bank transaction synchronisation.
- Data-session retrieval.
- Transaction parsing.
- Deduplication.
- Categorisation.
- Budget recalculation.
- Daily summaries.
- Notification delivery.
- Month-end carryover processing.
- Retry failed operations.

Long-running work must not execute inside normal API requests.

## 5.7 Message broker and cache — Redis

**Technology:** Redis

Purpose:
- Celery task broker.
- Short-lived cache.
- Distributed coordination.
- Rate-limit counters where appropriate.
- Temporary task state.

Redis is not the financial source of truth.

A Redis restart must never erase a user's transaction history or allowance ledger.

Do not store long-lived financial records exclusively in Redis.

## 5.8 Task scheduler — Celery Beat

Purpose:
- Schedule periodic sync attempts.
- Schedule daily summaries.
- Expire temporary boosts.
- Trigger month-end processing.
- Reconcile incomplete sessions.
- Check subscription renewal status.

The scheduler must be configured so only one active scheduler instance controls a given schedule, or use a scheduler implementation with reliable distributed coordination.

## 5.9 API documentation — OpenAPI

**Technology:** drf-spectacular

Purpose:
- Generate OpenAPI schema.
- Document request and response formats.
- Document authentication.
- Document error responses.
- Support frontend/backend coordination.

The API schema should be version-controlled and reviewed when endpoints change.

## 5.10 Filtering — django-filter

Purpose:
- Transaction date filters.
- Merchant search.
- Category filters.
- Budget group filters.
- Account filters.
- Trip filters.
- Status filters.

## 5.11 Push notifications — Web Push

Purpose:
- Notify users about transaction imports.
- Notify users about sync failures.
- Deliver daily summaries.
- Warn about budget thresholds.
- Notify about trip budget usage.

The React PWA uses a service worker and browser push subscription.

The backend stores the subscription and uses a Web Push implementation with VAPID credentials.

Push notification delivery is best-effort. The in-app notification centre remains authoritative.

## 5.12 Bank data integration — Setu Account Aggregator

Purpose:
- Create data consent requests.
- Redirect users to the hosted consent experience.
- Receive consent status notifications.
- Create data sessions.
- Retrieve approved financial data.
- Process recurring fetches where supported.
- Handle consent revocation.

Setu is an external financial data integration, not the application's database or budgeting engine.

The backend must isolate provider-specific logic behind an adapter.

## 5.13 Error monitoring — Sentry or equivalent

Purpose:
- Capture application exceptions.
- Track background task failures.
- Monitor API errors.
- Identify slow endpoints.
- Correlate errors with request IDs.

Do not send account numbers, raw bank narrations, access tokens, consent secrets or full financial payloads to error monitoring.

Sensitive fields must be redacted before events are sent.

## 5.14 Observability — structured logs and metrics

Recommended technologies:
- Python structured logging.
- OpenTelemetry instrumentation.
- Prometheus-compatible metrics.
- Grafana or managed monitoring dashboard.

Purpose:
- API latency.
- Error rates.
- Celery queue depth.
- Task retries.
- Sync completion rates.
- Failed webhook processing.
- Database connection health.
- Notification delivery rates.

Financial payloads must not be used as log messages.

## 5.15 Deployment — Docker

**Technology:** Docker and Docker Compose

Development services:

```text
django
postgres
redis
celery-worker
celery-beat
```

Docker Compose will provide reproducible local development.

Production deployment should use separate service processes for:
- Web/API.
- Celery workers.
- Scheduler.
- Database.
- Redis.

The production database and Redis should use managed infrastructure where possible.

## 5.16 CI/CD — GitHub Actions

Purpose:
- Run tests on pull requests.
- Run linting.
- Run type and static checks.
- Check dependency vulnerabilities.
- Build Docker images.
- Run database migration checks.
- Deploy only after approved release checks.

No deployment should automatically apply unreviewed financial schema changes to production.

---

# 6. Django Application Modules

## 6.1 Users

Responsibilities:
- User registration.
- Authentication.
- Email verification.
- Password reset.
- Profile.
- Timezone.
- Currency.
- Preferences.
- Account deletion workflow.

Models:
- User
- UserProfile
- UserPreference
- UserSecuritySetting

## 6.2 Accounts

Responsibilities:
- Bank account metadata.
- Account connection status.
- Provider account references.
- Last successful sync.
- Next expected sync.
- Disconnect workflow.

Models:
- BankAccount
- AccountProviderReference
- AccountSyncState

Only masked account numbers should be displayed in the frontend.

## 6.3 Integrations

Responsibilities:
- Provider-specific API clients.
- Provider authentication.
- Request signing where required.
- Provider response normalisation.
- Provider error handling.
- Webhook endpoint handling.

Structure:

```text
integrations/
├── base/
├── setu/
│   ├── client.py
│   ├── auth.py
│   ├── consent.py
│   ├── sessions.py
│   ├── webhooks.py
│   ├── normalizers.py
│   └── exceptions.py
└── tests/
```

Do not place Setu-specific response handling throughout the transactions app.

## 6.4 Consents

Responsibilities:
- Consent creation.
- Consent status.
- Expiry.
- Revocation.
- Consent purpose.
- Data range.
- Fetch frequency.
- Consent history.

Models:
- AAConsent
- ConsentEvent
- ConsentRevocation

A consent must be tied to the relevant user and provider reference.

## 6.5 Transactions

Responsibilities:
- Manual transaction creation.
- Imported transaction processing.
- Transaction history.
- Corrections.
- Refunds.
- Reversals.
- Deduplication.
- Trip attribution.
- Budget attribution.

Models:
- Transaction
- TransactionExternalReference
- TransactionCorrection
- TransactionImportBatch

## 6.6 Categories

Responsibilities:
- System categories.
- User categories.
- Merchant rules.
- Default spending group.
- User categorisation preferences.

Models:
- Category
- MerchantRule
- CategorisationDecision

## 6.7 Budgets

Responsibilities:
- Monthly budget.
- Lifestyle allocation.
- Fixed allocation.
- Daily budget pool.
- Category allocations.
- Reallocation operations.
- Budget history.

Models:
- MonthlyBudget
- BudgetAllocation
- BudgetAdjustment

## 6.8 Allowances

Responsibilities:
- Daily allowance.
- Effective daily limit.
- Carryover.
- Temporary boosts.
- Permanent changes.
- Reservations.
- Allowance ledger.
- Month-end expiry.

Models:
- AllowancePolicy
- AllowanceOverride
- AllowanceLedgerEntry
- AllowanceReservation
- CarryoverPeriod

## 6.9 Trips

Responsibilities:
- Trip creation.
- Trip dates.
- Trip budget.
- Trip funding.
- Planned expenses.
- Trip reservations.
- Actual spending.
- Trip settlement.
- Historical trip reporting.

Models:
- Trip
- TripFunding
- TripReservation
- TripSettlement

## 6.10 Analytics

Responsibilities:
- Dashboard summaries.
- Category breakdown.
- Daily and weekly spending.
- Monthly comparisons.
- Carryover trends.
- Trip analytics.
- Spending insights.

Analytics must use the same inclusion and attribution rules as the allowance engine.

## 6.11 Notifications

Responsibilities:
- In-app notifications.
- Push subscriptions.
- Notification preferences.
- Daily summary.
- Budget alerts.
- Sync alerts.
- Delivery attempts.

Models:
- Notification
- NotificationPreference
- PushSubscription
- NotificationDelivery

## 6.12 Subscriptions

Responsibilities:
- Free and paid plans.
- Entitlements.
- Billing provider integration.
- Subscription lifecycle.
- Renewal.
- Cancellation.
- Payment webhook processing.

Models:
- Plan
- Subscription
- Entitlement
- BillingEvent

## 6.13 Audit

Responsibilities:
- Sensitive action history.
- Budget changes.
- Consent changes.
- Account disconnection.
- Transaction corrections.
- Trip funding.
- Administrative access.

Models:
- AuditEvent
- SecurityEvent

---

# 7. Database Design and Relationships

## 7.1 Core entity relationships

```text
USER
 |
 +---- USER_PROFILE
 |
 +---- BANK_ACCOUNT
 |       |
 |       +---- AA_CONSENT
 |       |       |
 |       |       +---- DATA_SESSION
 |       |
 |       +---- TRANSACTION
 |
 +---- MONTHLY_BUDGET
 |       |
 |       +---- BUDGET_ALLOCATION
 |       |
 |       +---- BUDGET_ADJUSTMENT
 |
 +---- ALLOWANCE_POLICY
 |       |
 |       +---- ALLOWANCE_OVERRIDE
 |       |
 |       +---- ALLOWANCE_LEDGER_ENTRY
 |       |
 |       +---- ALLOWANCE_RESERVATION
 |
 +---- TRIP
 |       |
 |       +---- TRIP_FUNDING
 |       |
 |       +---- TRIP_RESERVATION
 |       |
 |       +---- TRANSACTION
 |
 +---- CATEGORY
 |       |
 |       +---- MERCHANT_RULE
 |
 +---- NOTIFICATION
 |
 +---- PUSH_SUBSCRIPTION
 |
 +---- SUBSCRIPTION
 |
 +---- AUDIT_EVENT
```

## 7.2 User

Fields:
- `id`: UUID
- `email`: unique
- `password`: securely hashed by Django
- `is_active`
- `email_verified_at`
- `created_at`
- `updated_at`

Do not store plaintext passwords.

## 7.3 UserProfile

Fields:
- `user_id`
- `display_name`
- `timezone`
- `currency`
- `avatar_initials`
- `created_at`
- `updated_at`

Default timezone: `Asia/Kolkata`.

Currency: `INR` initially.

## 7.4 BankAccount

Fields:
- `id`
- `user_id`
- `provider`
- `fip_id`
- `account_type`
- `masked_account_number`
- `connection_status`
- `last_synced_at`
- `next_expected_sync_at`
- `disconnected_at`
- `created_at`

Do not use a full bank account number as the frontend identifier.

## 7.5 AAConsent

Fields:
- `id`
- `user_id`
- `bank_account_id`, nullable until account discovery
- `provider`
- `provider_consent_id`
- `consent_status`
- `consent_start`
- `consent_expiry`
- `data_range_start`
- `data_range_end`
- `frequency`
- `purpose_code`
- `revoked_at`
- `created_at`

Consent state must be mapped to an internal state machine without losing the original provider status.

## 7.6 DataSession

Fields:
- `id`
- `consent_id`
- `provider_session_id`
- `requested_from`
- `requested_to`
- `session_status`
- `last_provider_status`
- `started_at`
- `completed_at`
- `error_code`
- `created_at`

## 7.7 Transaction

Fields:
- `id`
- `user_id`
- `bank_account_id`, nullable
- `trip_id`, nullable
- `category_id`
- `external_reference`
- `deduplication_fingerprint`
- `merchant`
- `narration`, subject to retention and minimisation policy
- `amount`
- `currency`
- `transaction_type`
- `transaction_status`
- `budget_group`
- `payment_method`
- `transaction_at`
- `posted_at`
- `imported_at`
- `source`
- `is_excluded`
- `user_category_override`
- `created_at`
- `updated_at`

Supported sources:
- `MANUAL`
- `ACCOUNT_AGGREGATOR`
- `STATEMENT_IMPORT`, if introduced
- `SYSTEM_ADJUSTMENT`

Supported types:
- `EXPENSE`
- `INCOME`
- `TRANSFER`

Supported statuses:
- `PENDING`
- `POSTED`
- `REVERSED`
- `REFUNDED`
- `FAILED`
- `EXCLUDED`

The database must store amount as a positive magnitude and use transaction type/direction to identify whether it is income or expense. Do not rely on inconsistent positive/negative conventions from providers.

## 7.8 Category

Fields:
- `id`
- `user_id`, nullable for system categories
- `name`
- `icon_key`
- `spending_group`
- `colour`
- `is_system`
- `is_active`

System categories should include the current frontend categories, with room for additional ones.

## 7.9 MonthlyBudget

Fields:
- `id`
- `user_id`
- `month`
- `currency`
- `planned_monthly_budget`
- `planned_income`
- `status`
- `created_at`
- `updated_at`

Unique constraint: one active primary budget per user and month, unless multiple budget profiles are introduced later.

## 7.10 BudgetAllocation

Fields:
- `id`
- `monthly_budget_id`
- `budget_group`
- `category_id`, nullable
- `planned_amount`
- `effective_from`
- `effective_to`
- `created_at`

## 7.11 AllowancePolicy

Fields:
- `id`
- `user_id`
- `default_daily_allowance`
- `carryover_mode`
- `timezone`
- `effective_from`
- `effective_to`
- `created_at`

For v1, `carryover_mode` is `MONTHLY`.

## 7.12 AllowanceOverride

Fields:
- `id`
- `user_id`
- `name`
- `override_type`
- `period_type`
- `amount`
- `start_date`
- `end_date`
- `funding_method`
- `source_budget_allocation_id`, nullable
- `status`
- `created_at`
- `cancelled_at`

Override types:
- Daily
- Weekly
- Monthly
- Trip-related

Weekly and monthly limits must be modelled as their own period caps, not incorrectly treated as daily allowance changes.

## 7.13 AllowanceLedgerEntry

Fields:
- `id`
- `user_id`
- `effective_date`
- `entry_type`
- `amount`
- `currency`
- `source_type`
- `source_id`
- `description`
- `idempotency_key`
- `created_at`

Entry types:
- Daily allocation
- Carryover generated
- Carryover received
- Carryover reserved
- Carryover released
- Additional budget
- Reallocation debit
- Reallocation credit
- Eligible spending
- Refund adjustment
- Reservation created
- Reservation consumed
- Reservation released
- Manual adjustment
- Month-end expiry

The ledger is append-only for ordinary application operations.

Corrections must be represented by reversal or adjustment entries. Do not silently edit historical ledger movements.

## 7.14 Trip

Fields:
- `id`
- `user_id`
- `name`
- `destination`
- `start_date`
- `end_date`
- `currency`
- `planned_budget`
- `status`
- `created_at`
- `closed_at`

Statuses:
- Planned
- Active
- Completed
- Cancelled

## 7.15 TripFunding

Fields:
- `id`
- `trip_id`
- `source_type`
- `source_reference`
- `allocated_amount`
- `used_amount`
- `released_amount`
- `created_at`

Funding sources:
- Carryover
- Future daily allowance
- Additional budget

## 7.16 TripReservation

Fields:
- `id`
- `trip_id`
- `description`
- `planned_amount`
- `planned_date`
- `status`
- `created_at`

## 7.17 Notification

Fields:
- `id`
- `user_id`
- `event_type`
- `title`
- `body`
- `metadata`
- `read_at`
- `created_at`

## 7.18 AuditEvent

Fields:
- `id`
- `actor_user_id`, nullable for system activity
- `target_user_id`
- `action`
- `entity_type`
- `entity_id`
- `request_id`
- `timestamp`
- `metadata_redacted`

Do not store secrets, full bank payloads or authentication credentials in audit metadata.

---

# 8. Allowance Calculation Engine

This is the most important domain service in Daily.

It must be implemented as a dedicated backend service, with unit tests and property-based tests.

Suggested structure:

```text
apps/allowances/services/
├── allowance_calculator.py
├── carryover_service.py
├── ledger_service.py
├── override_service.py
├── reservation_service.py
├── allocation_service.py
└── month_end_service.py
```

## 8.1 Daily available allowance

The basic calculation is:

```text
Available Today =
    Base Daily Allocation
  + Eligible Carryover Received
  + Valid Additional Boosts
  + Valid Reallocation Credits
  - Eligible Daily Spending
  - Active Reservations
```

A reallocation debit must be applied to its source allocation.

A trip-funded transaction must not be deducted again from the daily allowance.

## 8.2 Carryover calculation

At the end of each day:

```text
Eligible Underspend =
    Daily Allocation
  + Carryover Received
  + Eligible Daily Adjustments
  - Eligible Daily Spending
  - Carryover-eligible Reservations
```

Only a positive eligible balance is carried forward under the proposed v1 policy.

The next day's opening carryover is derived from the previous ledger balance.

The calculation must be based on actual historical daily allocations, not the current daily allowance setting.

## 8.3 Example

| Date | Base allocation | Carryover in | Spending | Carryover out |
|---|---:|---:|---:|---:|
| 1st | ₹2,000 | ₹0 | ₹1,500 | ₹500 |
| 2nd | ₹2,000 | ₹500 | ₹1,800 | ₹700 |
| 3rd | ₹2,000 | ₹700 | ₹2,200 | ₹500 |

On the fourth day, the opening carryover is ₹500.

## 8.4 Historical calculations

If the user changes the allowance on the 15th:
- Earlier dates retain their original allowance.
- The new allowance applies only from its effective date.
- Previously generated carryover is not recalculated using the new value.
- The dashboard can display the historical allowance for each date.

## 8.5 Month-end processing

The month-end task must:
1. Identify the user's local calendar month boundary.
2. Calculate the final eligible carryover balance.
3. Identify carryover committed to active trip funding.
4. Expire only the uncommitted carryover.
5. Write expiry ledger entries.
6. Create the next month's opening budget records where configured.
7. Record processing completion.
8. Be safe to run more than once.

Do not use server UTC midnight as a substitute for the user's local month boundary.

## 8.6 Reservations

A reservation is not a completed expense.

Example:
- User plans a hotel payment of ₹5,000.
- The app reserves ₹5,000 from the trip budget.
- Actual payment arrives later.
- The reservation is consumed or released.
- The actual transaction is recorded exactly once.

If the payment never occurs, the reservation can be released.

## 8.7 Negative available allowance

The application must not block legitimate spending.

If spending exceeds the available allowance:
- Show a negative remaining amount or an overspent state.
- Show how much the user exceeded the planned allowance.
- Do not create new carryover from the negative balance.
- Do not silently reduce future allowances unless the user has enabled an explicit policy.

---

# 9. Trip Budget Engine

## 9.1 Trip creation

A trip requires:
- Name
- Destination, optional
- Start date
- End date
- Planned budget
- Currency
- Optional daily target
- Funding plan

The frontend currently provides a trip name, destination, dates and daily limit. The funding experience must be extended to allow source allocation.

## 9.2 Trip funding process

The user submits one or more funding sources.

Example:

```json
{
  "allocations": [
    {
      "source": "CARRYOVER",
      "amount": "5000.00"
    },
    {
      "source": "FUTURE_ALLOWANCE",
      "amount": "5000.00"
    },
    {
      "source": "ADDITIONAL_BUDGET",
      "amount": "10000.00"
    }
  ]
}
```

The backend must:
1. Validate each source.
2. Lock the affected allocations.
3. Verify available balances.
4. Create funding records.
5. Create the relevant ledger movements.
6. Update trip funding totals.
7. Commit the database transaction.
8. Return the funded trip summary.

If any funding source is invalid, the entire allocation request should fail atomically. Do not partially fund a trip unless the user explicitly requested partial funding.

## 9.3 Trip transaction attribution

Transactions must have explicit trip attribution.

Date matching may be used to suggest transactions, but must not be the sole mechanism for deciding whether an expense belongs to a trip.

A trip expense:
- Appears in transaction history.
- Appears in trip spending.
- Counts toward the trip budget.
- Does not also reduce the normal daily allowance if funded by the trip.

## 9.4 Trip settlement

When a trip is closed:
1. Stop accepting new reservations unless reopened.
2. Reconcile linked transactions.
3. Release unused reservations.
4. Calculate remaining funding.
5. Release unused amounts according to original funding source and policy.
6. Preserve the historical trip budget.
7. Mark the trip completed.
8. Continue allowing late-arriving bank transactions to be linked to the trip.

A late bank transaction must not be discarded simply because the trip has closed.

## 9.5 Over-budget behaviour

The system should warn when:
- 50% of the trip budget is used.
- 80% is used.
- 100% is exceeded.

These thresholds should be configurable.

Actual expenses should not be blocked because they exceed a plan.

---

# 10. Allowance Boost and Reallocation Engine

## 10.1 Boost types

### Additional budget boost

Creates a new budget allocation.

### Reallocation boost

Transfers allocation from a source budget group to the daily allowance.

## 10.2 Required request data

```json
{
  "name": "Weekend boost",
  "amount": "1000.00",
  "start_date": "2026-12-05",
  "end_date": "2026-12-05",
  "funding_method": "REALLOCATION",
  "source_budget_group": "LIFESTYLE"
}
```

## 10.3 Validation

- Amount must be greater than zero.
- Date range must be valid.
- User must own the source allocation.
- Source allocation must have sufficient uncommitted funds.
- Historical dates cannot be changed through a new boost.
- A boost cannot overlap in a way that causes the same allocation to be counted twice.
- Cancellation must reverse the appropriate unconsumed allocation.

## 10.4 Weekly and monthly limits

The existing frontend has Daily, Weekly and Monthly options.

The backend must distinguish:
- Daily allowance.
- Weekly spending cap.
- Monthly spending cap.

A weekly limit must not simply be interpreted as a daily allowance that happens to last seven days.

The frontend should be updated to display the correct unit and behaviour.

---

# 11. Transaction Management

## 11.1 Transaction sources

Daily supports:
- Manual expense.
- Account Aggregator import.
- Future statement import.
- System-generated adjustment.

## 11.2 Transaction ingestion

Every imported transaction must pass through:

```text
Receive Provider Data
        |
        v
Validate Payload
        |
        v
Normalise Fields
        |
        v
Resolve Bank Account
        |
        v
Deduplicate
        |
        v
Create / Update Transaction
        |
        v
Categorise
        |
        v
Attribute Budget Group
        |
        v
Resolve Trip Attribution
        |
        v
Write Financial Ledger Movements
        |
        v
Recalculate Affected Summaries
        |
        v
Create Notification Event
```

## 11.3 Deduplication

Preferred matching:
1. Provider transaction reference.
2. Bank account plus stable external reference.
3. Provider-specific stable identifier.
4. Carefully designed transaction fingerprint as a fallback.

Fallback fingerprint can consider:
- Account identifier.
- Amount.
- Currency.
- Transaction direction.
- Transaction timestamp or date.
- Normalised narration.

Do not assume amount and date alone uniquely identify a transaction.

Use a database uniqueness constraint where the provider identifier is guaranteed unique within the relevant account scope.

## 11.4 Pending and posted transactions

The system must distinguish pending and posted transactions.

When a pending transaction later becomes posted:
- Update the existing record if the provider identifies it as the same transaction.
- Avoid counting both records as two expenses.
- Record the state transition.

## 11.5 Refunds and reversals

Refunds must be linked to the original transaction where possible.

A refund:
- Must not be treated as salary or new income by default.
- Should reverse the original budget attribution.
- Should restore the appropriate trip or budget allocation.
- Must be traceable to the original expense.

A reversal must not generate arbitrary new carryover.

## 11.6 Manual transaction creation

Manual expense endpoint must validate:
- Amount.
- Currency.
- Transaction date.
- Category.
- Budget group.
- Payment method.
- Optional trip.
- Notes.

Manual entries should be clearly distinguishable from imported transactions.

---

# 12. Categorisation Engine

## 12.1 Initial approach

Start with deterministic rules.

Do not make an external AI model mandatory for core transaction categorisation.

## 12.2 Rule hierarchy

1. User's explicit correction.
2. User's saved merchant rule.
3. Trusted merchant mapping.
4. Deterministic narration rules.
5. Default category.
6. Uncategorised review.

## 12.3 Categorisation examples

| Merchant / narration | Category | Budget group |
|---|---|---|
| Uber | Travel | Daily |
| Restaurant | Food | Daily |
| Coffee shop | Coffee | Daily |
| Salon | Personal care | Lifestyle |
| Clothing store | Shopping | Lifestyle |
| Electricity provider | Bills | Fixed |
| Rent transfer | Rent | Fixed |

These are examples, not guaranteed classifications.

## 12.4 User corrections

If a user changes a transaction from Daily to Lifestyle:
- Update its budget attribution.
- Reverse the previous daily ledger effect.
- Apply the lifestyle ledger effect.
- Recalculate affected summaries.
- Record an audit event.
- Preserve the original classification decision for traceability.

---

# 13. Setu Account Aggregator Integration

## 13.1 Purpose

The application will use the Account Aggregator ecosystem to retrieve bank financial information after the user has provided the required consent.

This is not a direct integration with the PhonePe or Google Pay applications.

It retrieves information made available by participating financial institutions through the Account Aggregator framework.

The initial use case is bank deposit account transaction data.

## 13.2 Production eligibility dependency

Before production launch, the business must establish whether it is eligible to operate as an FIU under the applicable framework.

The Government's Account Aggregator framework information describes FIUs as entities registered with and regulated by a financial sector regulator. An independent developer should not assume that a sandbox account automatically confers production FIU eligibility.

Setu must confirm the appropriate production onboarding route, regulatory status and any legitimate partnership arrangement.

Do not:
- Borrow another entity's FIU credentials.
- Present a different entity as the actual data user without a legitimate arrangement.
- Collect bank data before consent and authorisation.
- Use sandbox data as proof of production eligibility.

Production eligibility is a release blocker until verified.

## 13.3 Provider adapter

Implement:

```text
apps/integrations/setu/
├── client.py
├── authentication.py
├── consent_service.py
├── session_service.py
├── webhook_handler.py
├── payload_parser.py
├── normalizer.py
├── error_mapping.py
└── tests/
```

Setu credentials must be stored in a secret manager or protected runtime environment.

Never place them in:
- React environment variables exposed to the browser.
- Git repositories.
- Source maps.
- Client-side configuration.
- Error messages.
- Logs.

## 13.4 Consent flow

1. User clicks Add Bank.
2. React calls Django.
3. Django creates a consent request.
4. Django stores the internal consent record.
5. Django returns the hosted consent URL.
6. React redirects the user.
7. User completes the provider consent journey.
8. Setu sends a consent status notification.
9. Django validates and records the notification.
10. Django reconciles status through the provider API when necessary.
11. The account is marked connected only after verified provider state.

## 13.5 Consent configuration

Initial intended data:
- Financial Information Type: `DEPOSIT`.
- Consent type: `TRANSACTIONS`.
- Historical data range: configurable.
- Consent duration: provider-approved.
- Fetch frequency: provider-approved.
- Purpose code: confirmed with Setu for this personal finance use case.

The exact purpose and consent configuration must be reviewed with Setu before production.

## 13.6 Data session flow

After approved consent:
1. Create a data session.
2. Persist provider session ID.
3. Wait for provider status notification.
4. Retrieve data when ready.
5. Parse and normalise.
6. Store eligible transactions.
7. Update sync status.

Setu's documentation describes consent, data-fetch and notification flows. Its data flow requires an approved consent before a data session is created. The session is subsequently retrieved when data is ready.

## 13.7 Auto-Fetch

Evaluate Setu Auto-Fetch for recurring consents.

If enabled and available for the production configuration:
- Setu manages periodic session creation and fetching.
- Django receives the resulting data and processes it.
- Successful fetches may be chargeable.

If unavailable or unsuitable:
- Django schedules session requests according to the consent and provider limits.

The implementation must support either configuration without changing the budgeting engine.

## 13.8 Sync frequency

Product target:
- Attempt periodic updates approximately every 2–3 hours where supported.
- Perform evening reconciliation.
- Retry transient failures.
- Show last successful sync.
- Show delayed or failed sync states.

This is a target, not a guaranteed bank SLA.

The actual frequency is subject to:
- Consent configuration.
- AA configuration.
- FIP support.
- Setu product limits.
- Bank data availability.

## 13.9 Webhook reliability

Setu's published notification documentation currently notes that webhook retries are not yet available.

Therefore:
- Store received events durably.
- Process asynchronously.
- Make event handling idempotent.
- Reconcile provider state through polling.
- Track incomplete sessions.
- Never assume a missing webhook means no provider event occurred.

## 13.10 Provider API versioning

Use one consistent Setu API product and version.

Do not mix versioned AA Gateway endpoints with newer unversioned endpoints, authentication formats or payload schemas.

The provider adapter must encapsulate the selected version.

---

# 14. Sync Orchestration and Reliability

## 14.1 Celery queues

Use separate queues:

```text
celery queues:

bank_sync
transaction_import
categorisation
budget_recalculation
notifications
scheduled_reports
maintenance
```

This prevents slow bank operations from blocking notifications or user-facing background tasks.

## 14.2 Scheduled jobs

| Job | Frequency / trigger |
|---|---|
| Bank sync eligibility check | Every 2–3 hours, subject to provider rules |
| Data session processing | Provider notification or reconciliation |
| Webhook reconciliation | Periodic |
| Transaction categorisation | After import |
| Allowance recalculation | After relevant ledger change |
| Daily summary | User-configured local time |
| Temporary boost expiry | At effective end time |
| Reservation expiry | According to reservation policy |
| Month-end carryover | Local month boundary |
| Subscription reconciliation | Billing-provider events and periodic checks |

## 14.3 Retry strategy

Transient errors:
- Network timeout.
- Temporary provider unavailability.
- Rate limiting.
- Database connection interruption.

Use exponential backoff with jitter and a maximum retry count.

Permanent errors:
- Revoked consent.
- Invalid consent.
- Unsupported account type.
- Invalid request configuration.

Do not endlessly retry permanent failures.

## 14.4 Idempotency

Every import and financial mutation must have an idempotency strategy.

Examples:
- Same webhook delivered twice.
- Same Celery task retried.
- Same manual expense submission repeated.
- User double-clicks Fund Trip.
- Month-end job runs twice.

Use:
- Idempotency keys.
- Database uniqueness constraints.
- Transactional updates.
- Event processing records.
- Explicit reversal entries.

---

# 15. Notification System

## 15.1 Channels

1. In-app notifications.
2. Web Push notifications.
3. Email for essential account/security communications.

## 15.2 Event types

| Event | Example |
|---|---|
| BANK_CONNECTED | Bank connected successfully |
| CONSENT_EXPIRED | Bank consent needs renewal |
| SYNC_COMPLETED | Transactions updated |
| SYNC_DELAYED | Bank data has not arrived |
| TRANSACTION_IMPORTED | New transactions imported |
| TRANSACTION_REVIEW | Category needs review |
| DAILY_SUMMARY | Daily spending summary ready |
| DAILY_LIMIT_WARNING | Daily allowance nearly used |
| MONTHLY_BUDGET_WARNING | Monthly budget threshold crossed |
| TRIP_BUDGET_WARNING | Trip budget threshold crossed |
| TRIP_COMPLETED | Trip settlement ready |

## 15.3 Notification grouping

Do not send one push for every imported transaction by default.

Group updates into a digest.

## 15.4 Daily summary

At the user's configured local time:
- Total daily spending.
- Remaining allowance.
- Carryover generated.
- Lifestyle spending.
- Fixed spending.
- Trip spending.
- Number of imported transactions.
- Last successful sync.
- Any incomplete sync warning.

The summary must disclose if bank data is incomplete.

## 15.5 Push delivery security

- Store push subscription data securely.
- Protect VAPID private keys.
- Validate subscription ownership.
- Remove expired subscriptions after provider errors.
- Do not place full financial details in lock-screen notifications by default.
- Allow users to configure notification detail level.

---

# 16. Security and Privacy Architecture

**Security is a launch requirement, not a future enhancement.**

## 16.1 Security objectives

Protect against:
- Unauthorised account access.
- Cross-user data access.
- Credential theft.
- Financial data leakage.
- Malicious API requests.
- Forged webhooks.
- Replay attacks.
- Duplicate financial mutations.
- Accidental data deletion.
- Privileged insider access.
- Dependency vulnerabilities.
- Backup exposure.
- Misconfigured cloud infrastructure.

## 16.2 Authentication

Use Django's established authentication mechanisms.

Requirements:
- Secure password hashing using Argon2id where supported.
- Email verification.
- Password reset with short-lived single-use tokens.
- Login rate limiting.
- Session invalidation on password change.
- Secure logout.
- Account recovery protections.
- MFA for privileged administrative accounts.
- Optional user MFA/passkeys in a later release.

For the first-party PWA, prefer secure server-managed sessions when the deployment can use a same-site origin.

Session cookie requirements:
- `HttpOnly`
- `Secure`
- Appropriate `SameSite`
- Restricted domain and path
- CSRF protection for unsafe requests

Do not store long-lived access or refresh tokens in `localStorage`.

If the deployment architecture requires token authentication, use short-lived access credentials and carefully protected refresh handling.

## 16.3 Authorisation

Every financial record must be checked against the authenticated user.

Example:

A request for:

`GET /api/v1/transactions/{transaction_id}/`

must return no information if the transaction does not belong to the authenticated user.

Never trust a user ID supplied by the frontend as proof of ownership.

Use:
- Queryset scoping.
- Object-level permissions.
- Service-layer ownership checks.
- Database constraints.
- Optional PostgreSQL row-level security as defence in depth.

## 16.4 Encryption in transit

- HTTPS only.
- TLS for browser-to-API communication.
- TLS for service-to-database communication where supported.
- TLS for external provider communication.
- HSTS in production.
- Secure cookie configuration.
- No mixed-content requests.

## 16.5 Encryption at rest

Use managed database encryption at rest.

For sensitive fields requiring application-level encryption:
- Use a managed key service such as AWS KMS.
- Use envelope encryption.
- Separate encryption keys from the database.
- Support key rotation.
- Restrict decryption permissions.
- Avoid custom cryptographic algorithms.

Do not invent a home-grown encryption scheme.

## 16.6 Secrets management

Secrets include:
- Django secret key.
- Database credentials.
- Redis credentials.
- Setu client credentials.
- VAPID private key.
- Email provider credentials.
- Billing provider credentials.
- Encryption key references.

Store them in a cloud secret manager or an equivalent managed secret store.

Local `.env` files are for development only and must never be committed.

## 16.7 Financial data minimisation

Store only the information needed to provide the product.

Requirements:
- Mask account numbers.
- Avoid storing full account identifiers unless required.
- Avoid retaining raw financial payloads indefinitely.
- Do not log complete transaction narrations.
- Do not expose provider identifiers unnecessarily.
- Restrict raw data access to ingestion services.
- Apply retention and deletion rules based on consent and applicable obligations.

Raw provider payloads should be processed in memory or stored only in a restricted, encrypted, short-retention staging area if operationally necessary.

## 16.8 Webhook security

Webhook endpoints must:
- Verify the provider's documented authentication/signature mechanism.
- Validate expected event types.
- Validate associated provider references.
- Reject malformed payloads.
- Protect against replay where the provider mechanism supports it.
- Persist event IDs or fingerprints.
- Process asynchronously.
- Return quickly after durable acceptance.
- Avoid trusting a browser redirect as evidence of consent approval.

If the provider does not support a particular signature or replay mechanism, use the strongest documented authentication method and reconcile event state through provider APIs.

## 16.9 API security

- Strict input validation.
- Request size limits.
- Rate limiting.
- Pagination limits.
- Query parameter validation.
- CORS allowlist.
- CSRF protection.
- Secure error responses.
- Request IDs.
- No stack traces in production.
- No mass assignment of protected fields.
- No user-controlled raw SQL.
- Safe file upload handling if exports/imports are added.

## 16.10 Browser security

Configure:
- Content Security Policy.
- HSTS.
- `X-Content-Type-Options`.
- Appropriate `Referrer-Policy`.
- `Permissions-Policy`.
- Frame restrictions.
- Secure cookie attributes.

The CSP must be tested against Mantine, fonts, charts, PWA resources and the hosted consent redirect journey.

## 16.11 Audit trail

Audit:
- Login and authentication security events.
- Consent creation and revocation.
- Bank connection changes.
- Budget changes.
- Allowance boosts.
- Trip funding.
- Transaction corrections.
- Account deletion requests.
- Administrative access.

Audit logs must not contain secrets or full financial payloads.

Ordinary application users must not be able to edit or delete audit records.

## 16.12 Data privacy and legal review

The product must be designed around:
- Purpose limitation.
- Consent and transparency.
- Data minimisation.
- Data accuracy.
- Retention limitation.
- Security safeguards.
- User rights and grievance handling.

The DPDP Act and DPDP Rules are relevant to the application's personal-data handling. The specific applicability, commencement provisions, notices, consent mechanism, retention obligations and user-rights workflows should be reviewed with qualified Indian privacy counsel before production.

Do not assume that an Account Aggregator consent automatically satisfies every separate privacy obligation of the application.

## 16.13 Backups and recovery

- Automated encrypted database backups.
- Point-in-time recovery where supported.
- Separate backup access controls.
- Backup retention policy.
- Restore testing.
- Documented disaster recovery procedure.
- No production secrets in backup files.
- Alerting on backup failures.

A backup is not considered reliable until restoration has been tested.

## 16.14 Administrative safety

- No shared admin accounts.
- MFA for staff.
- Least-privilege access.
- Restricted production shell access.
- Audited privileged actions.
- No unrestricted customer-data browsing for support.
- Temporary and approved access for sensitive investigations.
- Separate development, staging and production credentials.

---

# 17. API Design

All endpoints use:

`/api/v1/`

All financial APIs require authentication.

## 17.1 Authentication

```http
POST /api/v1/auth/register/
POST /api/v1/auth/login/
POST /api/v1/auth/logout/
POST /api/v1/auth/password/reset/
POST /api/v1/auth/password/reset/confirm/
POST /api/v1/auth/email/verify/
GET  /api/v1/users/me/
PATCH /api/v1/users/me/
```

## 17.2 Dashboard

```http
GET /api/v1/dashboard/today/
GET /api/v1/dashboard/month/
GET /api/v1/dashboard/summary/
```

## 17.3 Transactions

```http
GET    /api/v1/transactions/
POST   /api/v1/transactions/
GET    /api/v1/transactions/{id}/
PATCH  /api/v1/transactions/{id}/
POST   /api/v1/transactions/{id}/categorise/
POST   /api/v1/transactions/{id}/exclude/
POST   /api/v1/transactions/{id}/restore/
POST   /api/v1/transactions/{id}/link-trip/
```

## 17.4 Budgets

```http
GET    /api/v1/budgets/current/
POST   /api/v1/budgets/
PATCH  /api/v1/budgets/{id}/
GET    /api/v1/budgets/history/
GET    /api/v1/budgets/allocations/
POST   /api/v1/budgets/reallocate/
```

## 17.5 Allowances

```http
GET    /api/v1/allowances/today/
GET    /api/v1/allowances/calendar/
GET    /api/v1/allowances/ledger/
GET    /api/v1/allowances/carryover/
POST   /api/v1/allowances/overrides/
GET    /api/v1/allowances/overrides/
POST   /api/v1/allowances/overrides/{id}/cancel/
GET    /api/v1/allowances/policy/
PATCH  /api/v1/allowances/policy/
```

## 17.6 Trips

```http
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

## 17.7 Accounts and consents

```http
GET    /api/v1/accounts/
POST   /api/v1/accounts/connect/
GET    /api/v1/accounts/{id}/
POST   /api/v1/accounts/{id}/disconnect/
POST   /api/v1/accounts/{id}/sync/
GET    /api/v1/accounts/sync-status/

GET    /api/v1/consents/
GET    /api/v1/consents/{id}/
POST   /api/v1/consents/{id}/revoke/
```

## 17.8 Notifications

```http
GET    /api/v1/notifications/
POST   /api/v1/notifications/{id}/read/
POST   /api/v1/notifications/read-all/
POST   /api/v1/notifications/push-subscriptions/
DELETE /api/v1/notifications/push-subscriptions/{id}/
GET    /api/v1/notifications/preferences/
PATCH  /api/v1/notifications/preferences/
```

## 17.9 Analytics

```http
GET /api/v1/analytics/category-breakdown/
GET /api/v1/analytics/daily-spending/
GET /api/v1/analytics/weekly-spending/
GET /api/v1/analytics/monthly-comparison/
GET /api/v1/analytics/insights/
GET /api/v1/analytics/trips/
```

## 17.10 Provider webhook

```http
POST /api/v1/integrations/setu/webhook/
```

This endpoint is for Setu-to-Django communication, not a normal browser endpoint.

---

# 18. API Response Standards

Use consistent JSON structures.

Example dashboard response:

```json
{
  "date": "2026-11-30",
  "currency": "INR",
  "allowance": {
    "base": "2000.00",
    "carryover": "500.00",
    "boost": "0.00",
    "spent": "750.00",
    "reserved": "0.00",
    "available": "1750.00"
  },
  "bank_sync": {
    "status": "COMPLETED",
    "last_synced_at": "2026-11-30T14:30:00+05:30"
  }
}
```

All money values should be serialised as decimal strings.

Example error:

```json
{
  "error": {
    "code": "INSUFFICIENT_AVAILABLE_ALLOCATION",
    "message": "The requested funding exceeds the available allocation.",
    "request_id": "..."
  }
}
```

Do not expose stack traces, SQL errors or internal provider credentials.

Use consistent HTTP status codes:
- 200: Success.
- 201: Created.
- 202: Accepted for asynchronous processing.
- 400: Invalid request.
- 401: Unauthenticated.
- 403: Forbidden.
- 404: Not found.
- 409: Conflict or duplicate operation.
- 422: Valid request structure but business rule violation, if adopted consistently.
- 429: Rate limited.
- 500: Unexpected server error.

---

# 19. Frontend API Integration Strategy

## 19.1 Replace mock API implementations

The existing `src/api/client.ts` currently reads and writes Zustand state.

Replace it with a typed HTTP client.

Suggested structure:

```text
fe/src/api/
├── http.ts
├── auth.ts
├── dashboard.ts
├── transactions.ts
├── budgets.ts
├── allowances.ts
├── trips.ts
├── accounts.ts
├── notifications.ts
└── analytics.ts
```

## 19.2 Server state

Use TanStack Query for:
- Query caching.
- Loading states.
- Error handling.
- Query invalidation.
- Mutation lifecycle.
- Background refresh.

Zustand remains for temporary interface state.

## 19.3 Offline behaviour

The PWA may cache:
- Application shell.
- Static assets.
- Non-sensitive reference data.

Financial data caching must be deliberate.

Do not cache sensitive account details or transaction payloads in a broad service-worker cache by default.

If offline transaction entry is introduced:
- Store a local pending operation.
- Assign an idempotency key.
- Clearly mark it as unsynchronised.
- Submit it when connectivity returns.
- Reconcile the server response.
- Never present it as a confirmed bank transaction.

---

# 20. Security Testing and Quality Assurance

## 20.1 Testing technologies

| Technology | Purpose |
|---|---|
| pytest | Python unit and integration tests |
| pytest-django | Django testing |
| Factory Boy | Test data factories |
| Hypothesis | Property-based calculation tests |
| Ruff | Python linting and formatting |
| Bandit | Python security linting |
| pip-audit | Dependency vulnerability checks |
| Semgrep | Static application security checks |
| Gitleaks | Secret scanning |
| Trivy | Container and image vulnerability checks |
| Playwright | End-to-end frontend tests |
| OWASP ZAP | Dynamic application security testing |

## 20.2 Financial calculation tests

Must test:
- Daily allowance with no spending.
- Daily allowance with eligible spending.
- Carryover accumulation.
- Month-end carryover expiry.
- Trip carryover reservation.
- Additional boost.
- Reallocation boost.
- Overlapping boosts.
- Historical policy changes.
- Refunds.
- Reversals.
- Trip settlement.
- Reservations and releases.
- Late bank transactions.
- Different user timezones.

## 20.3 Security tests

Must test:
- User A cannot access User B's transactions.
- User A cannot access User B's trips.
- User A cannot fund User B's trip.
- Invalid authentication is rejected.
- CSRF protection works.
- Rate limits work.
- Webhook authentication is enforced.
- Replay events do not duplicate imports.
- User-controlled fields cannot change ownership.
- Sensitive values do not appear in logs.
- Secrets are not included in frontend bundles.
- Production error messages do not reveal internals.

## 20.4 Concurrency tests

Must test:
- Two simultaneous trip-funding requests.
- Two simultaneous boosts from the same allocation.
- Two imports of the same transaction.
- A refund arriving during budget recalculation.
- Month-end processing running twice.
- Two workers processing the same webhook event.

## 20.5 Financial invariants

The following must always hold:

1. A funding source cannot be allocated beyond its available amount.
2. A single transaction cannot be counted twice in the same budget calculation.
3. A reservation is not simultaneously counted as both a reservation and a completed expense.
4. A trip-funded expense cannot reduce the daily allowance twice.
5. Reallocation debits and credits must balance.
6. Historical ledger records must remain traceable.
7. Expired carryover cannot become available again through duplicate task execution.
8. A user cannot affect another user's financial balances.
9. Currency must be explicit for every monetary amount.
10. The displayed available balance must reconcile to its underlying ledger movements.

---

# 21. Infrastructure and Environments

## 21.1 Development

```text
Daily/
├── fe/
├── be/
├── docker-compose.yml
├── .env.example
└── README.md
```

Docker Compose services:
- Django.
- PostgreSQL.
- Redis.
- Celery worker.
- Celery Beat.

## 21.2 Staging

Staging should use:
- Separate database.
- Separate Redis.
- Separate Setu sandbox credentials.
- Separate push keys.
- Separate email credentials.
- Synthetic or sandbox financial data.
- Restricted access.

Never copy real customer bank data into staging for convenience.

## 21.3 Production

Recommended:
- Managed PostgreSQL.
- Managed Redis.
- Application container service.
- Separate Celery worker deployment.
- Single controlled scheduler.
- Managed secrets.
- Encrypted object storage where necessary.
- WAF and TLS termination.
- Centralised monitoring.
- Automated backups.

AWS is a reasonable hosting option, but the exact service choices should be finalised based on cost, operational requirements and security review.

Possible AWS mapping:

| AWS service | Purpose |
|---|---|
| ECS Fargate | Django and Celery containers |
| RDS PostgreSQL | Primary database |
| ElastiCache Redis | Celery broker/cache |
| Secrets Manager | API credentials and secrets |
| KMS | Encryption key management |
| S3 | Restricted export or temporary artefact storage |
| CloudWatch | Logs and infrastructure metrics |
| WAF | Edge request protection |
| CloudFront | Static frontend delivery, if appropriate |

These are proposed deployment services, not prerequisites for local development.

## 21.4 Network separation

Where supported:
- Database is private.
- Redis is private.
- Only the application ingress is public.
- Workers access only the services they need.
- Admin access is restricted.
- No public database port.
- No public Redis port.

---

# 22. Monetisation and Subscription Readiness

The backend should support paid plans without making subscription billing a dependency of core budgeting calculations.

## 22.1 Suggested product tiers

### Free
- Manual expense tracking.
- Daily allowance.
- Basic monthly budget.
- Basic category breakdown.
- Basic transaction history.

### Plus
- Bank synchronisation, when available.
- Multiple linked accounts.
- Carryover.
- Trip budgets.
- Temporary allowance boosts.
- Custom merchant rules.
- More detailed insights.

### Premium
- Advanced analytics.
- Multiple budget profiles.
- Advanced exports.
- Custom spending rules.
- Additional planning and reporting tools.

These are proposed packaging options, not final pricing.

## 22.2 Billing provider

Evaluate Razorpay Subscriptions or another appropriate Indian billing provider.

Keep billing logic behind a provider adapter.

The backend must:
- Verify billing webhooks.
- Track subscription status.
- Maintain entitlement records.
- Handle cancellations and failed renewals.
- Reconcile billing-provider status.
- Never grant premium access merely because the frontend displays a payment-success screen.

## 22.3 Entitlements

Examples:

```text
bank_connections_limit
transaction_history_months
advanced_analytics
trip_budgeting
custom_categories
export_enabled
advanced_rules
```

Enforce entitlements on the backend, not only in React.

---

# 23. Non-Functional Requirements

## 23.1 Performance

Initial engineering targets:
- Normal dashboard API: p95 under 500 ms under expected early-stage load.
- Transaction list: p95 under 700 ms with pagination and appropriate indexes.
- Financial import: asynchronous.
- Webhook response: fast durable acknowledgement.
- Daily summary generation: asynchronous.
- Analytics: pre-aggregated or cached where needed.

These are engineering targets, not measured current performance guarantees.

## 23.2 Reliability

- Financial mutations are transactional.
- Background jobs are idempotent.
- Webhooks are durably recorded.
- Failed syncs are visible.
- Notifications do not affect financial records.
- Database backups are automated.
- Recovery procedures are tested.

## 23.3 Scalability

Start with a modular monolith.

Scale:
- Django API instances horizontally.
- Celery workers independently by queue.
- PostgreSQL with appropriate indexes and connection pooling.
- Redis according to queue/cache usage.
- Analytics separately if workload requires it.

Do not introduce microservices until measured bottlenecks justify them.

## 23.4 Maintainability

- Typed API contracts.
- Documented domain services.
- Consistent naming.
- Automated tests.
- Code review.
- Database migration review.
- Structured logging.
- Version-controlled infrastructure configuration.

---

# 24. Development Phases and Deliverables

## Phase 0 — Repository and API contract finalisation

Tasks:
- Confirm frontend routes and state.
- Confirm backend response contracts.
- Finalise transaction types.
- Finalise category and budget groups.
- Finalise allowance calculation rules.
- Create API schema.
- Create backend project skeleton.

Deliverables:
- Backend architecture.
- API contract.
- Database relationship diagram.
- Security baseline.

## Phase 1 — Secure Django foundation

Tasks:
- Django project.
- PostgreSQL.
- Docker Compose.
- Authentication.
- User profile.
- Preferences.
- DRF.
- OpenAPI documentation.
- Error handling.
- Audit foundation.
- CI pipeline.
- Security checks.

Deliverable:
A secure backend foundation with authenticated users and database migrations.

## Phase 2 — Transactions and budgets

Tasks:
- Categories.
- Manual transactions.
- Transaction list.
- Monthly budgets.
- Budget allocations.
- Lifestyle and fixed expense tracking.
- Refund and correction logic.
- Dashboard summary APIs.

Deliverable:
The existing frontend can use real backend records without mock transactions.

## Phase 3 — Allowance engine

Tasks:
- Daily allowance.
- Monthly carryover.
- Allowance ledger.
- Effective-dated policies.
- Boosts.
- Reallocation.
- Reservations.
- Month-end expiry.
- Calculation tests.

Deliverable:
A tested and auditable daily allowance system.

## Phase 4 — Trip engine

Tasks:
- Trip CRUD.
- Mixed funding.
- Future allowance reallocation.
- Carryover reservation.
- Additional trip budget.
- Trip transactions.
- Trip reservations.
- Settlement.
- Late transaction reconciliation.

Deliverable:
A complete trip budgeting engine connected to the existing Trip Mode UI.

## Phase 5 — Bank integration sandbox

Tasks:
- Setu Bridge configuration.
- Provider API client.
- Consent initiation.
- Consent status handling.
- Data sessions.
- Webhooks.
- Payload normalisation.
- Transaction deduplication.
- Sync status APIs.

Deliverable:
Working sandbox integration using test financial data.

## Phase 6 — Automatic syncing and notifications

Tasks:
- Celery.
- Redis.
- Scheduled jobs.
- Reconciliation.
- Retry handling.
- In-app notifications.
- Web Push.
- Daily summary.
- Sync alerts.

Deliverable:
Automatic background processing and user notifications.

## Phase 7 — Analytics and subscriptions

Tasks:
- Analytics APIs.
- Spending insights.
- Trip analytics.
- Exports.
- Subscription model.
- Entitlements.
- Billing integration.

Deliverable:
Commercially structured application.

## Phase 8 — Production security and release

Tasks:
- Production FIU eligibility confirmation.
- Provider production approval.
- Security review.
- Privacy/legal review.
- Penetration testing.
- Restore testing.
- Monitoring.
- Production bank validation.
- Controlled rollout.

Deliverable:
A production release only after all security and compliance gates pass.

---

# 25. Definition of Done

The backend is not considered complete merely because endpoints return data.

It must meet all of the following.

## Product
- A user can create and manage their budgets.
- Daily allowance is calculated consistently.
- Monthly carryover works correctly.
- Boosts are effective-dated.
- Reallocation is balanced.
- Trips can combine funding sources.
- Trip spending is not double-counted.
- Manual expenses work.
- Imported transactions work.
- User corrections are preserved.
- Analytics reconcile to the underlying transactions.

## Banking
- Consent is created through the provider.
- Provider status is verified.
- Data sessions are tracked.
- Imports are deduplicated.
- Revoked consent stops new retrieval.
- Sync failures are visible.
- Missing notifications can be reconciled.
- Production eligibility is verified before launch.

## Security
- Users cannot access other users' records.
- Sensitive data is encrypted appropriately.
- Secrets are protected.
- Webhooks are authenticated.
- Financial operations are idempotent.
- Audit events are retained.
- Backups are encrypted.
- Restoration has been tested.
- Security scans pass.
- No critical or high-severity unresolved vulnerability remains without an explicitly approved mitigation.

## Operations
- Monitoring works.
- Failed jobs alert operators.
- Database migrations are reviewed.
- Production configuration is separate from staging.
- Incident response and recovery procedures are documented.

---

# 26. Explicit Out-of-Scope Items for v1

Do not implement these as part of the initial backend:

- Payment initiation.
- UPI transfers.
- Bank account balance movement.
- Card issuance.
- Lending.
- Investment execution.
- Credit scoring.
- Direct PhonePe or Google Pay app scraping.
- Family accounts.
- Joint budgets.
- AI financial advice.
- Complex multi-currency conversion.

These can be evaluated separately after the core product is reliable.

---

# 27. Final Technical Decisions

| Area | Decision |
|---|---|
| Architecture | Modular monolith |
| Language | Python |
| Backend framework | Django |
| API | Django REST Framework |
| Database | PostgreSQL |
| ORM | Django ORM |
| Background jobs | Celery |
| Broker/cache | Redis |
| Scheduler | Celery Beat |
| API documentation | OpenAPI / drf-spectacular |
| Filtering | django-filter |
| Frontend | Existing React + TypeScript |
| Frontend server-state cache | TanStack Query, proposed addition |
| Authentication | Secure Django session approach for first-party PWA |
| Bank integration | Setu AA adapter, subject to eligibility |
| Push | Web Push |
| Deployment | Docker |
| CI/CD | GitHub Actions |
| Error monitoring | Sentry or equivalent |
| Observability | Structured logs and metrics |
| Testing | pytest, Hypothesis, Playwright |
| Security scanning | Bandit, pip-audit, Semgrep, Gitleaks, Trivy |
| Subscription | Provider adapter; evaluate Razorpay |

---

# 28. Final Product and Engineering Direction

Daily should be built around four strong backend foundations:

1. **Transaction engine:** Reliable, deduplicated, categorised financial records.
2. **Allowance engine:** A transparent ledger that calculates daily spending capacity.
3. **Trip engine:** Independent budgets with mixed funding and correct settlement.
4. **Integration engine:** Secure, consent-based bank data retrieval and dependable background processing.

The rest of the application — analytics, notifications, subscriptions and premium features — should build on these foundations.

The most important engineering rule is:

**Never allow a financial balance to exist without an explainable source.**

Every amount available to spend must be traceable to an allocation, carryover, boost or release. Every amount spent must be traceable to a transaction or adjustment. Every trip allocation must be traceable to its funding source.

This is the foundation that makes Daily reliable enough to be used as a real personal finance product rather than a demonstration expense tracker.