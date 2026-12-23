import { ArrowLeft, Database, Pencil, Plus, UserPlus } from 'lucide-react';
import { EmployeePerformanceSummary, TaskItem } from '../types';
import { computeCompletionRate } from '../lib/utils';
import { StatusIndicator } from './StatusIndicator';

interface OverviewViewProps {
  isManagerView: boolean;
  departmentHeadName: string;
  onEditDepartmentHead?: () => void;
  tasks: TaskItem[];
  employeeSummaries: EmployeePerformanceSummary[];
  onAddTask: () => void;
  onAddEmployee: () => void;
  onOpenTasks: () => void;
  onOpenReports: () => void;
  onViewEmployeeReport: (employeeId: string) => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
  hasAnyEmployees: boolean;
}

export function OverviewView({
  isManagerView,
  departmentHeadName,
  onEditDepartmentHead,
  tasks,
  employeeSummaries,
  onAddTask,
  onAddEmployee,
  onOpenTasks,
  onOpenReports,
  onViewEmployeeReport,
  onSeedSampleData,
  seeding,
  hasAnyEmployees,
}: OverviewViewProps) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'أكتملت').length;
  const inProgress = tasks.filter((t) => t.status === 'قيد التنفيذ').length;
  const postponed = tasks.filter((t) => t.status === 'مؤجلة').length;
  const completionRate = computeCompletionRate(completed, total);
  const recentTasks = tasks.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Top Action Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0E6B5C]">
            دائرة الشؤون الإدارية والمالية · بلدية شمال الباطنة
          </p>
          <h2 className="text-2xl font-bold text-[#0D1B21] mt-1">
            {isManagerView ? 'لوحة متابعة رئيس القسم' : 'مساحة مهام الموظف'}
          </h2>
          <div className="flex items-center gap-2 mt-1 text-sm text-[#4B5F68]">
            <span>
              رئيس القسم: <strong className="font-semibold text-[#0D1B21]">{departmentHeadName}</strong>
            </span>
            {isManagerView && onEditDepartmentHead && (
              <button
                type="button"
                onClick={onEditDepartmentHead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0E6B5C] hover:text-[#095246] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>تغيير</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isManagerView && (
            <button
              type="button"
              onClick={onAddEmployee}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0D1B21] bg-white border border-[#CBD5DA] hover:bg-[#F6F8F9] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة موظف</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddTask}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل مهمة جديدة</span>
          </button>
        </div>
      </div>

      {/* Onboarding Empty State (explicit user-triggered sample seed) */}
      {isManagerView && !hasAnyEmployees && total === 0 && (
        <div className="bg-white border border-[#E2E8EB] rounded-lg p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h3 className="text-base font-semibold text-[#0D1B21]">
              مرحباً بك في برنامج مهامي
            </h3>
            <p className="text-sm text-[#4B5F68] leading-relaxed">
              لا توجد سجلات موظفين أو مهام حتى الآن. يمكنك البدء بإضافة الموظفين الفعليين مباشرة، أو تحميل مجموعة بيانات تجريبية (4 موظفين و6 مهام) لاستعراض مؤشر الإنجاز والتقارير.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSampleData}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0E6B5C] bg-[#EBF4F2] hover:bg-[#DCECE9] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'جاري التحميل...' : 'تحميل بيانات تجريبية'}</span>
            </button>
            <button
              type="button"
              onClick={onAddEmployee}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة أول موظف</span>
            </button>
          </div>
        </div>
      )}

      {/* Full-Width 4-Column KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8EB] rounded-lg p-5">
          <p className="text-xs font-medium text-[#4B5F68]">إجمالي المهام</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-[#0D1B21] mt-2">{total}</p>
          <p className="text-xs text-[#4B5F68] mt-1">مهام مسندة ومسجلة</p>
        </div>

        <div className="bg-white border border-[#E2E8EB] rounded-lg p-5">
          <p className="text-xs font-medium text-[#4B5F68]">أكتملت</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-[#15803D] mt-2">{completed}</p>
          <p className="text-xs text-[#4B5F68] mt-1">منجزة ومعتمدة</p>
        </div>

        <div className="bg-white border border-[#E2E8EB] rounded-lg p-5">
          <p className="text-xs font-medium text-[#4B5F68]">قيد التنفيذ / مؤجلة</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-[#B45309] mt-2">
            {inProgress}
            <span className="text-base font-normal text-[#4B5F68] mx-1.5">/</span>
            <span className="text-[#B91C1C]">{postponed}</span>
          </p>
          <p className="text-xs text-[#4B5F68] mt-1">قيد المتابعة المستمرة</p>
        </div>

        <div className="bg-[#0F2933] text-white rounded-lg p-5">
          <p className="text-xs font-medium text-[#D7EFEA]">مؤشر الإنجاز</p>
          <p className="text-3xl font-bold font-mono tabular-nums mt-2">{completionRate}%</p>
          <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-[#38B29D] transition-[width] duration-300"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Tasks */}
        <div className={`${isManagerView ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-[#E2E8EB] rounded-lg overflow-hidden`}>
          <div className="px-5 py-4 border-b border-[#E2E8EB] flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#0D1B21]">أحدث المهام المسجلة</h3>
            <button
              type="button"
              onClick={onOpenTasks}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E6B5C] hover:text-[#095246] cursor-pointer whitespace-nowrap"
            >
              <span>عرض السجل الكامل</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentTasks.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5F68]">
              لا توجد مهام مسجلة حالياً. انقر على «تسجيل مهمة جديدة» للبدء.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8EB]">
              {recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-[#F9FBFC] transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-[#0D1B21] truncate">{task.title}</p>
                    <p className="text-xs text-[#4B5F68]">
                      {task.assignedEmployeeName} · {task.taskType} ·{' '}
                      <span className="font-mono tabular-nums">{task.taskDate}</span>
                      {task.incomingRegNo ? ` · وارد ${task.incomingRegNo}` : ''}
                    </p>
                  </div>
                  <StatusIndicator status={task.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Employee Achievement Index (Manager Only) */}
        {isManagerView && (
          <div className="lg:col-span-5 bg-white border border-[#E2E8EB] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8EB] flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#0D1B21]">مؤشر إنجاز الموظفين</h3>
              <button
                type="button"
                onClick={onOpenReports}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E6B5C] hover:text-[#095246] cursor-pointer whitespace-nowrap"
              >
                <span>التقارير والإحصائيات</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
            {employeeSummaries.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#4B5F68]">
                أضف الموظفين لمتابعة مؤشر إنجاز كل موظف هنا.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8EB]">
                {employeeSummaries.slice(0, 6).map((s) => (
                  <button
                    key={s.employee.id}
                    type="button"
                    onClick={() => onViewEmployeeReport(s.employee.id)}
                    className="w-full text-right px-5 py-3.5 hover:bg-[#F9FBFC] transition-colors cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#0D1B21] truncate">
                        {s.employee.fullName}
                      </span>
                      <span className="text-xs font-mono font-semibold tabular-nums text-[#0E6B5C] whitespace-nowrap">
                        {s.completionRate}% ({s.completed}/{s.total})
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#EBF0F2] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0E6B5C]"
                        style={{ width: `${s.completionRate}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
