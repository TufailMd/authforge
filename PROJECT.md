# AuthForge - Project Master Document

## 1. Project Overview

### Project name

AuthForge

### Project description

AuthForge is a small Node.js authentication backend built with Express 5, MongoDB/Mongoose, and JSON Web Tokens. It currently provides user registration, access-token issuance, refresh-token issuance through an HTTP-only cookie, user lookup from an access token, and access-token renewal from a refresh token.

The repository is at an early backend-prototype stage. Registration has Phase 1 password and validation hardening, but login and production refresh-token lifecycle features remain unimplemented.

### Main objectives

- Provide a working Express and MongoDB authentication foundation.
- Support registration and JWT-based access to authenticated user data.
- Keep password storage and token handling secure as the project evolves.
- Add interview-relevant authentication capabilities incrementally without unnecessary infrastructure.

### Problems it solves

- Persists basic user accounts in MongoDB.
- Supports issuance of short-lived access tokens.
- Returns the authenticated user's public profile through `GET /api/auth/get-me`.
- Stores a refresh token in an HTTP-only cookie and exposes an endpoint to issue a new access token.

### Target users

- Developers learning or demonstrating Node.js authentication patterns.
- A small application or prototype that needs basic registration and JWT access.
- Interview and portfolio reviewers evaluating backend engineering practices.

## 2. Current Technology Stack

| Area | Technology | Evidence |
|---|---|---|
| Runtime | Node.js | ES module project (`"type": "module"`), Node-style application code |
| Web framework | Express 5 | `express` dependency and Express app/router usage |
| Database | MongoDB | Mongoose connection in `src/config/database.js` |
| ODM | Mongoose 9 | `mongoose.Schema` and `mongoose.model` usage |
| Authentication | JWT | `jsonwebtoken` usage for access and refresh tokens |
| Password hashing | Argon2id | Reusable `argon2.hash`/`argon2.verify` utilities in `src/utils/password.js` |
| Configuration | dotenv | Environment variables loaded in `src/config/config.js` |
| Cookies | cookie-parser | Global middleware and `req.cookies.refreshToken` usage |
| Logging | Morgan | Development request logging via `morgan("dev")` |
| Testing | Node test runner, Supertest, MongoDB Memory Server | `npm test` runs password and registration tests |

The project does not currently use Redis, Zod, a validation library, Docker, or CI/CD.

## 3. Existing Architecture

The application follows a compact MVC-style structure:

```text
Client
  |
  v
Express app (src/app.js)
  |
  +-- express.json()
  +-- morgan("dev")
  +-- cookie-parser
  |
  v
/api/auth router (src/routes/auth.routes.js)
  |
  v
auth controller (src/controllers/auth.controller.js)
  |
  +-- Mongoose user model
  +-- JWT signing and verification
  +-- Argon2id password hashing utilities
```

### Important components

- `server.js` starts the database connection and listens on port `3000`.
- `src/app.js` creates the Express app, applies global middleware, and mounts `/api/auth`.
- `src/config/config.js` loads `.env` and requires `MONGO_URI` and `JWT_SECRET`.
- `src/config/database.js` connects Mongoose to MongoDB.
- `src/models/user.model.js` defines the basic `users` collection schema.
- `src/routes/auth.routes.js` declares registration, get-me, and refresh-token routes.
- `src/controllers/auth.controller.js` contains registration and token-related controller logic.

The project now has focused utility and middleware modules plus Node test files, but it has no separate service/repository abstraction.

### Registration flow

1. `POST /api/auth/register` receives `username`, `email`, and `password`.
2. The controller searches for an existing user by either field.
3. Input is validated and email/username are normalized.
4. If a match is found, it sends HTTP `409` and stops the request.
5. The password is hashed with Argon2id.
6. The controller attempts to create a Mongoose user.
7. MongoDB duplicate-key races are handled as HTTP `409` by the error middleware.
8. It signs access and refresh JWTs with the same `JWT_SECRET`.
9. The refresh token is placed in an HTTP-only, secure, same-site-strict cookie.
10. The response contains the public username/email fields and access token.

