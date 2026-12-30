import React, { useState } from 'react';
import { Fish } from 'lucide-react';
import { BRAND_LOGO_URL } from '../lib/constants';

export const BrandLogo: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-sm shrink-0`}
        aria-label="FISHERMAN"
      >
        <Fish className="w-1/2 h-1/2" />
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-2xl bg-white shadow-sm ring-1 ring-orange-200/70 overflow-hidden flex items-center justify-center p-0.5 shrink-0`}
    >
      <img
        src={BRAND_LOGO_URL}
        alt="FISHERMAN Logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};

export const LoadingScreen: React.FC = () => {
  return (
    <div className="fixed inset-0 z-50 bg-[#FFF8F2] flex flex-col items-center justify-center p-6 overflow-hidden">
      <div className="ambient-blob w-72 h-72 bg-orange-300/60 -top-20 -left-16" />
      <div className="ambient-blob w-80 h-80 bg-amber-200/70 -bottom-24 -right-16" />
      <div className="relative z-10 flex flex-col items-center animate-fade-scale">
        <div className="glass-card p-4 sm:p-5 rounded-[2rem] mb-5">
          <BrandLogo className="w-28 h-28 sm:w-36 sm:h-36 rounded-[1.5rem] p-2" />
        </div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
          FISHERMAN
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 font-medium">
          ലോഡ് ചെയ്യുന്നു...
        </p>
        <div className="w-36 h-1.5 bg-orange-100 rounded-full overflow-hidden mt-6">
          <div className="h-full w-2/3 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );
};
