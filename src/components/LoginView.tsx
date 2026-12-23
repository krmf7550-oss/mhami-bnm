import { useState } from 'react';
import { LogIn } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface LoginViewProps {
  onSignIn: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

const HERO_IMAGE = '/src/assets/images/sohar_civic_architecture_1798003289833.jpg';

export function LoginView({ onSignIn, loading, error }: LoginViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F8F9] grid grid-cols-1 lg:grid-cols-12">
      {/* Form / Sign-In Column */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white border-b lg:border-b-0 lg:border-l border-[#E2E8EB]">
        <div className="flex items-center gap-3">
          <BrandMark />
          <span className="text-xl font-bold text-[#0D1B21] tracking-tight">مهامي</span>
        </div>

        <div className="my-12 lg:my-0 max-w-md space-y-6">
          <div className="space-y-2.5">
            <p className="text-sm font-medium text-[#0E6B5C]">
              بلدية شمال الباطنة · دائرة الشؤون الإدارية والمالية
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0D1B21] leading-snug [text-wrap:balance]">
              منصة متابعة المهام والإنجازات اليومية
            </h1>
            <p className="text-sm sm:text-base text-[#4B5F68] leading-relaxed">
              تنظيم القيد الوارد والصادر وإسناد المهام ومتابعة مؤشر الإنجاز والتقارير الدورية بتحديث فوري ومتزامن بين رئيس القسم والموظفين عبر الكمبيوتر والهاتف.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={onSignIn}
              disabled={loading}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-md bg-[#0E6B5C] hover:bg-[#095246] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6B5C]"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول عبر حساب Google'}</span>
            </button>
            <p className="text-xs text-[#4B5F68] text-center">
              تُحدد صلاحية رئيس القسم أو الموظف تلقائياً عند تسجيل الدخول.
            </p>
          </div>

          <div className="pt-6 border-t border-[#E2E8EB] grid grid-cols-3 gap-4 text-center sm:text-right">
            <div>
              <p className="text-xs text-[#4B5F68]">سجل موحد</p>
              <p className="text-sm font-semibold text-[#0D1B21] mt-0.5">الوارد والصادر</p>
            </div>
            <div>
              <p className="text-xs text-[#4B5F68]">متابعة مباشرة</p>
              <p className="text-sm font-semibold text-[#0D1B21] mt-0.5">تزامن فوري</p>
            </div>
            <div>
              <p className="text-xs text-[#4B5F68]">تقارير معتمدة</p>
              <p className="text-sm font-semibold text-[#0D1B21] mt-0.5">طباعة و Excel</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#4B5F68]">
          سلطنة عُمان · بلدية شمال الباطنة — دائرة الشؤون الإدارية والمالية
        </p>
      </div>

      {/* Architectural Visual Column */}
      <div className="lg:col-span-7 relative min-h-[280px] lg:min-h-screen overflow-hidden bg-[#0F2933]">
        {!imgFailed ? (
          <img
            src={HERO_IMAGE}
            alt="مبنى بلدية شمال الباطنة بطراز معماري عُماني حديث"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover absolute inset-0"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0F2933] via-[#134247] to-[#0E6B5C]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B21]/85 via-[#0D1B21]/30 to-transparent" />
        <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-10 lg:p-14 text-white max-w-2xl">
          <p className="text-sm font-medium text-[#D7EFEA] mb-2">
            إدارة الأداء الإداري والمالي
          </p>
          <p className="text-xl sm:text-2xl font-semibold leading-relaxed">
            رؤية واضحة لكل مهمة من لحظة قيدها الوارد وحتى اكتمالها وإصدارها، مع تقارير دقيقة تدعم اتخاذ القرار.
          </p>
        </div>
      </div>
    </div>
  );
}
