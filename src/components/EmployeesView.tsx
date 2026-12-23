import { useState } from 'react';
import { BarChart3, Link2Off, Pencil, Plus, Trash2, UserCheck, UserX } from 'lucide-react';
import { Employee, EmployeePerformanceSummary } from '../types';

interface EmployeesViewProps {
  summaries: EmployeePerformanceSummary[];
  onAddEmployee: () => void;
  onEditEmployee: (employee: Employee) => void;
  onToggleActive: (employee: Employee) => Promise<void>;
  onDeleteEmployee: (employee: Employee) => Promise<void>;
  onUnlinkEmployee?: (employee: Employee) => Promise<void>;
  onViewEmployeeReport: (employeeId: string) => void;
}

export function EmployeesView({
  summaries,
  onAddEmployee,
  onEditEmployee,
  onToggleActive,
  onDeleteEmployee,
  onUnlinkEmployee,
  onViewEmployeeReport,
}: EmployeesViewProps) {
  const [confirmDelete, setConfirmDelete] = useState<Employee | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleToggle = async (emp: Employee) => {
    setBusyId(emp.id);
    try {
      await onToggleActive(emp);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (emp: Employee) => {
    setBusyId(emp.id);
    try {
      await onDeleteEmployee(emp);
      setConfirmDelete(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0D1B21]">إدارة الموظفين ومتابعة الإنجاز</h2>
          <p className="text-sm text-[#4B5F68] mt-0.5">
            إضافة الموظفين بالاسم وكلمة المرور ومتابعة مؤشر الإنجاز لكل موظف بشكل مباشر.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddEmployee}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة موظف جديد</span>
        </button>
      </div>

      {summaries.length === 0 ? (
        <div className="bg-white border border-[#E2E8EB] rounded-lg p-12 text-center space-y-3">
          <h3 className="text-base font-semibold text-[#0D1B21]">لم يتم إضافة موظفين بعد</h3>
          <p className="text-sm text-[#4B5F68] max-w-md mx-auto">
            ابدأ بإضافة موظفي دائرة الشؤون الإدارية والمالية لتتمكن من إسناد المهام ومتابعة مؤشر الإنجاز والتقارير.
          </p>
          <button
            type="button"
            onClick={onAddEmployee}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] rounded-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة أول موظف</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {summaries.map(({ employee, total, completed, inProgress, postponed, completionRate }) => (
            <div
              key={employee.id}
              className="bg-white border border-[#E2E8EB] rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#0D1B21] truncate">
                      {employee.fullName}
                    </h3>
                    <p className="text-xs text-[#4B5F68] mt-0.5 truncate">
                      {employee.jobTitle} · <span className="font-mono tabular-nums">{employee.employeeCode}</span>
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                      employee.isActive ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {employee.isActive ? 'نشط' : 'غير نشط'}
                  </span>
                </div>

                <p className="text-xs text-[#4B5F68]">
                  {employee.linkedUid
                    ? 'جهاز الموظف مرتبط (تزامن مباشر)'
                    : employee.hasPassword
                      ? 'كلمة المرور مفعّلة · بانتظار ربط جهاز الموظف'
                      : 'بدون كلمة مرور'}
                </p>

                {/* Completion Progress */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#4B5F68]">مؤشر الإنجاز</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0D1B21]">
                      {completionRate}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#EBF0F2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0E6B5C] transition-[width] duration-300"
                      style={{ width: `${completionRate}%` }}
                    />
                  </div>
                </div>

                {/* Unboxed Compact Stats */}
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#E2E8EB] text-center">
                  <div>
                    <p className="text-xs text-[#4B5F68]">الكل</p>
                    <p className="text-sm font-semibold font-mono tabular-nums text-[#0D1B21]">
                      {total}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#4B5F68]">أكتملت</p>
                    <p className="text-sm font-semibold font-mono tabular-nums text-[#15803D]">
                      {completed}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#4B5F68]">تنفيذ</p>
                    <p className="text-sm font-semibold font-mono tabular-nums text-[#B45309]">
                      {inProgress}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#4B5F68]">مؤجلة</p>
                    <p className="text-sm font-semibold font-mono tabular-nums text-[#B91C1C]">
                      {postponed}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E8EB]">
                <button
                  type="button"
                  onClick={() => onViewEmployeeReport(employee.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E6B5C] hover:text-[#095246] cursor-pointer whitespace-nowrap"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>عرض المهام والتقرير</span>
                </button>

                <div className="flex items-center gap-1">
                  {employee.linkedUid && onUnlinkEmployee && (
                    <button
                      type="button"
                      disabled={busyId === employee.id}
                      onClick={() => onUnlinkEmployee(employee)}
                      title="فك ربط جهاز الموظف"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#4B5F68] hover:text-[#B45309] hover:bg-[#FFFBEB] cursor-pointer"
                    >
                      <Link2Off className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditEmployee(employee)}
                    title="تعديل بيانات الموظف"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#4B5F68] hover:text-[#0E6B5C] hover:bg-[#EBF4F2] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === employee.id}
                    onClick={() => handleToggle(employee)}
                    title={employee.isActive ? 'تعطيل مؤقت' : 'تفعيل الموظف'}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#4B5F68] hover:text-[#0D1B21] hover:bg-[#F6F8F9] cursor-pointer"
                  >
                    {employee.isActive ? (
                      <UserX className="w-4 h-4" />
                    ) : (
                      <UserCheck className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(employee)}
                    title="حذف الموظف"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#4B5F68] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B21]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-[#E2E8EB] rounded-lg p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#0D1B21]">تأكيد حذف الموظف</h3>
            <p className="text-sm text-[#4B5F68] leading-relaxed">
              هل تريد حذف سجل الموظف «{confirmDelete.fullName}» من الدليل؟ ستبقى المهام المسجلة سابقاً محفوظة لأغراض الأرشفة والتقارير.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm font-medium text-[#4B5F68] hover:bg-[#F6F8F9] rounded-md cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={busyId === confirmDelete.id}
                onClick={() => handleDelete(confirmDelete)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {busyId === confirmDelete.id ? 'جاري الحذف...' : 'حذف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
