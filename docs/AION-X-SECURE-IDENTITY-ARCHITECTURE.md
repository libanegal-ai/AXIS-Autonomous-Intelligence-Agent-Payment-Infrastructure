# AION X — Secure Identity & Organisation Architecture

**Workstream:** Phase 1.1  
**Status:** Proposed implementation specification — subject to engineering review and security testing

## 1. Security objectives

- Establish verified human identity before protected API access.
- Require explicit organisation membership and role authorization for every tenant-scoped operation.
- Protect credentials, sessions, recovery flows and MFA factors.
- Keep AI agent permissions separate from human permissions.
- Record security events without logging secrets.

This is a design baseline, not evidence of implementation or certification.

## 2. Identity model

- User: human principal.
- Organization: tenant boundary.
- Membership: organisation-scoped role assignment.
- Agent: non-human principal, paused by default.
- AgentPermission: narrowly scoped machine permission; never grants human privileges.

Every protected request must resolve an active principal and organisation context. Missing, suspended or revoked identity state is denied.

## 3. Authentication baseline

### Passwords
- Use a maintained Argon2id implementation with reviewed parameters.
- Never store plaintext or reversibly encrypted passwords.
- Apply throttling, generic failure messages and abuse monitoring.
- Password-reset tokens must be random, single-use, short-lived and stored as hashes.
- Do not reveal whether an email is registered during login or recovery.

### Sessions
- Prefer opaque, high-entropy server-side browser sessions.
- Store only a hash of the session secret.
- Cookies must be HttpOnly, Secure in production and use an explicit SameSite policy.
- Apply CSRF protection to cookie-authenticated state-changing requests.
- Rotate session identifiers after login, privilege changes and MFA completion.
- Revoke sessions on logout, password reset, suspension and sensitive credential changes.
- Enforce idle and absolute expiry; deployment policy must set exact durations.
- Never place tokens in URLs or logs.

### Multi-factor authentication
- Support TOTP with encrypted shared secrets and one-time recovery codes stored as hashes.
- Require fresh password verification and, when MFA is enabled, a fresh TOTP or unused recovery code for security-sensitive MFA changes.
- After MFA activation or replacement, revoke other active sessions and require reauthentication; rotate or reauthenticate the activating session.
- Rate-limit attempts and prevent recovery-code reuse.
- Enrolment is complete only after proof of possession.

## 4. Authorization and tenant isolation

- Enforce controls in server-side guards and service-layer checks, never only in the frontend.
- Resolve organisation membership from trusted server-side identity state, not a client-supplied organisation ID alone.
- Scope every read and write by the authorised organisation.
- Deny by default.
- OWNER, ADMIN, OPERATOR and VIEWER are organisation roles, not global roles.
- Cross-tenant object references must return a non-disclosing denial/not-found response.
- PostgreSQL row-level security may provide defence in depth, not replace application authorization.
- Test horizontal and vertical privilege escalation, guessed UUIDs and nested resource relationships.

## 5. Agent authorization boundary

- Agents remain PAUSED until an authorised human activates them.
- Agent credentials are distinct from human sessions.
- Permissions are constrained by organisation, resource, action and policy.
- Attribute actions to the agent and relevant human approver.
- No model or agent process receives unrestricted private-key access.
- High-risk financial actions require independent policy evaluation and configured human approval.

## 6. Audit and privacy

Record login outcomes, logout, MFA enrolment/removal, recovery, session revocation, membership/role changes, agent activation/revocation and denied cross-tenant access.

Audit records should include actor, organisation, action, resource reference, timestamp, outcome and correlation ID. Never record passwords, raw session IDs, TOTP seeds, recovery codes, private keys or authentication headers.

## 7. Required API controls

- Global authentication guard with explicit allowlist for health and carefully scoped public endpoints.
- Organisation membership guard and role/policy authorization guard.
- DTO validation and strict input schemas.
- Rate limits on login, MFA, recovery and invitation endpoints.
- TLS, security headers, CORS allowlist and CSRF protection where cookie sessions are used.
- Centralized errors that do not leak internal state.

## 8. Acceptance criteria

1. Unauthenticated requests cannot access protected endpoints.
2. Suspended users and revoked sessions are denied.
3. Changing IDs cannot expose another organisation's resources.
4. VIEWER cannot perform OPERATOR, ADMIN or OWNER actions.
5. Agent permissions cannot be used as human permissions.
6. Recovery codes are single-use and never logged.
7. Password reset invalidates relevant sessions.
8. Sensitive MFA changes require reauthentication and revoke other sessions.
9. Security-sensitive changes produce audit events.
10. Tests cover authentication, authorization, tenant isolation and abuse controls.

## 9. Release gate

No production authentication release until migrations, automated tests, dependency review, secret-handling review, threat modelling and independent security testing are complete. This architecture is not a regulatory, custody or security certification.
