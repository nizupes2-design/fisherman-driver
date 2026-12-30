# FISHERMAN Security Specification (Payload-First TDD)

## 1. Data Invariants
1. Every document ID (`appId`, `entryId`, `userId`) matches `^[a-zA-Z0-9_\-]+$` and has length `<= 128`. Every `dateKey` matches `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`.
2. Every `fish_entries` document must have `id == entryId`, `createdByUid == request.auth.uid`, `weightKg > 0 && weightKg <= 50000`, `entryType` in `['stock_in', 'closing']`, `shopId` in `['shop1'..'shop6']`, bounded strings matching `firebase-blueprint.json`, and `createdAt == request.time`.
3. `fish_entries` records contain no PII (no email, phone, address, or driver name) — only operational fields and `createdByUid`.
4. `fish_entries` are immutable (no client `update`), and can only be deleted by the record creator (`createdByUid == request.auth.uid`) or a verified Manager (`isAdmin()`).
5. `fish_sessions` can only be created or updated by a verified Manager (`isAdmin()`), with `updatedByUid == request.auth.uid`, `updatedAt == request.time`, and exact allowed keys.
6. Every `allow list` rule evaluates `resource.data` or `isAdmin()` directly—no blanket `allow list: if isSignedIn()`.

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated read/write to `fish_entries`.
2. Unverified email user attempting to create a `fish_entries` record.
3. Identity spoofing: `createdByUid` set to another user's UID on create.
4. Shadow field injection: adding `isVerified: true` or `role: 'admin'` to `fish_entries`.
5. Invalid `weightKg`: `0`, `-10`, `"50"` (string), or `999999`.
6. Invalid `shopId`: `"shop99"` outside `shop1..shop6`.
7. Invalid `entryType`: `"delete_all"` outside `stock_in | closing`.
8. Resource poisoning: `fishName` with > 60 chars or `entryId` with > 128 chars / invalid characters.
9. Timestamp forgery: client-supplied `createdAt` not equal to `request.time`.
10. Cross-user deletion: non-admin driver trying to delete another driver's `fish_entries` document.
11. Unauthorized session toggle: non-admin driver attempting to create or update `fish_sessions/{dateKey}`.
12. Spoofed admin email: matching email string with `request.auth.token.email_verified == false`.
