# Symora Health Security Policy

## Reporting Security Vulnerabilities

We take the security of Protected Health Information (PHI) and clinical telemetry seriously. If you identify a potential security vulnerability within Symora, please do not file a public GitHub issue.

Instead, please send a responsible disclosure report to the development team with:
- Summary of the vulnerability vector (e.g. BOLA/IDOR, auth bypass, rate limit violation)
- Detailed reproduction steps or proof-of-concept payload
- Impact assessment on tenant isolation and data confidentiality

## Supported Versions

| Version | Supported | Security Patch Policy |
| :--- | :---: | :--- |
| 1.x (main branch) | :white_check_mark: | Active vulnerability remediation and security updates |
| < 1.0 | :x: | Unsupported legacy builds |

## Security Architecture Highlights

Symora implements defense-in-depth across the application lifecycle:
- **Tenant Isolation:** Multi-tier identity verification gating all patient and symptom access.
- **Database Row Level Security (RLS):** Default-deny policies across all PostgreSQL tables (`patients`, `symptoms`, `medications`, `symptom_updates`, `reminders`).
- **Private Self-Hosted ASR:** Speech recognition executes on local host infrastructure with zero cloud audio egress.
- **Audio Guardrails:** Magic byte container verification and strict duration bounds (90 seconds).
- **Transport Security:** Strict security headers (`HSTS`, `CSP`, `X-Content-Type-Options`, `X-Frame-Options`).
