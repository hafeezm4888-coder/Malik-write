import React, { useState } from 'react';
import { AlertCircle, KeyRound, Lock } from 'lucide-react';

const PASSCODE_SHA256_HASH =
  '4e2c97767eb7ec9d9e556dad3b63df8083c6a0b42103fcb6cd20cd896da01d42';

async function computeSha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

interface LockScreenProps {
  onUnlock: () => void;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const [passcode, setPasscode] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isVerifying) return;

    setIsVerifying(true);
    setErrorMessage(null);

    try {
      const hashedInput = await computeSha256Hex(passcode.trim());
      if (hashedInput === PASSCODE_SHA256_HASH) {
        setPasscode('');
        onUnlock();
      } else {
        setErrorMessage('غلط پاس ورڈ! دوبارہ کوشش کریں');
      }
    } catch {
      setErrorMessage('غلط پاس ورڈ! دوبارہ کوشش کریں');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-screen-title"
      style={{ zIndex: 9999 }}
      className="fixed inset-0 z-[9999] bg-[#070b14] flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-md bg-[#111827] border border-slate-700/70 rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-[#0f172a] border border-amber-500/35 flex items-center justify-center">
            <Lock className="w-6 h-6 text-[#FFD700]" />
          </div>

          <h1
            id="lock-screen-title"
            className="text-xl sm:text-2xl font-bold text-[#FFD700] font-urdu-sans"
          >
            ملک رائٹس - پرائیویٹ ایکسیس
          </h1>

          <p className="text-sm text-slate-400">
            اس پرائیویٹ اسٹوڈیو کو کھولنے کے لیے اپنا پاس ورڈ درج کریں۔
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <label htmlFor="private-passcode-input" className="sr-only">
              پاس ورڈ درج کریں
            </label>
            <input
              id="private-passcode-input"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="پاس ورڈ درج کریں"
              aria-invalid={errorMessage ? 'true' : 'false'}
              className="w-full min-h-[48px] bg-[#0f172a] border border-slate-700 focus:border-[#FFD700] rounded-xl px-4 py-3 text-center text-lg tracking-[0.35em] text-white placeholder:tracking-normal placeholder:text-sm placeholder:text-slate-500 focus:outline-none transition-colors"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-950/60 border border-red-700/60 text-red-400 text-sm font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#BF953F] via-[#F5D061] to-[#AA771C] hover:brightness-105 active:brightness-95 disabled:opacity-60 text-slate-950 text-base font-bold px-6 py-3 rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-lg shadow-amber-950/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD700]"
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>{isVerifying ? 'تصدیق ہو رہی ہے...' : 'ان لاک کریں'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
