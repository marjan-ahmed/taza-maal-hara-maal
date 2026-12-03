# Security Specification — Taza Maal Hara Maal (Phase 1 No-Auth Database)

## 1. Data Invariants
1. No PII (emails, phone numbers, addresses) may ever be stored in Firestore.
2. `DeviceWorkspace` documents at `/devices/{deviceId}` require a high-entropy device identifier (`24-64` alphanumeric/hyphen/underscore characters) and cannot be listed globally.
3. `ScanRecord` documents at `/devices/{deviceId}/scans/{scanId}` must belong to an existing parent `DeviceWorkspace` (`exists()`), enforce `scan.deviceId == deviceId`, and never accept raw image strings or oversized payloads.
4. `CommunityTip` documents at `/tips/{tipId}` must enforce `helpfulCount == 0`, `reportCount == 0`, and `verificationTier == 'community_submitted'` on creation (or `'curated_ustad'` only via deterministic seeded IDs on initial empty-check? Actually: enforce `'community_submitted'` on client creation and treat curated baseline tips as static or seeded cleanly; wait—to keep rules rock-solid, client creates only `community_submitted`, and curated tips live alongside or are tagged cleanly!).
5. Updates on `CommunityTip` are restricted strictly to `+1` atomic-style increments on `helpfulCount` or `reportCount` (`affectedKeys().hasOnly(['helpfulCount', 'updatedAt'])` or `['reportCount', 'updatedAt']`) so tip text, city, author, and tier are immutable.
6. All `create` operations require `createdAt == request.time` and `updatedAt == request.time`; all `update` operations require `createdAt == existing().createdAt` and `updatedAt == request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Short/Poisoned Device ID**: Create `/devices/abc` (`< 24` chars) -> Rejected by `isValidDeviceId`.
2. **Global Device Enumeration**: `list` on `/devices` -> Rejected (`allow list: if false;`).
3. **Shadow Field Injection on Device**: Create `/devices/{validId}` with extra `isAdmin: true` -> Rejected by `data.keys().hasOnly(...)`.
4. **Array Exhaustion on Saved List**: Update `/devices/{validId}` with `savedProduceIds` of length `41` -> Rejected by `.size() <= 40`.
5. **Orphaned Scan Record**: Create `/devices/{nonExistentId}/scans/{scanId}` -> Rejected by parent `exists(...)`.
6. **Cross-Device Scan Spoofing**: Create `/devices/{deviceA}/scans/{scanId}` with `deviceId: deviceB` -> Rejected by `incoming().deviceId == deviceId`.
7. **Forged Scan Timestamp**: Create scan with client-supplied past `createdAt` -> Rejected by `incoming().createdAt == request.time`.
8. **Invalid Feedback Mutation**: Update scan changing `detectedProduceName` instead of `['feedback', 'updatedAt']` -> Rejected by `affectedKeys().hasOnly(['feedback', 'updatedAt'])`.
9. **Tip Tier Escalation**: Create `/tips/{tipId}` with `verificationTier: "curated_ustad"` and `helpfulCount: 999` -> Rejected by `incoming().verificationTier == 'community_submitted'` and `incoming().helpfulCount == 0`.
10. **Tip Content Tampering on Update**: Update `/tips/{tipId}` modifying `tipRomanUrdu` -> Rejected by `affectedKeys().hasOnly(...)`.
11. **Tip Vote Inflation**: Update `/tips/{tipId}` setting `helpfulCount: existing().helpfulCount + 50` -> Rejected by `incoming().helpfulCount == existing().helpfulCount + 1`.
12. **Arbitrary Unknown Collection**: Write to `/users/123` or `/admins/me` -> Rejected by catch-all `match /{document=**} { allow read, write: if false; }`.
