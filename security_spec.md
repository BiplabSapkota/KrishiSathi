# KRISHI Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Owner Isolation**: Every private agricultural record (`farms`, `fields`, `crops`, `cropActivities`, `fertilizerRecords`, `cropObservations`, `aiRecommendations`, `weatherRecords`, `marketPrices`, `expertConsultations`, `notifications`) MUST carry `ownerId == request.auth.uid` on create and remain immutable on update.
2. **Verified Identity**: Standard writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: `users/{userId}` stores email, phone, and address; only `request.auth.uid == userId` (or verified admin) can `get` or write it. Blanket `list` on `users` is denied.
4. **Master Gate & Anti-Orphaning**: `fields` reference an existing `farms/{farmId}` owned by the caller; `cropActivities`, `fertilizerRecords`, `cropObservations`, and `aiRecommendations` reference an existing `crops/{cropId}` owned by the caller.
5. **Immutable Audit Fields & Server Timestamps**: `createdAt == request.time` on create; `createdAt` and `ownerId` cannot change on update; `updatedAt == request.time` on update.
6. **Terminal State Locking**: Once a crop is `archived` or an expert consultation is `resolved`, non-admin clients cannot rewrite it.
7. **Admin / Verified Expert Privilege**: Elevated expert review/response across consultations requires presence in trusted collection `/admins/{request.auth.uid}` (or bootstrapped verified runtime email `biplabsapkota09@gmail.com`). Clients cannot self-assign admin status.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-user crop read**: User B runs `get(/crops/userA_crop)` -> DENIED (`resource.data.ownerId != request.auth.uid`).
2. **Blanket crop list**: User B runs `list(/crops)` without `where('ownerId', '==', uid)` -> DENIED.
3. **Spoofed ownerId on create**: User B creates `/crops/c1` with `{ ownerId: "userA" }` -> DENIED.
4. **Shadow field on user profile**: User A updates `/users/userA` with `{ isAdmin: true, role: "admin" }` -> DENIED (`hasOnly` rejects ghost keys).
5. **Unverified email write**: Unverified token attempts `create(/crops/c2)` -> DENIED (`email_verified == true`).
6. **Orphaned fertilizer record**: User A creates `/fertilizerRecords/f1` referencing non-existent `cropId: "fake"` -> DENIED (`exists()` + owner check).
7. **Client-forged timestamp**: User A creates `/cropActivities/a1` with `createdAt: "2020-01-01T00:00:00Z"` -> DENIED (`createdAt == request.time`).
8. **ID poisoning**: User A creates `/farms/${"a".repeat(200)}` or `/farms/bad$id` -> DENIED (`isValidId`).
9. **Oversized string / Denial of Wallet**: User A writes `/crops/c3` with `notes` of 10,000 chars -> DENIED (`notes.size() <= 1000`).
10. **PII leak on users collection**: User B attempts `get(/users/userA)` -> DENIED.
11. **Terminal state bypass**: User A updates a `resolved` consultation back to `pending` -> DENIED.
12. **Type poisoning on update**: User A updates `/crops/c1` setting `areaValue: "five"` -> DENIED (`isValidCrop` wraps update).
