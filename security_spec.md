# Security Specification — Before You Pay

## 1. Data Invariants
1. Every document in `/savedChecks/{checkId}` and `/trustedEntries/{entryId}` is strictly owned by a verified authenticated user (`ownerId == request.auth.uid` and `request.auth.token.email_verified == true`).
2. Users cannot read, list, update, or delete another user's saved checks or trusted allowlist entries.
3. Document IDs must match `^[a-zA-Z0-9_\\-]+$` and stay `<= 128` characters.
4. All text fields enforce bounded sizes matching `firebase-blueprint.json`, arrays are bounded (`evidenceQuotes.size() <= 3`, `completedActions.size() <= 10`), and no extra shadow fields are allowed (`hasOnly`).
5. `ownerId` and `createdAt` are immutable on update; `createdAt` and `updatedAt` must equal `request.time`.

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads Expected to Return PERMISSION_DENIED)
1. Unauthenticated `get` or `list` on `/savedChecks` or `/trustedEntries`.
2. Unverified email (`email_verified == false`) attempting `create` on `/savedChecks/{checkId}`.
3. Identity spoofing: `create` with `ownerId: "other-uid"` when signed in as `"alice-uid"`.
4. Cross-user read/list: `"bob-uid"` querying `/savedChecks` without `where('ownerId', '==', 'bob-uid')` or reading Alice's `checkId`.
5. Shadow field injection on create: including `isAdmin: true` or `verified: true` in `/trustedEntries/{entryId}`.
6. Oversized `text` (`> 4000` chars) on `/savedChecks/{checkId}` create.
7. Invalid `channel` enum (`channel: "telegram"`) on `/savedChecks/{checkId}` create.
8. Oversized `evidenceQuotes` list (`4` elements, limit `3`) on `/savedChecks/{checkId}`.
9. Path variable poisoning: document ID containing spaces or `../` or `> 128` chars.
10. Immutable field tampering on update: changing `ownerId` or `createdAt` on `/savedChecks/{checkId}`.
11. Unallowed update field: updating `text` or `status` directly during a checklist/resolution update.
12. Client-forged timestamp: sending a past `Date` for `createdAt` or `updatedAt` instead of `serverTimestamp()` (`request.time`).
