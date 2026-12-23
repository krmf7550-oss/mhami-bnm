import { useState } from 'react';
import { Lock, Pencil, Search, Trash2 } from 'lucide-react';
import { TASK_STATUSES, TaskItem, TaskStatus } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface TasksTableProps {
  tasks: TaskItem[];
  isManagerView: boolean;
  onEdit: (task: TaskItem) => void;
  onQuickStatus: (task: TaskItem, status: TaskStatus) => Promise<void>;
  onDelete: (task: TaskItem) => Promise<void>;
  emptyTitle?: string;
  emptyDescription?: string;
  onAddFirst?: () => void;
}

export function TasksTable({
  tasks,
  isManagerView,
  onEdit,
  onQuickStatus,
  onDelete,
  emptyTitle = 'لا توجد مهام مطابقة',
  emptyDescription = 'لم يتم العثور على مهام ضمن معايير البحث أو الفترة المحددة.',
  onAddFirst,
}: TasksTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const normalized = searchTerm.trim().toLowerCase();
  const visibleTasks = normalized
    ? tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(normalized) ||
          t.incomingRegNo.toLowerCase().includes(normalized) ||
          t.outgoingRegNo.toLowerCase().includes(normalized) ||
          t.assignedEmployeeName.toLowerCase().includes(normalized) ||
          t.taskType.toLowerCase().includes(normalized)
      )
    : tasks;

  const handleStatusChange = async (task: TaskItem, status: TaskStatus) => {
    if (status === task.status) return;
    setBusyId(task.id);
    try {
      await onQuickStatus(task, status);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async (task: TaskItem) => {
    setBusyId(task.id);
    try {
      await onDelete(task);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white border border-[#E2E8EB] rounded-lg overflow-hidden">
      {/* Search Bar */}
      <div className="p-4 border-b border-[#E2E8EB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#4B5F68] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث باسم المهمة، رقم القيد، أو الموظف..."
            className="w-full h-10 pr-9 pl-3 text-sm border border-[#CBD5DA] rounded-md bg-[#F6F8F9] focus:bg-white focus:outline-none focus:border-[#0E6B5C]"
          />
        </div>
        <p className="text-xs text-[#4B5F68] tabular-nums">
          عدد النتائج: <strong className="text-[#0D1B21]">{visibleTasks.length}</strong> مهمة
        </p>
      </div>

      {visibleTasks.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <p className="text-base font-semibold text-[#0D1B21]">{emptyTitle}</p>
          <p className="text-sm text-[#4B5F68] max-w-md mx-auto">{emptyDescription}</p>
          {onAddFirst && (
            <button
              type="button"
              onClick={onAddFirst}
              className="mt-2 inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] rounded-md transition-colors cursor-pointer"
            >
              تسجيل أول مهمة
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-[#F6F8F9] border-b border-[#E2E8EB] text-xs font-semibold text-[#4B5F68]">
                  <th className="py-3 px-4 whitespace-nowrap">اليوم</th>
                  <th className="py-3 px-4 whitespace-nowrap">التاريخ</th>
                  <th className="py-3 px-4 min-w-[220px]">اسم المهمة</th>
                  <th className="py-3 px-4 whitespace-nowrap">القيد الوارد</th>
                  <th className="py-3 px-4 whitespace-nowrap">القيد الصادر</th>
                  <th className="py-3 px-4 whitespace-nowrap">نوع المهمة</th>
                  <th className="py-3 px-4 whitespace-nowrap">الموظف المسندة إليه</th>
                  <th className="py-3 px-4 whitespace-nowrap">حالة المهمة</th>
                  <th className="py-3 px-4 whitespace-nowrap no-print">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8EB] text-sm">
                {visibleTasks.map((task) => {
                  const locked = !isManagerView && task.status === 'أكتملت';
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-[#F9FBFC] transition-colors align-middle"
                    >
                      <td className="py-3 px-4 whitespace-nowrap text-[#4B5F68]">
                        {task.dayName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs tabular-nums text-[#4B5F68]">
                        {task.taskDate}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#0D1B21] leading-snug">{task.title}</p>
                        {task.notes && (
                          <p className="text-xs text-[#4B5F68] mt-0.5 line-clamp-1">{task.notes}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs tabular-nums text-[#0D1B21]">
                        {task.incomingRegNo || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs tabular-nums text-[#0D1B21]">
                        {task.outgoingRegNo || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#4B5F68]">
                        {task.taskType}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#0D1B21]">
                        {task.assignedEmployeeName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {locked ? (
                          <div className="inline-flex items-center gap-1.5">
                            <StatusIndicator status={task.status} />
                            <Lock className="w-3.5 h-3.5 text-[#4B5F68]" aria-label="معتمدة" />
                          </div>
                        ) : (
                          <select
                            aria-label={`تغيير حالة المهمة ${task.title}`}
                            disabled={busyId === task.id}
                            value={task.status}
                            onChange={(e) =>
                              handleStatusChange(task, e.target.value as TaskStatus)
                            }
                            className={`h-8 px-2 text-xs font-semibold rounded-md border bg-white cursor-pointer focus:outline-none focus:border-[#0E6B5C] ${
                              task.status === 'أكتملت'
                                ? 'text-[#15803D] border-[#BBF7D0]'
                                : task.status === 'قيد التنفيذ'
                                  ? 'text-[#B45309] border-[#FDE68A]'
                                  : 'text-[#B91C1C] border-[#FECACA]'
                            }`}
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s} value={s} className="text-[#0D1B21]">
                                {s}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap no-print">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(task)}
                            title={locked ? 'عرض تفاصيل المهمة' : 'تعديل المهمة'}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#4B5F68] hover:text-[#0E6B5C] hover:bg-[#EBF4F2] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {!locked && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(task.id)}
                              title="حذف المهمة"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#4B5F68] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Card List */}
          <div className="lg:hidden divide-y divide-[#E2E8EB]">
            {visibleTasks.map((task) => {
              const locked = !isManagerView && task.status === 'أكتملت';
              return (
                <div key={task.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-[#4B5F68] tabular-nums">
                        {task.dayName} · <span className="font-mono">{task.taskDate}</span> · {task.taskType}
                      </p>
                      <h3 className="text-sm font-semibold text-[#0D1B21] leading-snug">
                        {task.title}
                      </h3>
                    </div>
                    <StatusIndicator status={task.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-[#4B5F68]">
                    <div>
                      <span className="block">الموظف المسندة إليه</span>
                      <span className="text-[#0D1B21] font-medium">{task.assignedEmployeeName}</span>
                    </div>
                    <div>
                      <span className="block">الوارد / الصادر</span>
                      <span className="font-mono tabular-nums text-[#0D1B21]">
                        {task.incomingRegNo || '—'} / {task.outgoingRegNo || '—'}
                      </span>
                    </div>
                  </div>

                  {task.notes && (
                    <p className="text-xs text-[#4B5F68] leading-relaxed">{task.notes}</p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1 no-print">
                    {!locked ? (
                      <select
                        aria-label={`تغيير حالة ${task.title}`}
                        disabled={busyId === task.id}
                        value={task.status}
                        onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                        className="h-9 px-2.5 text-xs font-medium rounded-md border border-[#CBD5DA] bg-white text-[#0D1B21]"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-[#4B5F68]">
                        <Lock className="w-3.5 h-3.5" />
                        معتمدة
                      </span>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(task)}
                        className="min-h-[38px] px-3 text-xs font-medium text-[#0E6B5C] bg-[#EBF4F2] rounded-md cursor-pointer"
                      >
                        {locked ? 'عرض' : 'تعديل'}
                      </button>
                      {!locked && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(task.id)}
                          className="min-h-[38px] px-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] rounded-md cursor-pointer"
                        >
                          حذف
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (() => {
        const target = tasks.find((t) => t.id === confirmDeleteId);
        if (!target) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B21]/50 p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-sm bg-white border border-[#E2E8EB] rounded-lg p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#0D1B21]">تأكيد حذف المهمة</h3>
              <p className="text-sm text-[#4B5F68] leading-relaxed">
                هل أنت متأكد من حذف المهمة «{target.title}»؟ لا يمكن التراجع عن هذا الإجراء.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-4 py-2 text-sm font-medium text-[#4B5F68] hover:bg-[#F6F8F9] rounded-md cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={busyId === target.id}
                  onClick={() => handleConfirmDelete(target)}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-60 rounded-md cursor-pointer"
                >
                  {busyId === target.id ? 'جاري الحذف...' : 'تأكيد الحذف'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
