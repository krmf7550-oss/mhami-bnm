import { DAY_NAMES, DateRange, DayName, PeriodPreset, TaskItem } from '../types';

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getArabicDayName(isoDate: string): DayName {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return DAY_NAMES[new Date().getDay()];
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return DAY_NAMES[dt.getDay()];
}

export function formatDateArabic(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('ar-OM', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(dt);
}

export function getPeriodDateRange(preset: PeriodPreset, customRange: DateRange): DateRange {
  const today = new Date();
  const toISO = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  if (preset === 'all') {
    return { from: '', to: '' };
  }
  if (preset === 'custom') {
    return customRange;
  }
  if (preset === 'today') {
    const t = toISO(today);
    return { from: t, to: t };
  }
  if (preset === 'week') {
    // Oman work week starts Sunday (day 0)
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { from: toISO(start), to: toISO(end) };
  }
  if (preset === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { from: toISO(start), to: toISO(end) };
  }
  if (preset === 'quarter') {
    const qStartMonth = Math.floor(today.getMonth() / 3) * 3;
    const start = new Date(today.getFullYear(), qStartMonth, 1);
    const end = new Date(today.getFullYear(), qStartMonth + 3, 0);
    return { from: toISO(start), to: toISO(end) };
  }
  // year
  const start = new Date(today.getFullYear(), 0, 1);
  const end = new Date(today.getFullYear(), 11, 31);
  return { from: toISO(start), to: toISO(end) };
}

export function isDateInRange(taskDate: string, range: DateRange): boolean {
  if (range.from && taskDate < range.from) return false;
  if (range.to && taskDate > range.to) return false;
  return true;
}

export function computeCompletionRate(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((completed / total) * 100);
}

export async function sha256Hex(input: string): Promise<string> {
  const normalized = input.trim().toLowerCase();
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 18);
  return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
}

export function generateEmployeeCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `NB-${num}`;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

export async function hashPasswordWithSalt(
  password: string,
  existingSaltHex?: string
): Promise<{ hash: string; salt: string }> {
  const saltBytes =
    existingSaltHex && existingSaltHex.length === 32
      ? hexToBytes(existingSaltHex)
      : crypto.getRandomValues(new Uint8Array(16));

  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return {
    hash: bytesToHex(new Uint8Array(derivedBits)),
    salt: bytesToHex(saltBytes),
  };
}

export function exportTasksToCSV(tasks: TaskItem[], filename: string) {
  const headers = [
    'اليوم',
    'التاريخ',
    'اسم المهمة',
    'رقم القيد الوارد',
    'رقم القيد الصادر',
    'نوع المهمة',
    'الموظف المسندة إليه',
    'حالة المهمة',
    'تاريخ الإنجاز',
    'ملاحظات',
  ];

  const escapeCell = (val: string) => {
    const str = String(val ?? '').replace(/"/g, '""');
    // Prevent CSV formula injection in Excel
    const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${neutralized}"`;
  };

  const rows = tasks.map((t) => [
    t.dayName,
    t.taskDate,
    t.title,
    t.incomingRegNo,
    t.outgoingRegNo,
    t.taskType,
    t.assignedEmployeeName,
    t.status,
    t.completedAt,
    t.notes,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const PERIOD_LABELS: Record<PeriodPreset, string> = {
  today: 'اليوم',
  week: 'هذا الأسبوع',
  month: 'هذا الشهر',
  quarter: 'هذا الربع',
  year: 'هذا العام',
  all: 'كافة الفترات',
  custom: 'فترة مخصصة',
};