### Get-me flow

1. The client sends `Authorization: Bearer <token>`.
2. The controller extracts the second space-separated value.
3. It verifies the JWT with `JWT_SECRET`.
4. It loads the user with `findById`.
5. It returns only `username` and `email` in the explicit response object.

JWT verification and database errors are passed to the centralized error handler for consistent responses.

### Refresh flow

1. The controller reads `refreshToken` from `req.cookies`.
2. It verifies the token with `JWT_SECRET`.
3. It signs a 15-minute access token.
4. It signs a replacement refresh token with a seven-day lifetime.
5. It overwrites the HTTP-only cookie and returns the access token.

There is no persisted refresh-token record, reuse detection, family tracking, revocation, logout, or rotation event audit.

## 4. Current Folder Structure

```text
authforge/
|-- package.json
|-- package-lock.json
|-- server.js
|-- src/
|   |-- app.js
|   |-- config/
|   |   |-- config.js
|   |   `-- database.js
|   |-- controllers/
|   |   `-- auth.controller.js
|   |-- middleware/
|   |   `-- error.middleware.js
|   |-- models/
|   |   `-- user.model.js
|   |-- routes/
|   |   `-- auth.routes.js
|   `-- utils/
|       |-- password.js
|       `-- registration.js
|-- test/
|   |-- password.test.js
|   `-- registration.test.js
|-- .gitignore
`-- PROJECT.md
```

### Important file responsibilities

- `package.json`: defines ES modules and the Express/Mongoose/JWT runtime dependencies.
- `server.js`: application entry point.
- `src/app.js`: middleware setup and route mounting.
- `src/config/config.js`: environment validation and exported configuration.
- `src/config/database.js`: MongoDB connection.
- `src/models/user.model.js`: user persistence schema.
- `src/controllers/auth.controller.js`: registration and JWT flows.
- `src/routes/auth.routes.js`: auth route declarations.

## 5. Existing Features

### Implemented with source verification

- Express 5 application setup.
- Global JSON request parsing.
- Global cookie parsing.
- Development HTTP request logging.
- MongoDB connection through Mongoose.
- Mongoose `users` schema with username, email, and password fields.
- MongoDB unique indexes declared on username and email.
- Registration route and controller.
- Pre-create username-or-email duplicate lookup.
- Argon2id password hashing before persistence.
- Registration validation and email/username normalization.
- Generic MongoDB duplicate-key conflict handling.
- Password/verification utility tests and registration integration tests.
- Access JWT issuance after registration.
- Refresh JWT issuance after registration.
- HTTP-only refresh-token cookie.
- Secure and same-site-strict refresh-token cookie attributes.
- Get-me route protected by a bearer JWT supplied in the Authorization header.
- Refresh-route bearer-cookie flow.
- Explicit public-field responses for user profile data.

### Not genuinely implemented

- Login is not implemented. There is no password verification or login route.
- Password verification is reusable, but login does not yet exist.
- Refresh-token rotation/reuse detection is not implemented.
- Authorization middleware and role checks are not implemented.
- Email verification is not implemented.
- Password reset is not implemented.
- Logout and server-side revocation are not implemented.
- Account sessions/device management is not implemented.
- Login is not implemented, so password verification is utility-only.
- Automated Phase 1 tests exist; broader authentication test coverage does not.

## 6. Feature Audit

| Feature | Current Status | Issues | Recommendation |
|---|---|---|---|
| Express/MongoDB setup | Implemented | Database startup errors are not handled as an application lifecycle | Preserve stack; improve startup and shutdown handling |
| User model | Partially Implemented | No timestamps, normalization, password policies, or secure schema options; password stored directly | Add normalization and strong password hashing; add timestamps and necessary indexes |
| Registration | Implemented for Phase 1 | No login flow or refresh lifecycle is part of this status | Keep current validation and duplicate behavior; extend tests when later flows are added |
| Password hashing | Implemented | Argon2id hashing with a random salt is used by registration | Keep the reusable utility and integrate it into login in a later phase |
| Password verification | Partially Implemented | Reusable verification utility exists, but no login flow uses it | Integrate password verification when login is implemented |
| Access JWT | Partially Implemented | Shared signing secret, no issuer/audience configuration, no auth middleware | Keep short-lived JWTs and centralize signing/verification |
| Refresh JWT | Partially Implemented | Stateless and not persisted or revocable; no reuse detection | Redesign with persisted refresh records only after core validation work |
| Refresh endpoint | Partially Implemented | Issues replacement token but does not revoke or track state | Convert to real rotation with reuse detection in a later phase |
| HTTP-only cookie | Partially Implemented | HttpOnly, secure, sameSite are set; no explicit cookie `path` and no production environment distinction | Preserve settings and test cookie behavior across environments |
| Get-me endpoint | Partially Implemented | No auth middleware or centralized JWT error handling | Extract bearer-token verification into middleware |
| Login | Not Implemented | No route or password verification | Do not prioritize until password storage is corrected |
| Logout | Not Implemented | Cookie cannot be invalidated server-side because refresh state is absent | Implement after refresh persistence |
| Email verification | Not Implemented | No email field verification or verification token state | Add after core auth flows are stable |
| Forgot/reset password | Not Implemented | No reset token state or email delivery | Add after login and logout are complete |
| RBAC | Not Implemented | User model has no role and no authorization middleware | Add only if the target application requires roles |
| Input validation | Implemented for Phase 1 | Password, username, and email registration fields are validated; no general request-validation framework exists | Preserve focused validation; add shared validation only if later routes require it |
| Centralized error handling | Implemented for auth flows | The global handler covers auth controllers and Mongoose/JSON/JWT errors; startup and broader application handling remain limited | Extend the handler only as later routes require |
| Rate limiting | Not Implemented | Registration and future login/refresh endpoints have no throttling | Add to login and refresh after route behavior is established |
| Audit/security logging | Not Implemented | No structured security event records | Start with non-sensitive application logs and later add persistent audit events |
| Automated testing | Implemented for Phase 1 | Password and registration tests use Node test runner, Supertest, and MongoDB Memory Server | Extend tests to login, JWT, and refresh flows in later phases |
| Docker | Not Implemented | No container or Compose configuration | Add later if deployment and reproducibility need it |
| CI/CD | Not Implemented | No workflow files | Add after tests exist and are reliable |

## 7. Security Audit

### Verified weaknesses

#### Password security

- Resolved in Phase 1: registration now stores Argon2id password hashes.
- Resolved in Phase 1: registration validates a 12-128 character password.
- The password field is excluded from normal Mongoose queries and JSON serialization.

#### Registration race and response handling

- Resolved in Phase 1: the duplicate-user branch returns before password hashing or insertion.
- Resolved in Phase 1: MongoDB duplicate-key errors are mapped to a generic `409` response.
- Resolved in Phase 1: request input is normalized and validated before database lookup.
- Resolved in Phase 1: registration, Mongoose validation, JWT, and database errors use the Express error handler.

#### Refresh-token security

- Refresh tokens are signed JWTs but are not persisted or revoked.
- Refreshing returns a new refresh token without invalidating or tracking the old token.
- There is no reuse detection or token-family identifier.
- Logout does not exist, so a stolen refresh token cannot be revoked server-side.
- The refresh endpoint is not protected with separate middleware or centralized verification.

#### JWT security

- Access and refresh tokens use the same `JWT_SECRET`.
- No issuer or audience claim is configured.
- JWT verification does not distinguish access-token purpose from refresh-token purpose.
- Secret presence is validated, but no startup policy checks secret strength.
- Get-me and refresh verification are inside controllers rather than reusable middleware.
- Invalid or expired JWTs are not caught and converted to consistent `401` responses.

#### Cookie security

- The refresh cookie is `httpOnly`, `secure`, and `sameSite: "strict"` on registration and refresh.
- `secure: true` can make testing or local HTTP access inconvenient, and deployment behavior should be environment-aware.
- A `path` is not explicitly configured.
- The cookie is not cleared by any logout flow.
- Cookie expiration is set with `maxAge` but server-side persistence is absent.

#### Missing authorization and abuse controls

- No auth middleware is shared across protected routes.
- No role model or role authorization exists.
- Registration and future login/refresh routes have no rate limiting.
- No brute-force, lockout, or abuse metrics are implemented.

#### Error and configuration handling

- Resolved for registration/auth controllers: database and JWT exceptions are passed to the centralized Express error handler.
- Remaining limitation: application startup and shutdown do not await or handle the database connection lifecycle.
- `server.js` starts the listener without awaiting a successful database connection or handling connection failure.
- Environment values are loaded with dotenv but no schema or startup configuration test is used.
- The `.env` file should remain excluded from source control, as currently defined in `.gitignore`.

### Potential risks requiring verification

- Whether MongoDB unique indexes exist in deployed databases must be checked; declaring `unique` in a Mongoose schema and relying on it for a live deployment may require index synchronization/verification.
- Mongoose 9 behavior for the schema configuration and model validation should be covered by integration tests.
- HTTPS/deployment configuration for the `secure` refresh cookie should be tested in the real environment.
- JWT clock behavior and token expiration should be tested in integration tests.
- The exact MongoDB error shape for duplicate-key inserts should be verified against the deployed MongoDB/Mongoose versions.

## 8. Recommended Architecture

Keep the existing Express and MongoDB stack. A small modular structure is sufficient:

```text
src/
|-- app.js
|-- config/
|   |-- config.js
|   `-- database.js
|-- controllers/
|   `-- auth.controller.js
|-- middleware/
|   |-- auth.middleware.js
|   |-- async-handler.middleware.js
|   `-- error.middleware.js
|-- models/
|   `-- user.model.js
|-- routes/
|   `-- auth.routes.js
|-- services/
|   |-- auth.service.js
|   `-- token.service.js
|-- utils/
|   |-- password.js
|   `-- validation.js
`-- test/
    |-- unit/
    `-- integration/
```

