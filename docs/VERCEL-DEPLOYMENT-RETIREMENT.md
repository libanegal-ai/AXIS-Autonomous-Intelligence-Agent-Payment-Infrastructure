# Vercel Deployment Retirement and Risk Record

**Decision:** Render only. Vercel is not an approved hosting or deployment target for AION X.

## Verified account state — 31 December 2026

Two Vercel Hobby projects are Git-linked to this repository:

| Project | Framework | Latest observed deployment | Git branch | Target |
|---|---|---|---|---|
| `aionx-pr19-migration-validation` | Not detected | READY | `submission/full-orbit-final-ready` | None |
| `aion-x-stellar-demo` | Vite | READY | `submission/full-orbit-final-ready` | None |

Both projects have generated Vercel deployment URLs. The observed deployments were not marked as production or preview targets. Their presence still creates a risk of confusing judges and maintainers about the canonical live application.

## Risk and containment

- **Duplicate hosting risk:** historical Vercel projects remain linked to the Git repository.
- **Wrong-link risk:** the GitHub repository metadata homepage was observed pointing at a Vercel URL, while the README and Render deployment record identify Render as canonical.
- **Build divergence risk:** a Vercel build can succeed independently of the Render services and does not establish that the Render API, database or wallet workflow is healthy.
- **Plan limitation:** Vercel rejected the attempt to set a project-level deployment policy because the account is on Hobby; that policy requires Pro or Enterprise.
- **Repository guard:** `.github/workflows/render-only-hosting-guard.yml` rejects Vercel project config, Vercel deploy actions/commands, and missing Render smoke-test configuration.
- **No destructive changes:** this repository change does not delete Vercel projects, Render services, PostgreSQL data, GitHub branches or deployment evidence.

## Required account-level cleanup

A repository commit cannot disconnect an already-created external Vercel Git integration. An account administrator must open each of the two Vercel projects, inspect its Git settings, and disconnect the Git repository. Delete the Vercel projects only after confirming that their domains, deployment history and environment variables are no longer needed.

Do not upgrade the Hobby plan merely to apply deployment policies. The supported path is to disconnect the two historical projects from Git and keep Render as the only active deployment platform.

## Canonical Render endpoints

- Demo: https://aion-x-full-orbit-demo.onrender.com
- API: https://aion-x-api-knbr.onrender.com
- Health: https://aion-x-api-knbr.onrender.com/v1/health

See [Render Hosting & Deployment](RENDER-HOSTING-DEPLOYMENT.md) for the service IDs, branch/root configuration, environment requirements and release gates.
