import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SCHEMA_LIMITS } from '../lib/validation';

interface DepartmentHeadModalProps {
  isOpen: boolean;
  currentName: string;
  onClose: () => void;
  onSubmit: (newName: string) => Promise<void>;
}

export function DepartmentHeadModal({
  isOpen,
  currentName,
  onClose,
  onSubmit,
}: DepartmentHeadModalProps) {
  const [name, setName] = useState(currentName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setName(currentName);
  }, [isOpen, currentName]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > SCHEMA_LIMITS.fullName.max) {
      setError('يرجى إدخال اسم رئيس القسم بشكل صحيح (حرفين على الأقل).');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSubmit(trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ اسم رئيس القسم.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B21]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="head-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-[#E2E8EB] rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8EB]">
          <h2 id="head-modal-title" className="text-lg font-semibold text-[#0D1B21]">
            تغيير اسم رئيس القسم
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
              اسم رئيس القسم <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={SCHEMA_LIMITS.fullName.max}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: خالد الفارسي"
              className="w-full h-11 px-3.5 text-sm border border-[#CBD5DA] rounded-md bg-white focus:outline-none focus:border-[#0E6B5C] focus:ring-1 focus:ring-[#0E6B5C]"
            />
            <p className="text-xs text-[#4B5F68] mt-1.5">
              سيتم تحديث الاسم فوراً في لوحة التحكم والتقارير المطبوعة ولدى جميع المستخدمين.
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
              {saving ? 'جاري الحفظ...' : 'حفظ التغيير'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
