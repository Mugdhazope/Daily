# External API keys and secrets (not integrated yet)

This document lists third-party credentials Daily will need in later milestones.
**Do not put real secrets in this repository.** Configure them via environment
variables, Docker env files under `.envs/` (gitignored patterns), or a secrets
manager.

Milestone 2 intentionally ships **without** wiring any of these providers.

| Provider / secret | Purpose | Env var placeholder | Owning milestone | Where to configure |
|---|---|---|---|---|
| Setu AA client ID | Account Aggregator API identity | `SETU_CLIENT_ID` | 5 | `.envs/.production/.django` / secrets manager |
| Setu AA client secret | Account Aggregator API auth | `SETU_CLIENT_SECRET` | 5 | secrets manager only |
| Setu product instance ID | AA product / consent config | `SETU_PRODUCT_INSTANCE_ID` | 5 | `.envs/.production/.django` |
| Setu webhook secret / signature key | Verify webhook authenticity | `SETU_WEBHOOK_SECRET` | 5 | secrets manager only |
| Setu base URL (sandbox/prod) | AA API host | `SETU_API_BASE_URL` | 5 | env per environment |
| Mailgun API key | Transactional email (Anymail) | `MAILGUN_API_KEY` | 1 (prod email) | existing Cookiecutter production env |
| Mailgun sender domain | From-address domain | `MAILGUN_SENDER_DOMAIN` | 1 (prod email) | production env |
| AWS access key | S3 media/static (production) | `DJANGO_AWS_ACCESS_KEY_ID` | infra | production env |
| AWS secret key | S3 credentials | `DJANGO_AWS_SECRET_ACCESS_KEY` | infra | secrets manager |
| AWS storage bucket | Media/static bucket name | `DJANGO_AWS_STORAGE_BUCKET_NAME` | infra | production env |
| Sentry DSN | Error monitoring | `SENTRY_DSN` | ops | production env |
| Redis URL | Celery broker / cache | `REDIS_URL` | 6 | compose / production env |
| Future billing provider keys | Subscriptions / entitlements | `BILLING_API_KEY` (TBD) | 7 | secrets manager |

## Rules

1. Never commit `.env`, production credentials, bank payloads, or webhook signing secrets.
2. Local development uses console email and Docker Compose Postgres/Redis — no Setu keys required for Milestones 1–4.
3. Integrate and rotate external keys only after the related milestone’s APIs and tests are complete.
4. Prefer a managed secrets store in production over plaintext env files on disk.

## Related existing settings

Cookiecutter already reads production secrets such as `DJANGO_SECRET_KEY`,
`DJANGO_AWS_*`, and Mailgun/Anymail settings from the environment. Extend that
pattern for Setu rather than introducing a second secrets mechanism.