### Responsibility boundaries

- Controllers: parse/validate request data and format HTTP responses.
- Services: coordinate registration, future login, and token workflows.
- Utilities: implement reusable password hashing/verification and normalization/validation.
- Middleware: authenticate access tokens, catch async errors, and format errors.
- Models: persist entities and enforce schema-level invariants.
- Routes: declare HTTP endpoints only.

Avoid repositories in the initial implementation unless Mongoose queries become difficult to test or migrate. The small project does not need microservices or a Redis dependency unless a specific verified need appears.

## 9. Upgrade Roadmap

### Phase 1: Core Security

- Completed: replaced SHA-256 with Argon2id.
- Completed: added reusable password hashing and verification utilities.
- Completed: validates username, email, and a 12-128 character password.
- Completed: normalizes email to lowercase and trims username/email before lookup and persistence.
- Completed: duplicate-user responses now stop the registration flow.
- Completed: MongoDB duplicate-key errors are returned as generic `409` conflicts.
- Completed: password fields are excluded from Mongoose queries and JSON transforms.
- Completed: added centralized HTTP and JWT error handling for auth flows.
- Completed: added password and registration tests, including concurrent duplicate registration.

### Phase 2: Production Authentication

- Implement login using Argon2 password verification.
- Centralize access and refresh token signing and verification.
- Separate access-token and refresh-token purposes and claims.
- Add bearer authentication middleware.
- Persist refresh-token state and implement logout/revocation.
- Implement refresh-token rotation and reuse detection.
- Add role fields and authorization middleware only if role-based behavior is required.

