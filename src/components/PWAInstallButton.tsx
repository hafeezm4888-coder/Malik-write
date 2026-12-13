import React, { useState } from 'react';
import { Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState<boolean>(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="ایپ انسٹال کریں"
        className="h-8 inline-flex items-center gap-1.5 bg-[#FFD700] hover:bg-amber-300 text-slate-950 text-xs font-semibold px-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD700]"
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>ایپ انسٹال</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="آئی فون پر ایپ انسٹال کریں"
          className="h-8 inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 text-xs font-medium px-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>انسٹال</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-pwa-guide-title"
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#111827] border border-slate-700 p-5 shadow-2xl flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="ios-pwa-guide-title"
                  className="text-base font-bold text-[#FFD700]"
                >
                  آئی فون / آئی پیڈ پر انسٹال کریں
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="بند کریں"
                  className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-xs sm:text-sm text-slate-200 leading-7 list-decimal list-inside space-y-1">
                <li>سفاری براؤزر کے نیچے «Share» بٹن پر ٹیپ کریں۔</li>
                <li>نیچے اسکرول کر کے «Add to Home Screen» منتخب کریں۔</li>
                <li>اوپر دائیں طرف «Add» دبا کر ایپ محفوظ کریں۔</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-1 w-full h-10 rounded-xl bg-[#FFD700] hover:bg-amber-300 text-slate-950 text-sm font-semibold cursor-pointer transition-colors"
              >
                سمجھ آ گیا
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-3 left-3 z-50 flex items-center gap-1.5 rounded-lg bg-amber-950/95 border border-amber-600/70 px-3 py-1.5 text-xs font-medium text-amber-200 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>آف لائن موڈ</span>
    </div>
  );
};
