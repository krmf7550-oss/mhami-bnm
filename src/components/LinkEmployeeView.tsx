import React, { useState } from 'react';
import { Eye, EyeOff, Link2 } from 'lucide-react';
import { Employee } from '../types';

interface LinkEmployeeViewProps {
  employees: Employee[];
  departmentHeadName: string;
  onLink: (employeeId: string, password: string) => Promise<void>;
  onSkip: () => void;
}

export function LinkEmployeeView({
  employees,
  departmentHeadName,
  onLink,
  onSkip,
}: LinkEmployeeViewProps) {
  const linkable = employees.filter((e) => e.isActive && !e.linkedUid && e.hasPassword);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(linkable[0]?.id || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedEmployeeId || linkable[0]?.id || '';
    if (!targetId) {
      setError('يرجى اختيار اسمك من القائمة.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onLink(targetId, password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'تعذر ربط الحساب. يرجى التأكد من كلمة المرور والمحاولة مرة أخرى.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-[#E2E8EB] rounded-lg p-6 sm:p-8 max-w-lg mx-auto space-y-5">
      <div className="space-y-1.5">
        <div className="w-11 h-11 rounded-lg bg-[#EBF4F2] text-[#0E6B5C] flex items-center justify-center mb-3">
          <Link2 className="w-5 h-5" />
        </div>
        <h2 className="text-xl font-bold text-[#0D1B21]">ربط حساب الموظف</h2>
        <p className="text-sm text-[#4B5F68] leading-relaxed">
          اختر اسمك وأدخل كلمة المرور المعتمدة من رئيس القسم ({departmentHeadName}) لتصلك جميع المهام المسندة إليك وتتحدث فوراً بين جهازك ولوحة المسؤول.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {linkable.length === 0 ? (
        <div className="p-4 rounded-md bg-[#F6F8F9] border border-[#E2E8EB] text-sm text-[#4B5F68] leading-relaxed">
          لا توجد حسابات موظفين بانتظار الربط حالياً. إذا لم تتم إضافتك بعد، يمكنك التواصل مع رئيس القسم أو المتابعة مباشرة لتسجيل مهامك.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
              اسم الموظف <span className="text-[#B91C1C]">*</span>
            </label>
            <select
              required
              value={selectedEmployeeId || linkable[0]?.id || ''}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="w-full h-11 px-3.5 text-sm border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
            >
              {linkable.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
              كلمة المرور <span className="text-[#B91C1C]">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                className="w-full h-11 pr-3.5 pl-11 text-sm border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#4B5F68] hover:text-[#0D1B21] absolute left-1 top-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
          >
            {loading ? 'جاري التحقق والربط...' : 'تأكيد الربط وتفعيل التزامن الفوري'}
          </button>
        </form>
      )}

      <div className="pt-3 border-t border-[#E2E8EB] text-center">
        <button
          type="button"
          onClick={onSkip}
          className="text-xs font-medium text-[#4B5F68] hover:text-[#0D1B21] cursor-pointer"
        >
          تخطي الآن والمتابعة إلى لوحة المهام
        </button>
      </div>
    </div>
  );
}