### Phase 3: Backend Engineering

- Add reusable request validation.
- Add a centralized async/error handler.
- Configure consistent validation and `401`, `403`, `409`, and `500` responses.
- Add login and refresh rate limiting.
- Improve startup, database, and shutdown handling.
- Add structured security logs without passwords, hashes, or secrets.
- Add unit and integration test coverage.

### Phase 4: Deployment and DevOps

- Add Docker support only after environment and test behavior are stable.
- Add Docker Compose for MongoDB only if local parity provides value.
- Add GitHub Actions for tests and lint/type checks.
- Document environment variables and a safe example configuration.
- Add deployment-only secret and HTTPS/CORS configuration.

Email verification and password reset should follow stable login, logout, and rate-limited authentication flows.

## 10. API Documentation Plan

| Method | Endpoint | Purpose | Current Status |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register a username/email/password and return JWTs | Implemented with Phase 1 validation, normalization, Argon2id hashing, and duplicate handling |
| `GET` | `/api/auth/get-me` | Return the current user's public profile | Implemented as a bearer-token controller flow |
| `GET` | `/api/auth/refresh-token` | Read refresh cookie and issue a new access and refresh JWT | Implemented as stateless reissue, without true rotation |
| `POST` | `/api/auth/login` | Verify credentials and issue tokens | Not Implemented |
| `POST` | `/api/auth/logout` | Revoke refresh state and clear cookie | Not Implemented |
| `POST` | `/api/auth/forgot-password` | Start password reset | Not Implemented |
| `POST` | `/api/auth/reset-password` | Consume reset token and change password | Not Implemented |
| `POST` | `/api/auth/verify-email` | Verify email via a one-time token | Not Implemented |

