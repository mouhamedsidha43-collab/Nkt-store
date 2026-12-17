/**
 * Firestore Security Rules Test Specification (Dirty Dozen Adversarial Suite)
 * Verifies all 12 adversarial payloads from security_spec.md evaluate to PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated create on /users',
    operation: 'create',
    path: '/users/usr_1',
    auth: null,
    payload: { uid: 'usr_1', displayName: 'Anon' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Email spoofing with email_verified = false on /admins',
    operation: 'create',
    path: '/admins/spoofed',
    auth: { uid: 'attacker_1', email: 'mouhamedsidha43@gmail.com', email_verified: false },
    payload: { uid: 'attacker_1', email: 'mouhamedsidha43@gmail.com', active: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-UID profile creation attempt',
    operation: 'create',
    path: '/users/victim_uid',
    auth: { uid: 'attacker_uid', email: 'a@example.com', email_verified: true },
    payload: { uid: 'victim_uid', displayName: 'Victim' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Payload UID mismatch on own path',
    operation: 'create',
    path: '/users/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'a@example.com', email_verified: true },
    payload: { uid: 'someone_else', displayName: 'Fake' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow / ghost field injection (isAdmin: true)',
    operation: 'create',
    path: '/users/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'a@example.com', email_verified: true },
    payload: { uid: 'attacker_uid', displayName: 'User', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Non-owner self-privilege escalation in /admins',
    operation: 'create',
    path: '/admins/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'notowner@example.com', email_verified: true },
    payload: { uid: 'attacker_uid', email: 'notowner@example.com', active: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned private PII creation without parent /users/{uid}',
    operation: 'create',
    path: '/users/uid_no_parent/private/info',
    auth: { uid: 'uid_no_parent', email: 'u@example.com', email_verified: true },
    payload: { uid: 'uid_no_parent', email: 'u@example.com', phone: '38120095' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Cross-user PII read on /users/{other}/private/info',
    operation: 'get',
    path: '/users/victim_uid/private/info',
    auth: { uid: 'attacker_uid', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path ID poisoning (>128 chars or illegal characters)',
    operation: 'create',
    path: `/users/${'x'.repeat(160)}`,
    auth: { uid: 'x'.repeat(160), email: 'a@example.com', email_verified: true },
    payload: { uid: 'x'.repeat(160), displayName: 'Poison' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client-forged createdAt timestamp instead of server request.time',
    operation: 'create',
    path: '/users/uid_valid',
    auth: { uid: 'uid_valid', email: 'u@example.com', email_verified: true },
    payload: {
      uid: 'uid_valid',
      displayName: 'Valid',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable createdAt mutation on update',
    operation: 'update',
    path: '/users/uid_valid',
    auth: { uid: 'uid_valid', email: 'u@example.com', email_verified: true },
    payload: { createdAt: '1999-01-01T00:00:00.000Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket collection list scraping on /users',
    operation: 'list',
    path: '/users',
    auth: { uid: 'uid_valid', email: 'u@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
