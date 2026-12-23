import React, { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import {
  DAY_NAMES,
  DayName,
  Employee,
  TASK_STATUSES,
  TASK_TYPES,
  TaskFormInput,
  TaskItem,
  TaskStatus,
  TaskType,
} from '../types';
import { getArabicDayName, getTodayISO } from '../lib/utils';
import { SCHEMA_LIMITS } from '../lib/validation';

interface TaskModalProps {
  isOpen: boolean;
  editingTask: TaskItem | null;
  employees: Employee[];
  isManagerView: boolean;
  defaultEmployeeId?: string;
  onClose: () => void;
  onSubmit: (input: TaskFormInput) => Promise<void>;
}

export function TaskModal({
  isOpen,
  editingTask,
  employees,
  isManagerView,
  defaultEmployeeId = '',
  onClose,
  onSubmit,
}: TaskModalProps) {
  const today = getTodayISO();
  const [form, setForm] = useState<TaskFormInput>({
    title: '',
    dayName: getArabicDayName(today),
    taskDate: today,
    incomingRegNo: '',
    outgoingRegNo: '',
    taskType: TASK_TYPES[0],
    assignedEmployeeId: defaultEmployeeId,
    status: 'قيد التنفيذ',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const activeEmployees = employees.filter((e) => e.isActive);
    const fallbackEmpId =
      defaultEmployeeId ||
      activeEmployees[0]?.id ||
      employees[0]?.id ||
      '';

    if (editingTask) {
      setForm({
        title: editingTask.title,
        dayName: editingTask.dayName,
        taskDate: editingTask.taskDate,
        incomingRegNo: editingTask.incomingRegNo,
        outgoingRegNo: editingTask.outgoingRegNo,
        taskType: editingTask.taskType,
        assignedEmployeeId: editingTask.assignedEmployeeId,
        status: editingTask.status,
        notes: editingTask.notes,
      });
    } else {
      const currentDate = getTodayISO();
      setForm({
        title: '',
        dayName: getArabicDayName(currentDate),
        taskDate: currentDate,
        incomingRegNo: '',
        outgoingRegNo: '',
        taskType: TASK_TYPES[0],
        assignedEmployeeId: fallbackEmpId,
        status: 'قيد التنفيذ',
        notes: '',
      });
    }
  }, [isOpen, editingTask, employees, defaultEmployeeId]);

  if (!isOpen) return null;

  const isLockedForEmployee =
    !isManagerView && editingTask !== null && editingTask.status === 'أكتملت';

  const handleDateChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      taskDate: value,
      dayName: value ? getArabicDayName(value) : prev.dayName,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedForEmployee) return;
    setError(null);
    setSaving(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ المهمة.');
    } finally {
      setSaving(false);
    }
  };

  const selectableEmployees = employees.filter(
    (e) => e.isActive || e.id === form.assignedEmployeeId
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B21]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-[#E2E8EB] rounded-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8EB]">
          <h2 id="task-modal-title" className="text-lg font-semibold text-[#0D1B21]">
            {editingTask ? 'تعديل بيانات المهمة' : 'تسجيل مهمة جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#4B5F68] hover:bg-[#F6F8F9] hover:text-[#0D1B21] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {isLockedForEmployee && (
            <div className="p-3.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#15803D] flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>هذه المهمة مكتملة ومعتمدة. يتطلب تعديلها أو إعادة فتحها صلاحية رئيس القسم.</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          {/* Task Name */}
          <div>
            <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
              اسم المهمة <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              type="text"
              required
              disabled={isLockedForEmployee}
              maxLength={SCHEMA_LIMITS.taskTitle.max}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="مثال: إعداد مذكرة احتياج مكتبي لدائرة الشؤون الإدارية"
              className="w-full h-11 px-3.5 text-sm border border-[#CBD5DA] rounded-md bg-white disabled:bg-[#F6F8F9] focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
            />
          </div>

          {/* Date & Day */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
                التاريخ <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                type="date"
                required
                disabled={isLockedForEmployee}
                value={form.taskDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-[#CBD5DA] rounded-md bg-white disabled:bg-[#F6F8F9] focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
                اليوم <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                required
                disabled={isLockedForEmployee}
                value={form.dayName}
                onChange={(e) => setForm((p) => ({ ...p, dayName: e.target.value as DayName }))}
                className="w-full h-11 px-3.5 text-sm border border-[#CBD5DA] rounded-md bg-white disabled:bg-[#F6F8F9] focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
              >
                {DAY_NAMES.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Incoming & Outgoing Registry Numbers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
                رقم القيد الوارد
              </label>
              <input
                type="text"
                disabled={isLockedForEmployee}
                maxLength={SCHEMA_LIMITS.incomingRegNo.max}
                value={form.incomingRegNo}
                onChange={(e) => setForm((p) => ({ ...p, incomingRegNo: e.target.value }))}
                placeholder="مثال: و-2026-1204"
                className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-[#CBD5DA] rounded-md bg-white disabled:bg-[#F6F8F9] focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
                رقم القيد الصادر
              </label>
              <input
                type="text"
                disabled={isLockedForEmployee}
                maxLength={SCHEMA_LIMITS.outgoingRegNo.max}
                value={form.outgoingRegNo}
                onChange={(e) => setForm((p) => ({ ...p, outgoingRegNo: e.target.value }))}
                placeholder="مثال: ص-2026-0942"
                className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-[#CBD5DA] rounded-md bg-white disabled:bg-[#F6F8F9] focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
              />
            </div>
          </div>

          {/* Task Type & Assigned Employee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
                نوع المهمة <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                required
                disabled={isLockedForEmployee}
                value={form.taskType}
                onChange={(e) => setForm((p) => ({ ...p, taskType: e.target.value as TaskType }))}
                className="w-full h-11 px-3.5 text-sm border border-[#CBD5DA] rounded-md bg-white disabled:bg-[#F6F8F9] focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
              >
                {TASK_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
                الموظف المسندة إليه <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                required
                disabled={isLockedForEmployee || selectableEmployees.length === 0}
                value={form.assignedEmployeeId}
                onChange={(e) =>
                  setForm((p) => ({ ...p, assignedEmployeeId: e.target.value }))
                }
                className="w-full h-11 px-3.5 text-sm border border-[#CBD5DA] rounded-md bg-white disabled:bg-[#F6F8F9] focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
              >
                {selectableEmployees.length === 0 ? (
                  <option value="">لا يوجد موظفون مضافون بعد</option>
                ) : (
                  selectableEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} — {emp.employeeCode}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
              حالة المهمة <span className="text-[#B91C1C]">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {TASK_STATUSES.map((status) => {
                const active = form.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    disabled={isLockedForEmployee}
                    onClick={() => setForm((p) => ({ ...p, status: status as TaskStatus }))}
                    className={`min-h-[42px] px-3 py-2 text-sm font-medium rounded-md border transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                      active
                        ? 'bg-[#0E6B5C] border-[#0E6B5C] text-white'
                        : 'bg-white border-[#CBD5DA] text-[#0D1B21] hover:bg-[#F6F8F9]'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
              ملاحظات وإجراءات إضافية
            </label>
            <textarea
              rows={3}
              disabled={isLockedForEmployee}
              maxLength={SCHEMA_LIMITS.notes.max}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="أي تفاصيل أو متابعات ذات صلة بالمهمة..."
              className="w-full p-3.5 text-sm border border-[#CBD5DA] rounded-md bg-white disabled:bg-[#F6F8F9] focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8EB]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#4B5F68] hover:text-[#0D1B21] hover:bg-[#F6F8F9] rounded-md transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            {!isLockedForEmployee && (
              <button
                type="submit"
                disabled={saving || selectableEmployees.length === 0}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                {saving ? 'جاري الحفظ...' : editingTask ? 'حفظ التعديلات' : 'حفظ المهمة'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
