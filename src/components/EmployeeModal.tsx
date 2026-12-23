import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { Employee, EmployeeFormInput } from '../types';
import { SCHEMA_LIMITS } from '../lib/validation';

interface EmployeeModalProps {
  isOpen: boolean;
  editingEmployee: Employee | null;
  onClose: () => void;
  onSubmit: (input: EmployeeFormInput) => Promise<void>;
}

export function EmployeeModal({
  isOpen,
  editingEmployee,
  onClose,
  onSubmit,
}: EmployeeModalProps) {
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setShowPassword(false);
    setFullName(editingEmployee ? editingEmployee.fullName : '');
    setPassword('');
  }, [isOpen, editingEmployee]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit({ fullName, password });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ بيانات الموظف.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B21]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-[#E2E8EB] rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8EB]">
          <h2 id="employee-modal-title" className="text-lg font-semibold text-[#0D1B21]">
            {editingEmployee ? 'تعديل بيانات الموظف' : 'إضافة موظف جديد'}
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
          {error && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
              اسم الموظف <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={SCHEMA_LIMITS.fullName.max}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: سالم بن حمد البادي"
              className="w-full h-11 px-3.5 text-sm border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0D1B21] mb-1.5">
              {editingEmployee ? 'كلمة المرور الجديدة (اتركها فارغة للإبقاء على الحالية)' : 'كلمة المرور'}{' '}
              {!editingEmployee && <span className="text-[#B91C1C]">*</span>}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required={!editingEmployee}
                minLength={SCHEMA_LIMITS.password.min}
                maxLength={SCHEMA_LIMITS.password.max}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور (4 أحرف على الأقل)"
                autoComplete="new-password"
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
            <p className="text-xs text-[#4B5F68] mt-1.5">
              تُحفظ كلمة المرور مشفرة بأمان ولا تظهر لأي مستخدم آخر.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8EB]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#4B5F68] hover:text-[#0D1B21] hover:bg-[#F6F8F9] rounded-md transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              {saving ? 'جاري الحفظ...' : editingEmployee ? 'حفظ التعديلات' : 'إضافة الموظف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
