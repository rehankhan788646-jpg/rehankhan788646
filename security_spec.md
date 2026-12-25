# ITACHI WORLD Security Specification

## 1. Data Invariants
- Every document under `/users/{userId}` contains zero PII (`email`, `phone`, `address`). PII and privacy controls are isolated under `/users/{userId}/private/{docId}` readable/writable strictly by `request.auth.uid == userId`.
- Users cannot self-assign `role: "owner"` or `role: "moderator"` or overwrite another user's profile, coins, tasks, or wallet transactions.
- Private threads (`/threads/{threadId}`) and their message subcollections (`/threads/{threadId}/messages/{messageId}`) are readable/writable strictly by `participantA` or `participantB`.
- Room updates are partitioned into owner/moderator actions; non-owners cannot rename, lock, or delete another user's room.
- Block lists (`/blocks/{blockId}`) are readable and mutable strictly by `blockerId == request.auth.uid`.
- Reports (`/reports/{reportId}`) are always created with `status == "open"` and `reporterId == request.auth.uid`; users cannot forge reviewed reports or read other users' reports.
- All timestamps (`createdAt`, `updatedAt`) are strictly validated against `request.time`.
- All IDs match `^[a-zA-Z0-9_\-]+$` and length `<= 128`. All strings and lists enforce explicit `.size()` limits.

## 2. Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/users/{uid}/private/info`.
2. User A writing `role: "owner"` when creating `/users/{userA}`.
3. User A updating User B's `/users/{userB}` coins field.
4. Shadow field injection (`isVerified: true`) on `/users/{userA}` update.
5. Reading `/threads/{threadBC}` or `/threads/{threadBC}/messages/{msgId}` as User A.
6. Spoofing `senderId: userB` inside `/rooms/{roomId}/messages/{msgId}` as User A.
7. Creating a report with pre-filled `status: "reviewed"` or another user's `reporterId`.
8. Non-owner updating `title` or `moderatorIds` on `/rooms/{roomB}`.
9. Unbounded `moderatorIds` list (> 10 entries) in `/rooms/{roomId}`.
10. Reading `/blocks/{blockId}` belonging to another `blockerId`.
11. Backdating `createdAt` to a client timestamp instead of `request.time`.
12. Path ID poisoning with 500-character document ID containing spaces or slashes.
