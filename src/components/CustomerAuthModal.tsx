import React, { useEffect, useState } from 'react';
import { X, Mail, Smartphone, ShieldCheck, KeyRound, CheckCircle2 } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import {
  sanitizeDigitsInput,
  sanitizeNameInput,
  validateEmailAddress,
  validateIsraeliPhone,
  validatePersonName,
} from '../utils/validators';

const DEMO_SMS_CODE = '123456';

export const CustomerAuthModal: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal, completeCustomerLogin, lang, t } =
    usePreferences();

  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthModalOpen) {
      setStep('details');
      setOtpCode('');
      setNameError(null);
      setEmailError(null);
      setPhoneError(null);
      setOtpError(null);
    }
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleSendCode = (e: React.FormEvent) => {
    e.preventDefault();
    const nErr = validatePersonName(name, lang, false);
    const eErr = validateEmailAddress(email, lang);
    const pErr = validateIsraeliPhone(phone, lang, { required: true, mobileOnly: true });

    setNameError(nErr);
    setEmailError(eErr);
    setPhoneError(pErr);

    if (nErr || eErr || pErr) return;

    setOtpCode('');
    setOtpError(null);
    setStep('otp');
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.trim() !== DEMO_SMS_CODE) {
      setOtpError(t.authWrongCode);
      return;
    }

    completeCustomerLogin({
      email: email.trim(),
      phone: phone.trim(),
      name: name.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#6B141A]/45 dark:bg-[#1F080A]/75 backdrop-blur-xs"
      onClick={closeAuthModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-auth-title"
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#FFFFFF] dark:bg-[#2D0C10] border-2 border-[#D4AF37]/65 p-6 sm:p-7 shadow-[0_24px_60px_-14px_rgba(107,20,26,0.32)] dark:shadow-[0_24px_60px_-14px_rgba(31,8,10,0.8)] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close"
          className="absolute top-4 left-4 rtl:left-4 rtl:right-auto ltr:right-4 ltr:left-auto w-9 h-9 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] flex items-center justify-center hover:opacity-85 transition-opacity"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center mb-5">
          <div className="w-14 h-14 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] flex items-center justify-center mx-auto text-[#6B141A] dark:text-[#D4AF37]">
            <ShieldCheck className="w-7 h-7 text-[#D4AF37]" />
          </div>
          <h2
            id="customer-auth-title"
            className="mt-3 font-serif-luxury text-xl sm:text-2xl font-bold text-[#6B141A] dark:text-[#FDF8F5]"
          >
            {t.authModalTitle}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
            {t.authModalSubtitle}
          </p>
        </div>

        {step === 'details' ? (
          <form onSubmit={handleSendCode} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                {t.authNameLabel}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  const cleaned = sanitizeNameInput(e.target.value, lang);
                  setName(cleaned);
                  setNameError(validatePersonName(cleaned, lang, false));
                }}
                placeholder={lang === 'he' ? 'אותיות בעברית בלבד' : 'English letters only'}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/70 dark:border-[#D4AF37]/45 text-sm text-[#6B141A] dark:text-[#FDF8F5] placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
              />
              {nameError && (
                <p className="mt-1 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                  {nameError}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                {t.authEmailLabel} <span className="text-[#C81E2B] dark:text-[#FDA4AF]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A46469] dark:text-[#D4AF37] absolute top-1/2 -translate-y-1/2 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEmail(v);
                    if (emailError) setEmailError(validateEmailAddress(v, lang));
                  }}
                  placeholder="name@example.com"
                  className="w-full rtl:pr-10 rtl:pl-3.5 ltr:pl-10 ltr:pr-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/70 dark:border-[#D4AF37]/45 text-sm text-[#6B141A] dark:text-[#FDF8F5] placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              {emailError && (
                <p className="mt-1 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                  {emailError}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                {t.authPhoneLabel} <span className="text-[#C81E2B] dark:text-[#FDA4AF]">*</span>
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-[#A46469] dark:text-[#D4AF37] absolute top-1/2 -translate-y-1/2 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
                <input
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={10}
                  required
                  value={phone}
                  onChange={(e) => {
                    const digits = sanitizeDigitsInput(e.target.value, 10);
                    setPhone(digits);
                    if (phoneError || digits.length >= 10) {
                      setPhoneError(
                        validateIsraeliPhone(digits, lang, { required: true, mobileOnly: true })
                      );
                    }
                  }}
                  placeholder="0501234567"
                  className="w-full rtl:pr-10 rtl:pl-3.5 ltr:pl-10 ltr:pr-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/70 dark:border-[#D4AF37]/45 text-sm text-[#6B141A] dark:text-[#FDF8F5] tabular-nums placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              {phoneError && (
                <p className="mt-1 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                  {phoneError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold hover:opacity-95 transition-opacity shadow-[0_10px_24px_-8px_rgba(107,20,26,0.4)]"
            >
              {t.authSendCodeBtn}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="space-y-4" noValidate>
            {/* Simulated SMS Notification Toast for Testing */}
            <div
              role="status"
              className="rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border-2 border-[#D4AF37] p-3.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5]"
            >
              <CheckCircle2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
              <span>
                {t.authCodeBannerPrefix}{' '}
                <strong dir="ltr" className="tabular-nums underline decoration-[#D4AF37]">
                  {DEMO_SMS_CODE}
                </strong>
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                {t.authCodeInputLabel}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#D4AF37] absolute top-1/2 -translate-y-1/2 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={6}
                  autoFocus
                  value={otpCode}
                  onChange={(e) => {
                    const digits = sanitizeDigitsInput(e.target.value, 6);
                    setOtpCode(digits);
                    if (otpError) setOtpError(null);
                  }}
                  placeholder="123456"
                  className="w-full rtl:pr-10 rtl:pl-3.5 ltr:pl-10 ltr:pr-3.5 py-3 min-h-[48px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border-2 border-[#D4AF37]/70 text-center text-lg font-bold tracking-[0.35em] text-[#6B141A] dark:text-[#FDF8F5] tabular-nums focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              {otpError && (
                <p className="mt-1.5 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                  {otpError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold hover:opacity-95 transition-opacity"
            >
              {t.authVerifyBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('details');
                setOtpError(null);
              }}
              className="w-full py-2.5 text-xs font-semibold text-[#8D3A40] dark:text-[#E8D5D7] hover:underline"
            >
              {t.authChangeDetailsBtn}
            </button>
          </form>
        )}

        <p className="mt-4 pt-3 border-t border-[#F8EFEA] dark:border-[#D4AF37]/25 text-[11px] text-center text-[#A46469] dark:text-[#CFA8AC] leading-relaxed">
          {t.authSecurityNote}
        </p>
      </div>
    </div>
  );
};
