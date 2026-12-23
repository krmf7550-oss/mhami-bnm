import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  BOOTSTRAPPED_MANAGER_EMAIL,
  Employee,
  EmployeeFormInput,
  EmployeePrivateContact,
  TaskFormInput,
  TaskItem,
  TaskStatus,
  UserProfile,
} from '../types';
import {
  generateEmployeeCode,
  generateSafeId,
  getArabicDayName,
  getTodayISO,
  hashPasswordWithSalt,
  sha256Hex,
} from './utils';
import { validateEmployeeInput, validateTaskInput } from './validation';

/**
 * Ensures the signed-in user has a profile in /users/{uid} and private email record,
 * and checks if a manager-created invite exists for their email to auto-link them.
 */
export async function syncSignedInUserProfile(user: User): Promise<UserProfile> {
  const uid = user.uid;
  const email = (user.email || '').trim().toLowerCase();
  const isBootstrapped = email === BOOTSTRAPPED_MANAGER_EMAIL && user.emailVerified;
  const displayName = (user.displayName || email.split('@')[0] || 'مستخدم').trim().slice(0, 100);

  const userRef = doc(db, 'users', uid);
  const privateAccountRef = doc(db, 'users', uid, 'private', 'account');

  let existingProfile: UserProfile | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      existingProfile = snap.data() as UserProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  // Check if user is listed in /admins/{uid}
  let isAdminDoc = false;
  if (!isBootstrapped) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      isAdminDoc = adminSnap.exists();
    } catch {
      isAdminDoc = false;
    }
  }

  // Check invite hash if email is present and user is not yet linked
  let matchedInviteHash = existingProfile?.inviteHash || '';
  let matchedEmployeeId = existingProfile?.employeeId || '';

  if (email && !matchedEmployeeId && user.emailVerified) {
    try {
      const hash = await sha256Hex(email);
      const inviteSnap = await getDoc(doc(db, 'employeeInvites', hash));
      if (inviteSnap.exists()) {
        const inviteData = inviteSnap.data() as { employeeId: string; email: string };
        if (inviteData.email === email && inviteData.employeeId) {
          matchedInviteHash = hash;
          matchedEmployeeId = inviteData.employeeId;
        }
      }
    } catch {
      // No invite or not accessible; continue without blocking sign-in
    }
  }

  const desiredRole = isBootstrapped || isAdminDoc ? 'manager' : existingProfile?.role || 'employee';

  try {
    if (!existingProfile) {
      const batch = writeBatch(db);
      const newProfile: UserProfile = {
        uid,
        displayName,
        role: isBootstrapped ? 'manager' : 'employee',
        employeeId: matchedEmployeeId,
        inviteHash: matchedInviteHash,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(userRef, newProfile);
      if (email) {
        batch.set(privateAccountRef, {
          email,
          updatedAt: serverTimestamp(),
        });
      }
      if (matchedEmployeeId) {
        // Also link employee doc if unlinked
        const empSnap = await getDoc(doc(db, 'employees', matchedEmployeeId));
        if (empSnap.exists() && !(empSnap.data() as Employee).linkedUid) {
          batch.update(doc(db, 'employees', matchedEmployeeId), {
            linkedUid: uid,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      return {
        ...newProfile,
        role: desiredRole,
      };
    }

    // Update existing profile if role needs bootstrapped promotion or invite just linked
    const needsRoleUpgrade = isBootstrapped && existingProfile.role !== 'manager';
    const needsLink = !existingProfile.employeeId && matchedEmployeeId && matchedInviteHash;

    if (needsRoleUpgrade || needsLink) {
      const batch = writeBatch(db);
      if (needsRoleUpgrade) {
        batch.update(userRef, {
          role: 'manager',
          displayName,
          updatedAt: serverTimestamp(),
        });
      } else if (needsLink) {
        batch.update(userRef, {
          employeeId: matchedEmployeeId,
          inviteHash: matchedInviteHash,
          updatedAt: serverTimestamp(),
        });
        const empSnap = await getDoc(doc(db, 'employees', matchedEmployeeId));
        if (empSnap.exists() && !(empSnap.data() as Employee).linkedUid) {
          batch.update(doc(db, 'employees', matchedEmployeeId), {
            linkedUid: uid,
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (email) {
        batch.set(
          privateAccountRef,
          { email, updatedAt: serverTimestamp() },
          { merge: true }
        );
      }
      await batch.commit();
      return {
        ...existingProfile,
        displayName,
        role: needsRoleUpgrade ? 'manager' : desiredRole,
        employeeId: needsLink ? matchedEmployeeId : existingProfile.employeeId,
        inviteHash: needsLink ? matchedInviteHash : existingProfile.inviteHash,
      };
    }

    return {
      ...existingProfile,
      role: desiredRole,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export function subscribeEmployees(
  onData: (employees: Employee[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'employees'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Employee[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Employee, 'id'>),
      }));
      list.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ar'));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'employees');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function getEmployeePrivateContact(
  employeeId: string
): Promise<EmployeePrivateContact | null> {
  const path = `employees/${employeeId}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'employees', employeeId, 'private', 'contact'));
    if (!snap.exists()) return null;
    return snap.data() as EmployeePrivateContact;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createEmployee(
  input: EmployeeFormInput,
  currentUserId: string
): Promise<string> {
  const validationError = validateEmployeeInput(input, false);
  if (validationError) {
    throw new Error(validationError);
  }

  const employeeId = generateSafeId('emp');
  const { hash: passwordHash, salt: passwordSalt } = await hashPasswordWithSalt(input.password);
  const passcodeHash = await sha256Hex(`${employeeId}:${input.password}`);

  const batch = writeBatch(db);
  batch.set(doc(db, 'employees', employeeId), {
    fullName: input.fullName.trim(),
    employeeCode: generateEmployeeCode(),
    jobTitle: 'موظف',
    unit: 'الشؤون الإدارية والمالية',
    isActive: true,
    hasInvite: false,
    hasPassword: true,
    linkedUid: '',
    createdBy: currentUserId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'employees', employeeId, 'private', 'contact'), {
    email: '',
    phone: '',
    inviteHash: '',
    passwordHash,
    passwordSalt,
    passcodeHash,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'employeePasscodes', passcodeHash), {
    employeeId,
    createdBy: currentUserId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return employeeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `employees/${employeeId}`);
  }
}

export async function updateEmployee(
  employee: Employee,
  input: EmployeeFormInput
): Promise<void> {
  const validationError = validateEmployeeInput(input, true);
  if (validationError) {
    throw new Error(validationError);
  }

  const hasNewPassword = input.password.length > 0;
  const batch = writeBatch(db);

  batch.update(doc(db, 'employees', employee.id), {
    fullName: input.fullName.trim(),
    hasPassword: hasNewPassword ? true : Boolean(employee.hasPassword),
    updatedAt: serverTimestamp(),
  });

  if (hasNewPassword) {
    const existingContact = await getEmployeePrivateContact(employee.id).catch(() => null);
    const { hash: passwordHash, salt: passwordSalt } = await hashPasswordWithSalt(input.password);
    const newPasscodeHash = await sha256Hex(`${employee.id}:${input.password}`);

    batch.set(doc(db, 'employees', employee.id, 'private', 'contact'), {
      email: existingContact?.email || '',
      phone: existingContact?.phone || '',
      inviteHash: existingContact?.inviteHash || '',
      passwordHash,
      passwordSalt,
      passcodeHash: newPasscodeHash,
      updatedAt: serverTimestamp(),
    });

    if (existingContact?.passcodeHash && existingContact.passcodeHash !== newPasscodeHash) {
      batch.delete(doc(db, 'employeePasscodes', existingContact.passcodeHash));
    }

    batch.set(doc(db, 'employeePasscodes', newPasscodeHash), {
      employeeId: employee.id,
      createdBy: employee.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `employees/${employee.id}`);
  }
}

export async function linkEmployeeByPassword(
  employeeId: string,
  password: string,
  profile: UserProfile
): Promise<UserProfile> {
  if (!password) {
    throw new Error('يرجى إدخال كلمة المرور.');
  }

  const passcodeHash = await sha256Hex(`${employeeId}:${password}`);
  let passcodeSnap;
  try {
    passcodeSnap = await getDoc(doc(db, 'employeePasscodes', passcodeHash));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `employeePasscodes/${passcodeHash}`);
  }

  if (!passcodeSnap.exists()) {
    throw new Error('كلمة المرور غير صحيحة. يرجى التأكد من رئيس القسم والمحاولة مرة أخرى.');
  }

  const data = passcodeSnap.data() as { employeeId: string };
  if (data.employeeId !== employeeId) {
    throw new Error('كلمة المرور لا تطابق الموظف المختار.');
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', profile.uid), {
    employeeId,
    inviteHash: passcodeHash,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'employees', employeeId), {
    linkedUid: profile.uid,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      ...profile,
      employeeId,
      inviteHash: passcodeHash,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `employees/${employeeId}`);
  }
}

export async function unlinkEmployeeAccount(employee: Employee): Promise<void> {
  try {
    await updateDoc(doc(db, 'employees', employee.id), {
      linkedUid: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `employees/${employee.id}`);
  }
}

export async function toggleEmployeeActive(employee: Employee): Promise<void> {
  try {
    await updateDoc(doc(db, 'employees', employee.id), {
      isActive: !employee.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `employees/${employee.id}`);
  }
}

export async function deleteEmployee(
  employeeId: string,
  inviteHash: string,
  passcodeHash = ''
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'employees', employeeId));
  batch.delete(doc(db, 'employees', employeeId, 'private', 'contact'));
  if (inviteHash) {
    batch.delete(doc(db, 'employeeInvites', inviteHash));
  }
  if (passcodeHash) {
    batch.delete(doc(db, 'employeePasscodes', passcodeHash));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `employees/${employeeId}`);
  }
}

function getTimestampMillis(ts: unknown): number {
  if (!ts) return Date.now();
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    const fn = (ts as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  if (typeof ts === 'number') return ts;
  return 0;
}

function sortTasksNewestFirst(items: TaskItem[]): TaskItem[] {
  return items.sort(
    (a, b) =>
      b.taskDate.localeCompare(a.taskDate) ||
      getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt) ||
      b.id.localeCompare(a.id)
  );
}

/**
 * Subscribes in real time to tasks scoped strictly by role:
 * - Managers listen to all department tasks (bounded by limit(500))
 * - Employees merge three rule-compliant scoped queries: createdBy, assignedUid, and assignedEmployeeId
 * Emits sync metadata (fromCache / hasPendingWrites) and remote change alerts for instant cross-device awareness.
 */
export function subscribeTasks(
  profile: UserProfile,
  onData: (tasks: TaskItem[]) => void,
  onError: (err: Error) => void,
  options?: {
    onSyncMeta?: (meta: { fromCache: boolean; hasPendingWrites: boolean }) => void;
    onRemoteEvent?: (event: { type: 'added' | 'modified'; task: TaskItem }) => void;
  }
): () => void {
  const handleError = (error: unknown) => {
    try {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    } catch (wrapped) {
      onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  if (profile.role === 'manager') {
    let initialized = false;
    const q = query(collection(db, 'tasks'), limit(500));
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        options?.onSyncMeta?.({
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });

        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TaskItem, 'id'>),
        }));
        sortTasksNewestFirst(items);
        onData(items);

        if (initialized && options?.onRemoteEvent) {
          for (const change of snapshot.docChanges()) {
            if (
              (change.type === 'added' || change.type === 'modified') &&
              !change.doc.metadata.hasPendingWrites &&
              !snapshot.metadata.fromCache
            ) {
              const task = {
                id: change.doc.id,
                ...(change.doc.data() as Omit<TaskItem, 'id'>),
              };
              options.onRemoteEvent({ type: change.type, task });
              break;
            }
          }
        }
        if (!snapshot.metadata.fromCache) {
          initialized = true;
        }
      },
      handleError
    );
  }

  // Employee: merge scoped queries so Firestore rules pass strictly without blanket list
  const buckets = new Map<string, Map<string, TaskItem>>();
  const bucketInitialized = new Map<string, boolean>();

  const emitMerged = () => {
    const merged = new Map<string, TaskItem>();
    for (const bucket of buckets.values()) {
      for (const [id, item] of bucket.entries()) {
        merged.set(id, item);
      }
    }
    const items = Array.from(merged.values());
    sortTasksNewestFirst(items);
    onData(items);
  };

  const unsubscribers: Array<() => void> = [];

  const attachBucket = (key: string, q: ReturnType<typeof query>) => {
    buckets.set(key, new Map());
    bucketInitialized.set(key, false);
    const unsub = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        options?.onSyncMeta?.({
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });

        const map = new Map<string, TaskItem>();
        snapshot.docs.forEach((d) => {
          map.set(d.id, { id: d.id, ...(d.data() as Omit<TaskItem, 'id'>) });
        });
        buckets.set(key, map);
        emitMerged();

        if (bucketInitialized.get(key) && options?.onRemoteEvent) {
          for (const change of snapshot.docChanges()) {
            if (
              (change.type === 'added' || change.type === 'modified') &&
              !change.doc.metadata.hasPendingWrites &&
              !snapshot.metadata.fromCache
            ) {
              const task = {
                id: change.doc.id,
                ...(change.doc.data() as Omit<TaskItem, 'id'>),
              };
              options.onRemoteEvent({ type: change.type, task });
              break;
            }
          }
        }
        if (!snapshot.metadata.fromCache) {
          bucketInitialized.set(key, true);
        }
      },
      handleError
    );
    unsubscribers.push(unsub);
  };

  attachBucket('created', query(collection(db, 'tasks'), where('createdBy', '==', profile.uid), limit(250)));
  attachBucket('assignedUid', query(collection(db, 'tasks'), where('assignedUid', '==', profile.uid), limit(250)));
  if (profile.employeeId) {
    attachBucket(
      'assignedEmp',
      query(collection(db, 'tasks'), where('assignedEmployeeId', '==', profile.employeeId), limit(250))
    );
  }

  return () => {
    unsubscribers.forEach((u) => u());
  };
}

export async function createTask(
  input: TaskFormInput,
  employee: Employee,
  creator: UserProfile
): Promise<string> {
  const validationError = validateTaskInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const taskId = generateSafeId('tsk');
  const completedAt = input.status === 'أكتملت' ? getTodayISO() : '';

  try {
    await setDoc(doc(db, 'tasks', taskId), {
      title: input.title.trim(),
      dayName: input.dayName,
      taskDate: input.taskDate,
      incomingRegNo: input.incomingRegNo.trim(),
      outgoingRegNo: input.outgoingRegNo.trim(),
      taskType: input.taskType,
      assignedEmployeeId: employee.id,
      assignedEmployeeName: employee.fullName,
      assignedUid: employee.linkedUid || '',
      status: input.status,
      notes: input.notes.trim(),
      completedAt,
      createdBy: creator.uid,
      createdByName: creator.displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${taskId}`);
  }
}

export async function updateTask(
  task: TaskItem,
  input: TaskFormInput,
  employee: Employee
): Promise<void> {
  const validationError = validateTaskInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const completedAt =
    input.status === 'أكتملت' ? task.completedAt || getTodayISO() : '';

  try {
    await updateDoc(doc(db, 'tasks', task.id), {
      title: input.title.trim(),
      dayName: input.dayName,
      taskDate: input.taskDate,
      incomingRegNo: input.incomingRegNo.trim(),
      outgoingRegNo: input.outgoingRegNo.trim(),
      taskType: input.taskType,
      assignedEmployeeId: employee.id,
      assignedEmployeeName: employee.fullName,
      assignedUid: employee.linkedUid || '',
      status: input.status,
      notes: input.notes.trim(),
      completedAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

export async function quickUpdateTaskStatus(
  task: TaskItem,
  newStatus: TaskStatus
): Promise<void> {
  const completedAt =
    newStatus === 'أكتملت' ? task.completedAt || getTodayISO() : '';
  try {
    await updateDoc(doc(db, 'tasks', task.id), {
      status: newStatus,
      completedAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

export async function deleteTask(taskId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
  }
}

/**
 * Explicit user-triggered demo seeding (strictly <= 10 documents total: 4 employees + 6 tasks).
 */
export async function seedSampleDepartmentData(manager: UserProfile): Promise<void> {
  const empBatch = writeBatch(db);
  const sampleEmployees = [
    {
      id: 'emp_sample_salim',
      fullName: 'سالم بن حمد البادي',
      employeeCode: 'NB-1042',
      jobTitle: 'أخصائي شؤون موظفين',
      unit: 'قسم شؤون الموظفين',
    },
    {
      id: 'emp_sample_fatima',
      fullName: 'فاطمة بنت سعيد الكندي',
      employeeCode: 'NB-1089',
      jobTitle: 'منسقة تدريب وتطوير',
      unit: 'قسم التدريب والتطوير',
    },
    {
      id: 'emp_sample_khalfan',
      fullName: 'خلفان بن راشد المعمري',
      employeeCode: 'NB-1124',
      jobTitle: 'مشرف خدمات وصيانة',
      unit: 'قسم الخدمات الإدارية',
    },
    {
      id: 'emp_sample_mariam',
      fullName: 'مريم بنت علي الشيزاوي',
      employeeCode: 'NB-1156',
      jobTitle: 'محللة تقارير إدارية',
      unit: 'قسم المتابعة والتقارير',
    },
  ];

  for (const emp of sampleEmployees) {
    empBatch.set(doc(db, 'employees', emp.id), {
      fullName: emp.fullName,
      employeeCode: emp.employeeCode,
      jobTitle: emp.jobTitle,
      unit: emp.unit,
      isActive: true,
      hasInvite: false,
      linkedUid: '',
      createdBy: manager.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await empBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'employees');
  }

  const today = new Date();
  const offsetISO = (daysAgo: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() - daysAgo);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const sampleTasks = [
    {
      id: 'tsk_sample_1',
      title: 'استكمال إجراءات ترقية موظفي الدائرة للدفعة الحالية',
      taskDate: offsetISO(1),
      incomingRegNo: 'و-2026-1142',
      outgoingRegNo: 'ص-2026-0891',
      taskType: 'شؤون الموظفين',
      emp: sampleEmployees[0],
      status: 'أكتملت',
      notes: 'تم اعتماد الكشوفات ورفعها لدائرة الموارد البشرية.',
    },
    {
      id: 'tsk_sample_2',
      title: 'إعداد خطة البرامج التدريبية للربع الأول',
      taskDate: offsetISO(2),
      incomingRegNo: 'و-2026-1158',
      outgoingRegNo: '',
      taskType: 'تدريب وتطوير',
      emp: sampleEmployees[1],
      status: 'قيد التنفيذ',
      notes: 'بانتظار ردود الأقسام حول الاحتياجات التدريبية.',
    },
    {
      id: 'tsk_sample_3',
      title: 'توفير أجهزة حاسب آلي وطابعات لمكتب المراجعين',
      taskDate: offsetISO(3),
      incomingRegNo: 'و-2026-1164',
      outgoingRegNo: 'ص-2026-0904',
      taskType: 'إحتياج إداري',
      emp: sampleEmployees[2],
      status: 'أكتملت',
      notes: 'تم الاستلام والتسليم وفق محضر العهدة.',
    },
    {
      id: 'tsk_sample_4',
      title: 'صيانة أنظمة التكييف في مبنى دائرة الشؤون الإدارية',
      taskDate: offsetISO(4),
      incomingRegNo: 'و-2026-1170',
      outgoingRegNo: '',
      taskType: 'صيانة',
      emp: sampleEmployees[2],
      status: 'مؤجلة',
      notes: 'تم تأجيل الصيانة لحين توفر قطع الغيار من المورد.',
    },
    {
      id: 'tsk_sample_5',
      title: 'رفع التقرير الشهري لمؤشرات الأداء والمراسلات',
      taskDate: offsetISO(0),
      incomingRegNo: 'و-2026-1190',
      outgoingRegNo: 'ص-2026-0918',
      taskType: 'تقارير',
      emp: sampleEmployees[3],
      status: 'أكتملت',
      notes: 'تمت مراجعته من قبل رئيس القسم.',
    },
    {
      id: 'tsk_sample_6',
      title: 'تنظيم أرشيف المراسلات الإدارية الواردة والصادرة',
      taskDate: offsetISO(1),
      incomingRegNo: 'و-2026-1182',
      outgoingRegNo: '',
      taskType: 'خدمات إدارية',
      emp: sampleEmployees[0],
      status: 'قيد التنفيذ',
      notes: 'جاري الفهرسة الإلكترونية لملفات الشهر الحالي.',
    },
  ];

  const taskBatch = writeBatch(db);
  for (const t of sampleTasks) {
    taskBatch.set(doc(db, 'tasks', t.id), {
      title: t.title,
      dayName: getArabicDayName(t.taskDate),
      taskDate: t.taskDate,
      incomingRegNo: t.incomingRegNo,
      outgoingRegNo: t.outgoingRegNo,
      taskType: t.taskType,
      assignedEmployeeId: t.emp.id,
      assignedEmployeeName: t.emp.fullName,
      assignedUid: '',
      status: t.status,
      notes: t.notes,
      completedAt: t.status === 'أكتملت' ? t.taskDate : '',
      createdBy: manager.uid,
      createdByName: manager.displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await taskBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tasks');
  }
}

export function subscribeDepartmentHeadName(
  onData: (name: string) => void
): () => void {
  const ref = doc(db, 'settings', 'department');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as { departmentHeadName?: string };
        if (data.departmentHeadName && data.departmentHeadName.trim().length >= 2) {
          onData(data.departmentHeadName.trim());
        }
      }
    },
    (error) => {
      console.error('Department settings listener error:', error);
    }
  );
}

export async function updateDepartmentHeadName(
  newName: string,
  userId: string
): Promise<void> {
  const trimmed = newName.trim();
  if (trimmed.length < 2 || trimmed.length > 120) {
    throw new Error('يرجى إدخال اسم رئيس القسم بشكل صحيح (حرفين إلى 120 حرفاً).');
  }
  try {
    await setDoc(doc(db, 'settings', 'department'), {
      departmentHeadName: trimmed,
      updatedBy: userId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/department');
  }
}

