import {
  DAY_NAMES,
  EmployeeFormInput,
  TASK_STATUSES,
  TASK_TYPES,
  TaskFormInput,
} from '../types';

// Bounds verbatim mirrored from firebase-blueprint.json & firestore.rules
export const SCHEMA_LIMITS = {
  displayName: { min: 1, max: 100 },
  fullName: { min: 2, max: 120 },
  employeeCode: { min: 1, max: 40 },
  jobTitle: { min: 2, max: 120 },
  unit: { min: 1, max: 120 },
  email: { max: 254 },
  phone: { max: 40 },
  password: { min: 4, max: 100 },
  taskTitle: { min: 2, max: 200 },
  incomingRegNo: { max: 60 },
  outgoingRegNo: { max: 60 },
  notes: { max: 1000 },
} as const;

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const HASH_REGEX = /^[a-f0-9]{64}$/;

export function validateEmployeeInput(input: EmployeeFormInput, isEditing = false): string | null {
  const fullName = input.fullName.trim();
  const password = input.password;

  if (fullName.length < SCHEMA_LIMITS.fullName.min || fullName.length > SCHEMA_LIMITS.fullName.max) {
    return `يرجى إدخال اسم الموظف (${SCHEMA_LIMITS.fullName.min} إلى ${SCHEMA_LIMITS.fullName.max} حرفاً).`;
  }

  if (!isEditing) {
    if (password.length < SCHEMA_LIMITS.password.min || password.length > SCHEMA_LIMITS.password.max) {
      return `يرجى إدخال كلمة المرور (${SCHEMA_LIMITS.password.min} أحرف على الأقل).`;
    }
  } else if (password.length > 0) {
    if (password.length < SCHEMA_LIMITS.password.min || password.length > SCHEMA_LIMITS.password.max) {
      return `كلمة المرور الجديدة يجب أن لا تقل عن ${SCHEMA_LIMITS.password.min} أحرف.`;
    }
  }

  return null;
}

export function validateTaskInput(input: TaskFormInput): string | null {
  const title = input.title.trim();
  if (title.length < SCHEMA_LIMITS.taskTitle.min || title.length > SCHEMA_LIMITS.taskTitle.max) {
    return `يرجى إدخال اسم المهمة (${SCHEMA_LIMITS.taskTitle.min} إلى ${SCHEMA_LIMITS.taskTitle.max} حرفاً).`;
  }
  if (!DAY_NAMES.includes(input.dayName)) {
    return 'يرجى اختيار يوم صحيح.';
  }
  if (!DATE_REGEX.test(input.taskDate)) {
    return 'يرجى اختيار تاريخ صحيح بصيغة سنة-شهر-يوم.';
  }
  if (input.incomingRegNo.trim().length > SCHEMA_LIMITS.incomingRegNo.max) {
    return 'رقم القيد الوارد تجاوز الحد المسموح.';
  }
  if (input.outgoingRegNo.trim().length > SCHEMA_LIMITS.outgoingRegNo.max) {
    return 'رقم القيد الصادر تجاوز الحد المسموح.';
  }
  if (!TASK_TYPES.includes(input.taskType)) {
    return 'يرجى اختيار نوع المهمة من القائمة المعتمدة.';
  }
  if (!ID_REGEX.test(input.assignedEmployeeId)) {
    return 'يرجى اختيار الموظف المسندة إليه المهمة.';
  }
  if (!TASK_STATUSES.includes(input.status)) {
    return 'يرجى اختيار حالة المهمة من القائمة.';
  }
  if (input.notes.trim().length > SCHEMA_LIMITS.notes.max) {
    return 'الملاحظات تجاوزت الحد الأقصى المسموح (1000 حرف).';
  }
  return null;
}
