# Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Isolation**: Every user-owned document (`users/{userId}`, `users/{userId}/private/{infoId}`, `drive_resources/{resourceId}`, `study_notes/{noteId}`) MUST store `uid == request.auth.uid` on creation and preserve `uid` immutably on update.
2. **PII Separation**: Email addresses are stored exclusively inside `users/{userId}/private/{infoId}` and are readable only by the document owner or a verified admin.
3. **Zero Self-Assigned Privileges**: Users registering at `/users/{userId}` can only create `role == "student"`. Admin roles are strictly managed in `/admins/{adminId}` by verified admins or the bootstrapped owner email (`kuldeepmahawar822@gmail.com` with `email_verified == true`).
4. **Strict Timestamps & Bounds**: `createdAt` and `updatedAt` MUST equal `request.time`. All strings enforce strict `.size()` limits and all IDs match `^[a-zA-Z0-9_\-]+$`.
5. **No Blanket Queries**: `allow list` rules verify `resource.data.uid == request.auth.uid` (or bootstrapped admin) directly on `resource.data` without `get()`/`exists()` calls.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Read/Write**: `{ uid: "anon" }` to `/drive_resources/res1` -> MUST return `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated token with `email_verified: false` creating `/study_notes/n1` -> MUST return `PERMISSION_DENIED`.
3. **Identity Spoofing**: User A creating `/drive_resources/res1` with `{ uid: "userB", ... }` -> MUST return `PERMISSION_DENIED`.
4. **Privilege Escalation (Role Injection)**: User A creating `/users/userA` with `{ role: "admin", ... }` -> MUST return `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Creating `/study_notes/n1` with an extra `{ isVerified: true }` key -> MUST return `PERMISSION_DENIED`.
6. **PII Scraping**: User A reading `/users/userB/private/info` -> MUST return `PERMISSION_DENIED`.
7. **Blanket List Query**: User A querying `/study_notes` without `where('uid', '==', auth.uid)` -> MUST return `PERMISSION_DENIED`.
8. **Path ID Poisoning**: Creating `/drive_resources/bad$id!@#` -> MUST return `PERMISSION_DENIED`.
9. **Denial-of-Wallet Oversized String**: Creating `/study_notes/n1` with `content` > 4000 chars -> MUST return `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Updating `/drive_resources/res1` to change `uid` or `createdAt` -> MUST return `PERMISSION_DENIED`.
11. **Forged Timestamp**: Creating `/study_notes/n1` with client-supplied past timestamp instead of `request.time` -> MUST return `PERMISSION_DENIED`.
12. **Admin Email Spoof (Unverified)**: Token claiming `email: "kuldeepmahawar822@gmail.com"` with `email_verified: false` -> MUST return `PERMISSION_DENIED`.
