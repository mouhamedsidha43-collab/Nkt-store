# Security Specification — Firestore Rules & Verification

## 1. Data Invariants
1. **Default Deny Catch-All**: Every path not explicitly matched is denied for all reads and writes.
2. **Verified Identity Mandate**: Every read or write requires an authenticated user with `request.auth.token.email_verified == true`.
3. **PII Isolation (Split Collection)**: `/users/{userId}` holds only non-PII `displayName` and `uid`; sensitive PII (`email`, `phone`) is isolated in `/users/{userId}/private/{infoId}` and readable only by the owning UID or verified bootstrapped owner (`mouhamedsidha43@gmail.com`).
4. **Master Gate Relational Sync**: Writes to `/users/{userId}/private/{infoId}` require the parent `/users/{userId}` document to exist (or be created atomically in the same batch via `existsAfter`) and match `uid == userId`.
5. **No Self-Assigned Roles**: Users cannot create or mutate documents in `/admins/{adminId}` or inject `role`/`isAdmin` fields into `/users/{userId}`. Only the verified bootstrapped owner (`mouhamedsidha43@gmail.com` with `email_verified == true`) can manage `/admins/{adminId}`.
6. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and remain equal to `existing().createdAt` on update; `updatedAt` must equal `request.time` on creation and update; `uid` is immutable.
7. **ID Poisoning & String Size Limits**: All single-document path IDs must satisfy `^[a-zA-Z0-9_-]{1,128}$` and all string fields have strict `maxLength` bounds.
8. **Zero Unbounded List Queries**: `allow list` never executes `get()`/`exists()` and never delegates filtering to the client.

## 2. The "Dirty Dozen" Adversarial Payloads
All 12 payloads below MUST fail with `PERMISSION_DENIED`:
1. **Unauthenticated Write**: Create `/users/usr1` with `auth = null`.
2. **Unverified Email Spoof**: Read or write `/admins/a1` with `auth.token.email = "mouhamedsidha43@gmail.com"` and `auth.token.email_verified = false`.
3. **Identity Spoofing**: Signed-in user `uid_a` tries to create `/users/uid_b` with `uid: "uid_b"`.
4. **UID Mismatch in Payload**: Signed-in user `uid_a` tries to create `/users/uid_a` with `uid: "uid_b"`.
5. **Shadow / Ghost Field Injection**: Signed-in user `uid_a` tries to create `/users/uid_a` with extra field `isAdmin: true`.
6. **Self-Privilege Escalation**: Non-owner user `uid_a` tries to write `/admins/uid_a` with `active: true`.
7. **Orphaned Private PII Write**: Signed-in user `uid_a` tries to create `/users/uid_a/private/info` when parent `/users/uid_a` does not exist and is not in the same batch.
8. **Cross-User PII Read**: Non-owner user `uid_b` attempts `get` on `/users/uid_a/private/info`.
9. **Path ID Poisoning**: User attempts to write `/users/` with a 200-character ID or invalid characters (`foo$bar`).
10. **Client-Forged Timestamp**: User creates `/users/uid_a` with `createdAt` set to a past client timestamp instead of `request.time`.
11. **Immutable Field Mutation**: User updates `/users/uid_a` attempting to change `createdAt` or `uid`.
12. **Blanket Collection Scraping (`list`)**: Non-owner user runs a collection query (`list`) on `/users` or `/admins`.
