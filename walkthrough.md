# Security Summary

**Reviewed Files**: 30
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Long-Lived Admin Token & URL Query Exposure | `server.ts`, `src/App.tsx` | 20, 121-147, 362 | Admin sessions previously lived for 90 days and the main Bearer token was placed directly in the SSE query string (`/api/admin/events?token=...`). | High | Fixed | Reduced admin token TTL to 24 hours, removed query-string Bearer acceptance on `/api/admin/*`, and introduced short-lived (60s) `admin_sse`-scoped tickets obtained via `POST /api/admin/sse-ticket` for `EventSource`. |
| Missing Intruder Blocklist & Single-Device Owner Shield | `server.ts`, `src/components/ManagerDashboard.tsx` | 815-933, 1086-1142, 1461-1523 | Anyone obtaining the secret manager track code could unlock the dashboard from any browser, and repeated wrong track guesses or `/api/admin/*` probing were only temporarily rate-limited without persistent blocking or alerting. | High | Fixed | Added persistent IP blocking (`store.blockedIps`), real-time `security_alert` SSE notifications, automatic blocks on 5 failed track guesses or 3 unauthorized `/api/admin/*` probes, and an `HttpOnly` owner device cookie (`nkc_owner_shield`) that immediately blocks untrusted callers entering the secret track code once Device Lock is enabled. |
| Client-IP Spoofing via `X-Forwarded-For` Header | `server.ts` | 729-732 | Rate-limit and blocklist lookups previously trusted the first comma-separated `X-Forwarded-For` value directly, allowing callers to spoof arbitrary IPs. | Medium | Fixed | Updated `getClientIpKey` to use Express's `trust proxy`-verified `req.ip` (normalized across IPv4/IPv6). |
| Public Analytics & Order Flood Risk | `server.ts` | 1225-1330 | Public `POST /api/visits`, `/api/installs`, `/api/ideas`, and `/api/orders` lacked per-IP sliding-window throttling, allowing automated disk growth spam. | Medium | Fixed | Added `checkPublicRateLimit` sliding-window throttles (`429`) across all public write routes and capped stored visit/install arrays. |
| False Software Update Prompt in Non-Update Contexts | `vite.config.ts`, `src/components/AppUpdatePrompt.tsx` | 50-116 | `vite-plugin-pwa` registered a dev service worker and the update banner did not require both an existing active controller and a waiting worker before displaying. | Low | Fixed | Disabled dev service worker (`devOptions.enabled: false`) and gated `AppUpdatePrompt` strictly on `import.meta.env.PROD`, an existing `navigator.serviceWorker.controller`, an active `registration.waiting` script, and per-version dismissal memory. |
| Client-Trusted Order & Idea Pricing + Admin Route Origin Checks | `server.ts` | 150-166, 591-672, 1354-1395 | Public order/idea routes previously risked accepting client prices, and state-changing admin routes lacked same-host `Origin` verification. | High | Fixed | Server computes all prices and durations authoritatively from `ADMIN_APP_BLUEPRINTS`, overrides, and active promos; added `isTrustedRequestOrigin` checks on all state-changing `/api/admin/*` requests. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secret Passcode & Session Cryptography | `server.ts`, `.env.example` | Manager track passcodes are stored as salted `scrypt` hashes in `data/store-analytics.json` (or overridden via `ADMIN_TRACK_CODE`) and compared in constant time (`crypto.timingSafeEqual`). HMAC-SHA256 tokens sign role-scoped claims (`admin`, `admin_sse`, `customer`). |
| Device Lock & Immediate Intruder Blocking | `server.ts`, `src/components/ManagerDashboard.tsx` | When Device Lock is enabled, the owner's browser holds a 256-bit `HttpOnly` shield cookie (hashed via SHA-256 on disk). Any untrusted caller submitting the secret track code receives `403 Forbidden`, is added to `blockedIps`, and triggers an immediate `security_alert` event. |
| Cross-Host Request & Header Protections | `server.ts` | `app.disable('x-powered-by')`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, JSON body cap (`1mb`), and same-host `Origin` enforcement on mutating `/api/admin/*` routes. |
| Customer Account Verification | `server.ts` | Customer login normalizes Unicode control characters and E.164 `+222` phone numbers, enforces matching both name and normalized phone, caps per-phone attempts to 5/minute, and returns generic `401` messages without revealing roles. |
| Manager Blueprints & Public Tracking Privacy | `server/blueprints.ts`, `server.ts` | Full 30-app blueprints and execution prompts are isolated server-side and excluded from client chunks (`globIgnores: ['**/ManagerDashboard-*.js']`). Public order lookup omits customer names, phone numbers, and manager notes. |
| Safe Output & CSV Export | `src/components/*` | React JSX rendering uses automatic text escaping with zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval`. Manager CSV exports neutralize formula prefixes (`=`, `+`, `-`, `@`) via `escapeCsvCell`. |
| Dependency Audit | `package.json`, `bun.lock` | `bun audit` showed zero reachable runtime vulnerabilities in Express or browser bundles (only 5 transitive advisories inside unused `firebase-admin`/`@grpc/grpc-js` and dev-only build dependencies `vite-plugin-pwa`/`eslint`). |

## PoC Verification

### 1. Immediate Intruder Blocking on Untrusted Device Entering Secret Code
#### Summary
| Field | Value |
|---|---|
| Issue Type | Stolen/Leaked Secret Passcode Exploitation |
| Impact | High |
| Affected File | `server.ts:1086-1142`, `server.ts:1461-1495` |
| Test Scenario | Enable Device Lock via authenticated `POST /api/admin/security/device-lock` (`enabled: true`), then submit the valid secret track code to `POST /api/orders/track` from a request without the `nkc_owner_shield` cookie. |

#### How It Was Fixed
Bound the owner's authorized session browser via an `HttpOnly` random device token hashed in `store.trustedDeviceHashes`. When `deviceLockEnabled` is true, `POST /api/orders/track` checks `isCurrentDeviceTrusted(req, store)` before issuing an admin token and immediately calls `blockIntruderIp(..., 'code_intrusion')` on mismatch.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Owner calls `POST /api/admin/security/device-lock` with `{ "enabled": true }` and valid Bearer token | Server stores SHA-256 hash of random 32-byte token, issues `Set-Cookie: nkc_owner_shield=...; HttpOnly`, sets `deviceLockEnabled: true` -> **`200 OK`** (`currentDeviceTrusted: true`) |
| 2 | Trusted browser (with cookie) submits secret code to `POST /api/orders/track` | `isCurrentDeviceTrusted` verifies cookie hash with `crypto.timingSafeEqual` -> issues admin token (**`200 OK`**) |
| 3 | Untrusted client (without cookie) submits valid secret code to `POST /api/orders/track` | `hasDeviceLock && !isCurrentDeviceTrusted` triggers `blockIntruderIp(..., 'code_intrusion')`, persists IP block + `securityEvents` entry, broadcasts `security_alert` -> returns **`403 Forbidden`** |
| 4 | Untrusted client attempts subsequent public or admin requests (`/api/orders/track`, `/api/auth/login`, `/api/admin/stats`) | `isIpBlocked(store, ip)` rejects caller immediately -> **`403 Forbidden`** |

#### Conclusion
**Fix Verified** - Even if a third party discovers the secret manager code, entering it from an untrusted device immediately blocks the caller and logs an intrusion alert in the manager security tab.

---

### 2. Automatic Blocking on Brute-Force Track Guessing & Admin Route Probing
#### Summary
| Field | Value |
|---|---|
| Issue Type | Automated Credential Guessing & Endpoint Probing |
| Impact | Medium |
| Affected File | `server.ts:747-777`, `server.ts:877-933`, `server.ts:1152-1168` |
| Test Scenario | (A) Send 5 invalid order IDs/codes to `POST /api/orders/track`; (B) Send 3 unauthenticated requests to `GET /api/admin/stats`. |

#### How It Was Fixed
Added sliding-window failure counters (`TRACK_FAIL_MAX = 5` in 60s; `ADMIN_PROBE_MAX = 3` in 5m) that escalate repeated unauthorized attempts directly into persistent `blockedIps` entries and `securityEvents` records.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Caller sends invalid codes 1-4 to `POST /api/orders/track` | `recordTrackLookupFailure` increments window counter -> **`404 Not Found`** |
| 2 | Caller sends 5th invalid code to `POST /api/orders/track` | `failCount >= 5` invokes `blockIntruderIp(..., 'brute_force')` -> **`403 Forbidden`** and IP persisted in `blockedIps` |
| 3 | Unauthenticated caller probes `GET /api/admin/stats` 3 times | First 2 return **`401 Unauthorized`**; 3rd invokes `blockIntruderIp(..., 'admin_probe')` -> **`403 Forbidden`** |

#### Conclusion
**Fix Verified** - Repeated guessing or unauthorized admin probing automatically bans the offending IP until cleared by the owner.

---

### 3. Short-Lived SSE Ticket Isolation (No Long-Lived Bearer Token in URL)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Bearer Credential Exposure in Query Parameters |
| Impact | High |
| Affected File | `server.ts:121-148`, `server.ts:896-914`, `server.ts:1444-1450`, `src/App.tsx:362-380` |
| Test Scenario | Connect `GET /api/admin/events?token=<adminBearerToken>` directly vs. obtaining a 60-second ticket from `POST /api/admin/sse-ticket` and connecting `GET /api/admin/events?ticket=<ticket>`. |

#### How It Was Fixed
Removed query-string token acceptance from `isAuthorizedAdminRequest(req)`. `EventSource` now authenticates using `createAdminSseTicket()` (role `admin_sse`, 60-second expiry), which cannot call any other `/api/admin/*` API endpoints.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client sends `GET /api/admin/events?token=<adminToken>` | `verifyAdminSseTicket` rejects because `ticket` param is absent -> **`401 Unauthorized`** |
| 2 | Client calls `POST /api/admin/sse-ticket` with `Authorization: Bearer <adminToken>` | Server returns 60s `admin_sse`-scoped ticket -> **`200 OK`** |
| 3 | Client passes `admin_sse` ticket as Bearer token to `GET /api/admin/stats` | `isAuthorizedAdminRequest` checks `payload.role === 'admin'` -> **`401 Unauthorized`** |
| 4 | Client opens `GET /api/admin/events?ticket=<ticket>` | `verifyAdminSseTicket` succeeds and streams `new_order` + `security_alert` events -> **`200 OK`** |

#### Conclusion
**Fix Verified** - Full admin session tokens never appear in browser URLs or server access logs, and SSE tickets are strictly restricted to streaming events for 60 seconds.
