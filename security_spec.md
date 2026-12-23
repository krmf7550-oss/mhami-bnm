# Security Specification — مهامي (بلدية شمال الباطنة)

## 1. Data Invariants

1. **Identity & Privilege Integrity**: Users cannot self-assign `role: "manager"` unless they are the verified bootstrapped Department Head (`request.auth.token.email == 'krmf7550@gmail.com' && request.auth.token.email_verified == true`) or exist in `/admins/{uid}`.
2. **PII Isolation**: User emails live in `/users/{userId}/private/account` and employee emails/phones live in `/employees/{employeeId}/private/contact`, readable only by the Department Head or the linked owner. Public directory `/employees/{employeeId}` stores zero emails or phone numbers.
3. **Referential Integrity**: Every task created in `/tasks/{taskId}` must reference an existing employee document in `/employees/{assignedEmployeeId}`.
4. **Immutable Audit Fields**: `createdAt`, `createdBy`, `uid`, and `originalEmployeeId` remain immutable after creation. All `createdAt`/`updatedAt` fields must equal `request.time`.
5. **Terminal State Locking**: Once a task reaches `status: "أكتملت"`, non-manager employees cannot revert or alter it; only the Department Head (`isManager()`) may reopen or override a completed task.
6. **Verified Invite Linking**: An employee can only bind `users/{uid}.employeeId` and `employees/{employeeId}.linkedUid` when an invite document `/employeeInvites/{inviteHash}` exists whose `email == request.auth.token.email` and `employeeId == targetEmployeeId`, atomically checked via `getAfter()`.
7. **Scoped List Queries**: No blanket `allow list: if isSignedIn()` on `/tasks`, `/users`, `/employeeInvites`, or `/admins`. Employees may only list tasks where `createdBy == request.auth.uid`, `assignedUid == request.auth.uid`, or `assignedEmployeeId == get(/users/$(uid)).data.employeeId`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Promoted Manager**: Regular user creates `/users/u1` with `{ role: "manager" }`. -> **DENIED**.
2. **Email Spoof Attack**: Unverified token (`email: "krmf7550@gmail.com", email_verified: false`) reads `/tasks`. -> **DENIED**.
3. **Shadow Field Injection**: Employee creates `/tasks/t1` with extra field `isApproved: true`. -> **DENIED**.
4. **Orphan Task Creation**: User creates `/tasks/t2` with `assignedEmployeeId: "non_existent_emp"`. -> **DENIED**.
5. **Forged Timestamp**: User creates `/tasks/t3` with client timestamp `createdAt: 2020-01-01`. -> **DENIED**.
6. **Spoofed Authorship**: User creates `/tasks/t4` with `createdBy: "other_uid"`. -> **DENIED**.
7. **Reopen Completed Task (Employee)**: Employee updates a task with existing `status: "أكتملت"` back to `"قيد التنفيذ"`. -> **DENIED**.
8. **Value Poisoning**: Employee updates `notes` with a 5,000-character string or boolean. -> **DENIED**.
9. **ID Poisoning**: User writes `/tasks/` with a 300-character document ID containing `$@!`. -> **DENIED**.
10. **PII Leak (Other Employee Contact)**: Employee reads `/employees/emp2/private/contact`. -> **DENIED**.
11. **Invite Hijack**: Employee links `users/u1.employeeId` to `emp2` without matching `/employeeInvites/{inviteHash}`. -> **DENIED**.
12. **Blanket Task Scrape**: Employee runs unbounded list query on `/tasks` without matching ownership/assignment filter. -> **DENIED**.
