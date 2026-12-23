import { Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DateRange,
  Employee,
  EmployeePerformanceSummary,
  PeriodPreset,
  TASK_TYPES,
  TaskItem,
  TaskStatus,
  TaskType,
} from '../types';
import {
  PERIOD_LABELS,
  computeCompletionRate,
  exportTasksToCSV,
  formatDateArabic,
  getTodayISO,
} from '../lib/utils';
import { PeriodFilterBar } from './PeriodFilterBar';
import { StatusIndicator } from './StatusIndicator';

interface ReportsViewProps {
  title: string;
  subtitle: string;
  isManagerView: boolean;
  departmentHeadName: string;
  tasks: TaskItem[];
  allFilteredEmployees: EmployeePerformanceSummary[];
  employees: Employee[];
  period: PeriodPreset;
  onPeriodChange: (p: PeriodPreset) => void;
  customRange: DateRange;
  onCustomRangeChange: (r: DateRange) => void;
  activeRange: DateRange;
  employeeFilter: string;
  onEmployeeFilterChange?: (id: string) => void;
  typeFilter: TaskType | 'all';
  onTypeFilterChange: (t: TaskType | 'all') => void;
  statusFilter: TaskStatus | 'all';
  onStatusFilterChange: (s: TaskStatus | 'all') => void;
}

const STATUS_COLORS: Record<TaskStatus, string> = {
  أكتملت: '#15803D',
  'قيد التنفيذ': '#D97706',
  مؤجلة: '#B91C1C',
};

