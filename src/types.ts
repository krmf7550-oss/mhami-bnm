export type UserRole = 'manager' | 'employee';

export const DAY_NAMES = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
] as const;

export type DayName = (typeof DAY_NAMES)[number];

export const TASK_TYPES = [
  'شؤون الموظفين',
  'تدريب وتطوير',
  'خدمات إدارية',
  'إحتياج إداري',
  'خدمات',
  'صيانة',
  'تقارير',
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_STATUSES = ['أكتملت', 'قيد التنفيذ', 'مؤجلة'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const BOOTSTRAPPED_MANAGER_EMAIL = 'krmf7550@gmail.com';
export const DEFAULT_DEPARTMENT_HEAD_NAME = 'خالد الفارسي';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  employeeId: string;
  inviteHash: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Employee {
  id: string;
  fullName: string;
  employeeCode: string;
  jobTitle: string;
  unit: string;
  isActive: boolean;
  hasInvite: boolean;
  hasPassword?: boolean;
  linkedUid: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmployeePrivateContact {
  email: string;
  phone: string;
  inviteHash: string;
  passwordHash?: string;
  passwordSalt?: string;
  passcodeHash?: string;
  updatedAt?: unknown;
}

export interface SyncStatus {
  online: boolean;
  fromCache: boolean;
  hasPendingWrites: boolean;
  lastSyncedAt: Date | null;
}

export interface EmployeeFormInput {
  fullName: string;
  password: string;
}

export interface TaskItem {
  id: string;
  title: string;
  dayName: DayName;
  taskDate: string; // YYYY-MM-DD
  incomingRegNo: string;
  outgoingRegNo: string;
  taskType: TaskType;
  assignedEmployeeId: string;
  assignedEmployeeName: string;
  assignedUid: string;
  status: TaskStatus;
  notes: string;
  completedAt: string; // YYYY-MM-DD or ''
  createdBy: string;
  createdByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaskFormInput {
  title: string;
  dayName: DayName;
  taskDate: string;
  incomingRegNo: string;
  outgoingRegNo: string;
  taskType: TaskType;
  assignedEmployeeId: string;
  status: TaskStatus;
  notes: string;
}

export type PeriodPreset = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'all' | 'custom';

export interface DateRange {
  from: string; // YYYY-MM-DD or ''
  to: string;   // YYYY-MM-DD or ''
}

export interface EmployeePerformanceSummary {
  employee: Employee;
  total: number;
  completed: number;
  inProgress: number;
  postponed: number;
  completionRate: number;
}
