import {
  DateRange,
  Employee,
  PeriodPreset,
  TASK_STATUSES,
  TASK_TYPES,
  TaskStatus,
  TaskType,
} from '../types';
import { PERIOD_LABELS } from '../lib/utils';

interface PeriodFilterBarProps {
  period: PeriodPreset;
  onPeriodChange: (p: PeriodPreset) => void;
  customRange: DateRange;
  onCustomRangeChange: (r: DateRange) => void;
  employeeFilter?: string;
  onEmployeeFilterChange?: (id: string) => void;
  employees?: Employee[];
  typeFilter: TaskType | 'all';
  onTypeFilterChange: (t: TaskType | 'all') => void;
  statusFilter: TaskStatus | 'all';
  onStatusFilterChange: (s: TaskStatus | 'all') => void;
}

const PRESETS: PeriodPreset[] = ['today', 'week', 'month', 'quarter', 'year', 'all', 'custom'];

export function PeriodFilterBar({
  period,
  onPeriodChange,
  customRange,
  onCustomRangeChange,
  employeeFilter,
  onEmployeeFilterChange,
  employees,
  typeFilter,
  onTypeFilterChange,
  statusFilter,
  onStatusFilterChange,
}: PeriodFilterBarProps) {
  return (
    <div className="bg-white border border-[#E2E8EB] rounded-lg p-4 space-y-3 no-print">
      {/* Segmented Period Selector */}
      <div className="flex flex-wrap items-center gap-1.5">
        {PRESETS.map((preset) => {
          const active = period === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onPeriodChange(preset)}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#0F2933] text-white'
                  : 'bg-[#F6F8F9] text-[#4B5F68] hover:text-[#0D1B21] hover:bg-[#EBF0F2]'
              }`}
            >
              {PERIOD_LABELS[preset]}
            </button>
          );
        })}
      </div>

      {/* Detailed Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        {period === 'custom' && (
          <>
            <div>
              <label className="block text-xs text-[#4B5F68] mb-1">من تاريخ</label>
              <input
                type="date"
                value={customRange.from}
                onChange={(e) => onCustomRangeChange({ ...customRange, from: e.target.value })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#4B5F68] mb-1">إلى تاريخ</label>
              <input
                type="date"
                value={customRange.to}
                onChange={(e) => onCustomRangeChange({ ...customRange, to: e.target.value })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C]"
              />
            </div>
          </>
        )}

        {onEmployeeFilterChange && employees && (
          <div>
            <label className="block text-xs text-[#4B5F68] mb-1">الموظف</label>
            <select
              value={employeeFilter || 'all'}
              onChange={(e) => onEmployeeFilterChange(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C]"
            >
              <option value="all">جميع الموظفين</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs text-[#4B5F68] mb-1">نوع المهمة</label>
          <select
            value={typeFilter}
            onChange={(e) => onTypeFilterChange(e.target.value as TaskType | 'all')}
            className="w-full h-10 px-3 text-sm border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C]"
          >
            <option value="all">جميع الأنواع</option>
            {TASK_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-[#4B5F68] mb-1">حالة المهمة</label>
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as TaskStatus | 'all')}
            className="w-full h-10 px-3 text-sm border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C]"
          >
            <option value="all">جميع الحالات</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
