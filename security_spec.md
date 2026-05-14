# Security Specification for eCourt Notify

## Data Invariants
1. A **User** profile must match the authenticated user's UID. Only the user can read/write their own profile.
2. A **Case** record must have a `lawyerId`. Only the lawyer (creator) or the assigned `clientId` can access the case.
3. A **Hearing** belongs to a `Case`. Access to hearings is granted if the user has access to the parent Case.
4. A **Notification** belongs to a `User`. Only that user can read or update (mark as read) their notifications.
5. `createdAt` and `ownerId`/`lawyerId` fields are immutable after creation.
6. Role-based access:
   - Lawyers can create, update, and delete cases they manage.
   - Clients can only view cases where they are the `clientId`.
   - Admin (if any) could manage all, but we'll focus on user-based security first.

## The "Dirty Dozen" Payloads (Denial Tests)
1. **Identity Theft (Profile)**: Attempting to create a user profile with a UID different from `request.auth.uid`.
2. **Case Hijacking**: Attempting to update a case's `lawyerId` to take ownership.
3. **Ghost Case**: Creating a case with a non-existent lawyerId or spoofed clientId.
4. **Illegal Hearing**: Adding a hearing to a case that the user does not own.
5. **Notification Spam**: Writing a notification to another user's subcollection.
6. **Immutable Tamper**: Changing the `createdAt` timestamp on an existing case.
7. **Role Escalation**: A user attempting to change their own role from `client` to `lawyer` (if we don't protect the role field).
8. **Orphaned Hearing**: Creating a hearing for a case that doesn't exist.
9. **PII Leak**: A stranger attempting to 'get' a user's private notification.
10. **Shadow Update**: Adding an undocumented `isAdmin: true` field to a user profile.
11. **Timestamp Spoofing**: Sending a client-side `updatedAt` that doesn't match `request.time`.
12. **Mass Querying**: Attempting to list all cases in the system without being a participant.

## Security Controls
- Standard global helpers (`isSignedIn`, `isValidId`, `incoming`, `existing`).
- Split collection/subcollection pattern for notifications.
- `affectedKeys().hasOnly()` gates for action-based updates.
- Validation functions for each entity.