Existing routes should remain compatible while individual behaviors are hardened. Do not add login or password reset in Phase 1.

## 11. Database Design

### Existing `users` schema

| Field | Mongoose type | Current constraints |
|---|---|---|
| `username` | String | Required and declared unique |
| `email` | String | Required and declared unique |
| `password` | String | Required |

Mongoose adds `_id` and the collection name is `"users"`.

There are no timestamps, role fields, verification fields, reset fields, or refresh-token references.

### Recommended model improvements

- Normalize `email` and `username` before both lookup and persistence.
- Store an Argon2id hash in `password` and ensure normal API serialization cannot expose it.
- Lowercase usernames for consistent duplicate checks and persistence.
- Exclude `password` from normal queries and JSON/object serialization.
- Define clear minimum/maximum field lengths and email format validation.
- Add timestamps.
- Add or verify unique indexes for normalized email and username.
- Add a role only if RBAC is actually required.
- Add email-verification state and verification timestamps if that feature is implemented.
- Add password-reset state with only hashed reset tokens if password reset is implemented.
- Add a separate refresh-session collection/document model rather than storing refresh tokens in the user document.

Redis should not be added merely to persist refresh state. MongoDB is sufficient for small to medium session counts; Redis becomes valuable if high-volume revocation or distributed rate limiting is required and must be justified by load testing.

## 12. Testing Strategy

### Unit tests

- Argon2 hash verification and incorrect-password rejection.
- Hash uniqueness between separate password hashes.
- Username/email normalization.
- Registration input validation.
- JWT signing/verification helpers.
- Duplicate-key response mapping.
- Non-object and malformed registration JSON bodies.
- Non-string Argon2 password values.

### Integration tests

- Registration success with normalized fields.
- Missing and malformed fields.
- Duplicate username.
- Duplicate email.
- Concurrent duplicate registration.
- MongoDB duplicate-key error handling.
- Get-me with valid, missing, malformed, and expired tokens.
- Refresh-cookie behavior and missing/invalid refresh tokens.
- Password/hash/secret absence in all JSON responses.
- Password exclusion from Mongoose `toJSON` and `toObject`.
- Database startup failure and graceful test cleanup.