export function ReportsView({
  title,
  subtitle,
  isManagerView,
  departmentHeadName,
  tasks,
  allFilteredEmployees,
  employees,
  period,
  onPeriodChange,
  customRange,
  onCustomRangeChange,
  activeRange,
  employeeFilter,
  onEmployeeFilterChange,
  typeFilter,
  onTypeFilterChange,
  statusFilter,
  onStatusFilterChange,
}: ReportsViewProps) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'أكتملت').length;
  const inProgress = tasks.filter((t) => t.status === 'قيد التنفيذ').length;
  const postponed = tasks.filter((t) => t.status === 'مؤجلة').length;
  const completionRate = computeCompletionRate(completed, total);

  const selectedEmployeeName =
    employeeFilter !== 'all'
      ? employees.find((e) => e.id === employeeFilter)?.fullName || ''
      : 'جميع الموظفين';

  const statusData = [
    { name: 'أكتملت', value: completed, color: STATUS_COLORS['أكتملت'] },
    { name: 'قيد التنفيذ', value: inProgress, color: STATUS_COLORS['قيد التنفيذ'] },
    { name: 'مؤجلة', value: postponed, color: STATUS_COLORS['مؤجلة'] },
  ].filter((d) => d.value > 0);

  const typeData = TASK_TYPES.map((type) => {
    const items = tasks.filter((t) => t.taskType === type);
    const done = items.filter((t) => t.status === 'أكتملت').length;
    return {
      name: type,
      الإجمالي: items.length,
      المكتملة: done,
    };
  }).filter((d) => d.الإجمالي > 0);

  const employeeChartData = allFilteredEmployees
    .filter((s) => s.total > 0)
    .map((s) => ({
      name: s.employee.fullName.split(' ').slice(0, 2).join(' '),
      مكتملة: s.completed,
      'قيد التنفيذ': s.inProgress,
      مؤجلة: s.postponed,
      معدل: s.completionRate,
    }));

  const handleExportCSV = () => {
    const label = isManagerView ? `تقرير_مهامي_${selectedEmployeeName.replace(/\s+/g, '_')}` : 'تقريري_مهامي';
    exportTasksToCSV(tasks, `${label}_${getTodayISO()}.csv`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print-container">
      {/* Official Print Header */}
      <div className="print-only border-b-2 border-[#0F2933] pb-4 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-bold text-[#0F2933]">سلطنة عُمان — بلدية شمال الباطنة</p>
            <p className="text-xs text-[#4B5F68]">دائرة الشؤون الإدارية والمالية · برنامج مهامي</p>
            <p className="text-xs text-[#0D1B21] mt-0.5">رئيس القسم: {departmentHeadName}</p>
          </div>
          <div className="text-left text-xs text-[#4B5F68] tabular-nums">
            <p>تاريخ الطباعة: {formatDateArabic(getTodayISO())}</p>
            <p>
              الفترة: {PERIOD_LABELS[period]}
              {activeRange.from && activeRange.to ? ` (${activeRange.from} إلى ${activeRange.to})` : ''}
            </p>
          </div>
        </div>
        <h1 className="text-xl font-bold text-[#0D1B21] mt-3">
          {title} {isManagerView ? `— ${selectedEmployeeName}` : ''}
        </h1>
      </div>

      {/* Screen Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl font-bold text-[#0D1B21]">{title}</h2>
          <p className="text-sm text-[#4B5F68] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={tasks.length === 0}
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0D1B21] bg-white border border-[#CBD5DA] hover:bg-[#F6F8F9] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>تصدير Excel</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة التقرير</span>
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <PeriodFilterBar
        period={period}
        onPeriodChange={onPeriodChange}
        customRange={customRange}
        onCustomRangeChange={onCustomRangeChange}
        employeeFilter={isManagerView ? employeeFilter : undefined}
        onEmployeeFilterChange={isManagerView ? onEmployeeFilterChange : undefined}
        employees={isManagerView ? employees : undefined}
        typeFilter={typeFilter}
        onTypeFilterChange={onTypeFilterChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
      />

      {/* Executive KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E2E8EB] rounded-lg p-4">
          <p className="text-xs text-[#4B5F68]">إجمالي المهام</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0D1B21] mt-1">{total}</p>
        </div>
        <div className="bg-white border border-[#E2E8EB] rounded-lg p-4">
          <p className="text-xs text-[#4B5F68]">أكتملت</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#15803D] mt-1">{completed}</p>
        </div>
        <div className="bg-white border border-[#E2E8EB] rounded-lg p-4">
          <p className="text-xs text-[#4B5F68]">قيد التنفيذ</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#B45309] mt-1">{inProgress}</p>
        </div>
        <div className="bg-white border border-[#E2E8EB] rounded-lg p-4">
          <p className="text-xs text-[#4B5F68]">مؤجلة</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#B91C1C] mt-1">{postponed}</p>
        </div>
        <div className="bg-[#0F2933] text-white rounded-lg p-4 col-span-2 lg:col-span-1">
          <p className="text-xs text-[#D7EFEA]">مؤشر الإنجاز العام</p>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">{completionRate}%</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 no-print">
        <div className="lg:col-span-7 bg-white border border-[#E2E8EB] rounded-lg p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#0D1B21]">توزيع المهام حسب النوع</h3>
            <p className="text-xs text-[#4B5F68]">مقارنة إجمالي المهام مقابل المكتملة لكل تصنيف</p>
          </div>
          {typeData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-sm text-[#4B5F68]">
              لا توجد بيانات كافية لعرض الرسم البياني في هذه الفترة.
            </div>
          ) : (
            <div className="h-[260px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B5F68' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5F68' }} />
                  <Tooltip />
                  <Bar dataKey="الإجمالي" fill="#0F2933" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="المكتملة" fill="#0E6B5C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8EB] rounded-lg p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#0D1B21]">توزيع الحالات</h3>
            <p className="text-xs text-[#4B5F68]">نسبة كل حالة من إجمالي المهام المفلترة</p>
          </div>
          {statusData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-sm text-[#4B5F68]">
              لا توجد بيانات كافية في الفترة المحددة.
            </div>
          ) : (
            <div className="h-[260px] w-full flex flex-col items-center justify-center">
              <div className="w-full h-[200px]" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#0D1B21]">
                {statusData.map((entry) => (
                  <span key={entry.name} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm inline-block"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span>
                      {entry.name}: <strong className="font-mono tabular-nums">{entry.value}</strong>
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Department Head: Per-Employee Performance Table & Chart */}
      {isManagerView && allFilteredEmployees.length > 0 && (
        <div className="bg-white border border-[#E2E8EB] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8EB]">
            <h3 className="text-base font-semibold text-[#0D1B21]">تقرير مؤشر الإنجاز لكل موظف</h3>
            <p className="text-xs text-[#4B5F68] mt-0.5">
              الفترة: {PERIOD_LABELS[period]}
              {activeRange.from && activeRange.to ? ` · ${activeRange.from} إلى ${activeRange.to}` : ''}
            </p>
          </div>

          {employeeChartData.length > 0 && (
            <div className="p-5 border-b border-[#E2E8EB] no-print" dir="ltr">
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={employeeChartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8EB" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4B5F68' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5F68' }} />
                    <Tooltip />
                    <Bar dataKey="مكتملة" stackId="a" fill="#15803D" />
                    <Bar dataKey="قيد التنفيذ" stackId="a" fill="#D97706" />
                    <Bar dataKey="مؤجلة" stackId="a" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-[#F6F8F9] border-b border-[#E2E8EB] text-xs font-semibold text-[#4B5F68]">
                  <th className="py-3 px-4 whitespace-nowrap">الموظف</th>
                  <th className="py-3 px-4 whitespace-nowrap">الرقم الوظيفي</th>
                  <th className="py-3 px-4 whitespace-nowrap">الإجمالي</th>
                  <th className="py-3 px-4 whitespace-nowrap">أكتملت</th>
                  <th className="py-3 px-4 whitespace-nowrap">قيد التنفيذ</th>
                  <th className="py-3 px-4 whitespace-nowrap">مؤجلة</th>
                  <th className="py-3 px-4 min-w-[160px]">مؤشر الإنجاز</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8EB] text-sm">
                {allFilteredEmployees.map((s) => (
                  <tr key={s.employee.id} className="hover:bg-[#F9FBFC]">
                    <td className="py-3 px-4 font-medium text-[#0D1B21] whitespace-nowrap">
                      {s.employee.fullName}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#4B5F68] whitespace-nowrap">
                      {s.employee.employeeCode}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#0D1B21]">{s.total}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#15803D] font-medium">
                      {s.completed}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#B45309] font-medium">
                      {s.inProgress}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#B91C1C] font-medium">
                      {s.postponed}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2 bg-[#EBF0F2] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0E6B5C]"
                            style={{ width: `${s.completionRate}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#0D1B21] w-9 text-left">
                          {s.completionRate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed Printable Task Log */}
      <div className="bg-white border border-[#E2E8EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8EB]">
          <h3 className="text-base font-semibold text-[#0D1B21]">كشف المهام التفصيلي</h3>
        </div>
        {tasks.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#4B5F68]">لا توجد مهام مسجلة ضمن الفترة المحددة.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-[#F6F8F9] border-b border-[#E2E8EB] text-xs font-semibold text-[#4B5F68]">
                  <th className="py-2.5 px-4 whitespace-nowrap">اليوم / التاريخ</th>
                  <th className="py-2.5 px-4">اسم المهمة</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">القيد الوارد</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">القيد الصادر</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">النوع</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">الموظف</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8EB] text-sm">
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 px-4 whitespace-nowrap text-xs text-[#4B5F68]">
                      {t.dayName} · <span className="font-mono tabular-nums">{t.taskDate}</span>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0D1B21]">{t.title}</td>
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      {t.incomingRegNo || '—'}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      {t.outgoingRegNo || '—'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap text-[#4B5F68]">{t.taskType}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap text-[#0D1B21]">
                      {t.assignedEmployeeName}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <StatusIndicator status={t.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