### Security tests

- SHA-256 or plaintext password strings are not persisted.
- Duplicate API response bodies do not include password or hash values.
- Unhandled JWT errors return consistent unauthorized responses.
- Refresh cookie flags are present on registration and refresh.
- Secrets and password values are absent from application logs.
- Unique username/email constraints hold under concurrent inserts.

The complete suite uses Node's built-in test runner, Supertest, and an isolated MongoDB Memory Server. `npm test` executes password utilities and registration integration tests.

## 13. Final Recommended Scope

### Must Have

1. Argon2id password hashing and password verification utilities.
2. Registration input validation and normalization.
3. Safe duplicate-user handling, including duplicate-key races.
4. Centralized password-safe error responses.
5. Authentication middleware and login.
6. Logout and refresh-token persistence/revocation.
7. Refresh-token rotation and reuse detection.
8. Automated unit/integration tests.

These features directly establish credential security and control token lifecycle. They are the most important capabilities for a backend or security-focused portfolio.

### Should Have

1. Email verification.
2. Forgot-password/reset-password flows.
3. Registration/login/refresh rate limiting.
4. Structured security logging and audit events.
5. Docker and a reproducible MongoDB test environment.
6. GitHub Actions for test and build checks.

These features add credible production workflows and operational quality without changing the core database or framework.

### Optional

1. RBAC, if an application consumer actually has permissions and roles.
2. Session/device management.
3. Redis, if load testing demonstrates throttling or revocation scale needs.
4. PostgreSQL migration, if relational transactions or data model requirements justify the change.
5. Third-party OAuth providers.

The project should avoid OAuth, Redis, PostgreSQL migration, microservices, and broad session management until their benefits are supported by concrete requirements.

## 14. Definition of Done

### Phase 1 stabilization status

The following Phase 1 conditions are currently verified:

- Passwords are never stored as plaintext or as unsalted fast hashes.
- Registration stores only Argon2id password hashes.
- Password verification is reusable and tested, but is not used by login because login is outside Phase 1.
- API responses never contain password fields or password hashes.
- Registration rejects missing, malformed, and invalid credentials consistently.
- Email and username are normalized before lookup and persistence.
- Concurrent duplicate registrations return one success and one controlled conflict response.
- MongoDB duplicate-key errors are handled without leaking internal database details.
- Usernames and email addresses are normalized consistently before lookup and persistence.
- Password hashes are excluded by the Mongoose schema and both JSON/object serialization transforms.
- The complete Phase 1 test suite passes with an isolated MongoDB instance.

### Remaining Phase 1 limitations

- No login route is implemented, so the verification utility is not exercised by an authentication flow.
- Registration does not enforce rate limiting.
- Existing SHA-256 hashes are not migrated or rehashed because login and migration behavior are outside Phase 1.
- The secure cookie behavior is not deployment-tested.
- No general Zod-style schema framework is required for the current focused validation scope.
- `npm audit --omit=dev` reports 6 production dependency findings: 1 moderate, 2 high, and 3 critical. They are dependency/package concerns and have not been silently patched as part of Phase 1 stabilization.

### Later-phase conditions

The following conditions remain outside the stabilized Phase 1 scope:

- Access tokens are short-lived and verified through shared middleware.
- Refresh-token purpose is distinct from access-token purpose.
- Refresh state is persisted and revocable.
- Token refresh rotates refresh state and rejects reuse of invalidated tokens.
- Logout clears the cookie and revokes server-side refresh state.
- JWT and cookie configuration is documented and environment-controlled.
- Invalid, expired, and missing tokens return consistent `401` responses.
- Security logs never include passwords, password hashes, JWT secrets, or raw tokens.
- Unit and integration tests pass in CI against an isolated MongoDB instance.
- The project starts, connects, and shuts down predictably.
- Docker and CI/CD are included only after tests and environment behavior are reliable.

