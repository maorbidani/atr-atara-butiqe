import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  User,
  Mail,
  Smartphone,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { CUSTOMERS_TABLE, supabase } from '../supabaseClient';
import {
  escapeSqlLikePattern,
  normalizePhoneDigits,
  sanitizeDigitsInput,
  sanitizeUsernameInput,
  validateEmailAddress,
  validateIsraeliPhone,
  validateUsername,
} from '../utils/validators';

interface CustomerRecord {
  id?: string | number;
  username: string;
  email: string;
  phone: string | null;
}

type ModalView = 'auth' | 'forgot_username';

const RESEND_COOLDOWN_SECONDS = 30;

export const CustomerAuthModal: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal, completeCustomerLogin, lang, isRtl, t } =
    usePreferences();

  const [view, setView] = useState<ModalView>('auth');

  // Main login / registration state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [conflictType, setConflictType] = useState<
    'none' | 'username_taken' | 'email_other_username' | 'generic'
  >('none');
  const [genericError, setGenericError] = useState<string | null>(null);

  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  // Holds verified DB record if customer already exists in `customers` table
  const matchedCustomerRef = useRef<CustomerRecord | null>(null);

  // Forgot Username recovery state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);

  // Reset modal state on open
  useEffect(() => {
    if (isAuthModalOpen) {
      setView('auth');
      setOtpSent(false);
      setOtpCode('');
      setUsernameError(null);
      setEmailError(null);
      setPhoneError(null);
      setOtpError(null);
      setConflictType('none');
      setGenericError(null);
      setIsSendingCode(false);
      setIsVerifyingCode(false);
      setResendSeconds(0);
      matchedCustomerRef.current = null;
      setForgotError(null);
      setForgotSuccess(false);
      setIsRecovering(false);
    }
  }, [isAuthModalOpen]);

  // 30-second countdown timer for OTP resend
  useEffect(() => {
    if (!isAuthModalOpen || resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isAuthModalOpen, resendSeconds]);

  if (!isAuthModalOpen) return null;

  const resetOtpProgressOnEdit = () => {
    if (otpSent) {
      setOtpSent(false);
      setOtpCode('');
      setOtpError(null);
      setResendSeconds(0);
    }
    if (conflictType !== 'none') {
      setConflictType('none');
      setGenericError(null);
    }
    matchedCustomerRef.current = null;
  };

  const openForgotUsernameView = (prefillEmail?: string) => {
    setForgotEmail((prefillEmail ?? email).trim());
    setForgotError(null);
    setForgotSuccess(false);
    setView('forgot_username');
  };

  const findCustomerRecords = async (cleanUsername: string, cleanEmail: string) => {
    if (!supabase) {
      throw new Error(
        lang === 'he'
          ? 'חיבור למסד הנתונים אינו זמין כרגע. נסו שוב בעוד מספר רגעים.'
          : 'Database connection is currently unavailable. Please try again shortly.'
      );
    }

    const [byUsernameRes, byEmailRes] = await Promise.all([
      supabase
        .from(CUSTOMERS_TABLE)
        .select('id, username, email, phone')
        .ilike('username', escapeSqlLikePattern(cleanUsername))
        .limit(5),
      supabase
        .from(CUSTOMERS_TABLE)
        .select('id, username, email, phone')
        .ilike('email', escapeSqlLikePattern(cleanEmail))
        .limit(5),
    ]);

    if (byUsernameRes.error) throw byUsernameRes.error;
    if (byEmailRes.error) throw byEmailRes.error;

    const existingByUsername = ((byUsernameRes.data || []) as CustomerRecord[]).find(
      (row) => (row.username || '').trim().toLowerCase() === cleanUsername.toLowerCase()
    );
    const existingByEmail = ((byEmailRes.data || []) as CustomerRecord[]).find(
      (row) => (row.email || '').trim().toLowerCase() === cleanEmail
    );

    return { existingByUsername, existingByEmail };
  };

  const handleSendCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = sanitizeDigitsInput(phone, 10);

    const uErr = validateUsername(cleanUsername, lang);
    const eErr = validateEmailAddress(cleanEmail, lang);
    // Validate mobile format immediately if digits were entered (new user requirement checked after DB check)
    const pFormatErr = cleanPhone
      ? validateIsraeliPhone(cleanPhone, lang, { required: false, mobileOnly: true })
      : null;

    setUsernameError(uErr);
    setEmailError(eErr);
    setPhoneError(pFormatErr);
    setConflictType('none');
    setGenericError(null);

    if (uErr || eErr || pFormatErr) return;

    if (!supabase) {
      setConflictType('generic');
      setGenericError(
        lang === 'he'
          ? 'שירות האימות אינו זמין כרגע.'
          : 'Authentication service is currently unavailable.'
      );
      return;
    }

    setIsSendingCode(true);
    try {
      const { existingByUsername, existingByEmail } = await findCustomerRecords(
        cleanUsername,
        cleanEmail
      );

      // Rule 1: Username exists and belongs to a different email
      if (
        existingByUsername &&
        (existingByUsername.email || '').trim().toLowerCase() !== cleanEmail
      ) {
        setConflictType('username_taken');
        setGenericError(t.authUsernameTakenError);
        return;
      }

      // Rule 2: Email exists and belongs to a different username
      if (
        existingByEmail &&
        (existingByEmail.username || '').trim().toLowerCase() !== cleanUsername.toLowerCase()
      ) {
        setConflictType('email_other_username');
        setGenericError(t.authEmailRegisteredErrorPrefix);
        return;
      }

      const isReturningCustomer = Boolean(existingByEmail);
      matchedCustomerRef.current = existingByEmail || null;

      // Rule 3: New registration requires a valid 10-digit Israeli mobile number (05XXXXXXXX)
      if (!isReturningCustomer) {
        const requiredPhoneErr = validateIsraeliPhone(cleanPhone, lang, {
          required: true,
          mobileOnly: true,
        });
        if (requiredPhoneErr) {
          setPhoneError(requiredPhoneErr);
          return;
        }
      }

      // Trigger Supabase Email OTP
      const { error: otpSendError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
        },
      });

      if (otpSendError) {
        setConflictType('generic');
        setGenericError(otpSendError.message);
        return;
      }

      setOtpSent(true);
      setOtpCode('');
      setOtpError(null);
      setResendSeconds(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : lang === 'he'
          ? 'אירעה שגיאה בשליחת קוד האימות. נסו שוב.'
          : 'Failed to send verification code. Please try again.';
      setConflictType('generic');
      setGenericError(message);
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = sanitizeDigitsInput(otpCode, 6);
    if (token.length !== 6) {
      setOtpError(
        lang === 'he'
          ? 'יש להזין קוד אימות בן 6 ספרות'
          : 'Please enter the 6-digit verification code'
      );
      return;
    }

    if (!supabase) {
      setOtpError(
        lang === 'he'
          ? 'שירות האימות אינו זמין כרגע.'
          : 'Authentication service is currently unavailable.'
      );
      return;
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = sanitizeDigitsInput(phone, 10);

    setIsVerifyingCode(true);
    setOtpError(null);

    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token,
        type: 'email',
      });

      if (verifyError || !data?.session) {
        setOtpError(
          verifyError?.message ? `${t.authWrongCode} (${verifyError.message})` : t.authWrongCode
        );
        return;
      }

      // Re-check / register customer profile in Supabase `customers` table
      let existingRecord = matchedCustomerRef.current;
      if (!existingRecord) {
        const { existingByEmail } = await findCustomerRecords(cleanUsername, cleanEmail);
        existingRecord = existingByEmail || null;
      }

      const resolvedPhone = normalizePhoneDigits(
        cleanPhone || existingRecord?.phone || ''
      );

      if (!existingRecord) {
        const { error: insertError } = await supabase.from(CUSTOMERS_TABLE).insert({
          username: cleanUsername,
          email: cleanEmail,
          phone: resolvedPhone,
        });

        // Allow login to succeed cleanly if concurrent insert hit unique constraint (23505)
        if (insertError && insertError.code !== '23505') {
          setOtpError(
            lang === 'he'
              ? `האימות הצליח אך שמירת הפרופיל נכשלה: ${insertError.message}`
              : `Email verified, but saving profile failed: ${insertError.message}`
          );
          return;
        }
      }

      completeCustomerLogin({
        username: existingRecord?.username || cleanUsername,
        email: cleanEmail,
        phone: resolvedPhone,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.authWrongCode;
      setOtpError(message);
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleRecoverUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanForgotEmail = forgotEmail.trim().toLowerCase();
    const emailErr = validateEmailAddress(cleanForgotEmail, lang);
    if (emailErr) {
      setForgotError(emailErr);
      return;
    }

    if (!supabase) {
      setForgotError(
        lang === 'he'
          ? 'חיבור למסד הנתונים אינו זמין כרגע.'
          : 'Database connection is currently unavailable.'
      );
      return;
    }

    setIsRecovering(true);
    setForgotError(null);
    setForgotSuccess(false);

    try {
      const { data, error: lookupError } = await supabase
        .from(CUSTOMERS_TABLE)
        .select('username, email')
        .ilike('email', escapeSqlLikePattern(cleanForgotEmail))
        .limit(5);

      if (lookupError) throw lookupError;

      const found = ((data || []) as { username: string; email: string }[]).find(
        (row) => (row.email || '').trim().toLowerCase() === cleanForgotEmail
      );

      if (!found) {
        setForgotError(t.authForgotNotFoundError);
        return;
      }

      // Send username reminder via Supabase Edge Function (or optional configured webhook)
      let delivered = false;
      let lastErrorMessage = '';

      const { error: fnError } = await supabase.functions.invoke('send-username-reminder', {
        body: {
          email: cleanForgotEmail,
          username: found.username,
          lang,
        },
      });

      if (!fnError) {
        delivered = true;
      } else {
        lastErrorMessage = fnError.message;
        const webhookUrl = (
          import.meta.env?.VITE_USERNAME_RECOVERY_WEBHOOK_URL as string | undefined
        )?.trim();
        if (webhookUrl) {
          const resp = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: cleanForgotEmail,
              username: found.username,
              lang,
            }),
          });
          if (resp.ok) {
            delivered = true;
          } else {
            lastErrorMessage = `HTTP ${resp.status}`;
          }
        }
      }

      if (!delivered) {
        setForgotError(
          lang === 'he'
            ? `לא ניתן לשלוח כרגע את תזכורת המייל (${lastErrorMessage || 'שירות המייל אינו זמין'}).`
            : `Unable to send reminder email right now (${lastErrorMessage || 'email service unavailable'}).`
        );
        return;
      }

      setForgotSuccess(true);
    } catch (err) {
      setForgotError(
        err instanceof Error
          ? err.message
          : lang === 'he'
          ? 'אירעה שגיאה בשחזור שם המשתמש.'
          : 'Failed to recover username.'
      );
    } finally {
      setIsRecovering(false);
    }
  };

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#6B141A]/45 dark:bg-[#1F080A]/75 backdrop-blur-xs overflow-y-auto"
      onClick={closeAuthModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-auth-title"
    >
      <div
        className="w-full max-w-md my-auto rounded-3xl bg-[#FFFFFF] dark:bg-[#2D0C10] border-2 border-[#D4AF37]/65 p-6 sm:p-7 shadow-[0_24px_60px_-14px_rgba(107,20,26,0.32)] dark:shadow-[0_24px_60px_-14px_rgba(31,8,10,0.8)] relative"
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

        {view === 'auth' ? (
          <>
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

            <form onSubmit={handleSendCode} className="space-y-4" noValidate>
              {/* 1. Username (Required, unique) */}
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                  {t.authUsernameLabel}{' '}
                  <span className="text-[#C81E2B] dark:text-[#FDA4AF]">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#A46469] dark:text-[#D4AF37] absolute top-1/2 -translate-y-1/2 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    dir="ltr"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      const cleaned = sanitizeUsernameInput(e.target.value, 30);
                      setUsername(cleaned);
                      resetOtpProgressOnEdit();
                      if (usernameError) setUsernameError(validateUsername(cleaned, lang));
                    }}
                    placeholder={t.authUsernamePlaceholder}
                    className="w-full rtl:pr-10 rtl:pl-3.5 ltr:pl-10 ltr:pr-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/70 dark:border-[#D4AF37]/45 text-sm text-[#6B141A] dark:text-[#FDF8F5] placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                {usernameError && (
                  <p className="mt-1 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                    {usernameError}
                  </p>
                )}
                <div className="mt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => openForgotUsernameView()}
                    className="text-xs font-semibold text-[#8D3A40] dark:text-[#D4AF37] hover:underline"
                  >
                    {t.authForgotUsernameLink}
                  </button>
                </div>
              </div>

              {/* 2. Email (Required, unique) */}
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                  {t.authEmailLabel}{' '}
                  <span className="text-[#C81E2B] dark:text-[#FDA4AF]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A46469] dark:text-[#D4AF37] absolute top-1/2 -translate-y-1/2 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    dir="ltr"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEmail(v);
                      resetOtpProgressOnEdit();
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

              {/* 3. Mobile Phone (Required for new registration) */}
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                  {t.authPhoneLabel}
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-[#A46469] dark:text-[#D4AF37] absolute top-1/2 -translate-y-1/2 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={10}
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      const digits = sanitizeDigitsInput(e.target.value, 10);
                      setPhone(digits);
                      resetOtpProgressOnEdit();
                      if (phoneError || digits.length >= 10) {
                        setPhoneError(
                          digits
                            ? validateIsraeliPhone(digits, lang, {
                                required: true,
                                mobileOnly: true,
                              })
                            : null
                        );
                      }
                    }}
                    placeholder="0501234567"
                    className="w-full rtl:pr-10 rtl:pl-3.5 ltr:pl-10 ltr:pr-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/70 dark:border-[#D4AF37]/45 text-sm text-[#6B141A] dark:text-[#FDF8F5] tabular-nums placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#8D3A40] dark:text-[#CFA8AC]">
                  {t.authPhoneHintReturning}
                </p>
                {phoneError && (
                  <p className="mt-1 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                    {phoneError}
                  </p>
                )}
              </div>

              {/* Uniqueness / Send Error Feedback */}
              {conflictType !== 'none' && genericError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FDF2F2] dark:bg-[#3A1116] border border-[#B91C1C]/60 dark:border-[#FCA5A5]/60 p-3.5 flex items-start gap-2.5 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p>{genericError}</p>
                    {conflictType === 'email_other_username' && (
                      <button
                        type="button"
                        onClick={() => openForgotUsernameView(email)}
                        className="underline font-bold text-[#6B141A] dark:text-[#D4AF37] hover:opacity-85"
                      >
                        {t.authEmailRegisteredRecoverAction}
                      </button>
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isSendingCode}
                className="w-full py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold hover:opacity-95 disabled:opacity-60 transition-opacity shadow-[0_10px_24px_-8px_rgba(107,20,26,0.4)] inline-flex items-center justify-center gap-2"
              >
                {isSendingCode && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSendingCode ? t.authSendingCodeBtn : t.authSendCodeBtn}</span>
              </button>
            </form>

            {/* Inline Email OTP Verification Section */}
            {otpSent && (
              <form
                onSubmit={handleVerifyOtp}
                className="mt-4 pt-4 border-t border-[#D4AF37]/40 space-y-3.5"
                noValidate
              >
                <div
                  role="status"
                  className="rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] p-3 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5]"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <span>{t.authCodeSentBanner}</span>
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
                      placeholder="000000"
                      className="w-full rtl:pr-10 rtl:pl-3.5 ltr:pl-10 ltr:pr-3.5 py-3 min-h-[48px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border-2 border-[#D4AF37]/75 text-center text-lg font-bold tracking-[0.35em] text-[#6B141A] dark:text-[#FDF8F5] tabular-nums focus:outline-none focus:border-[#D4AF37]"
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
                  disabled={isVerifyingCode}
                  className="w-full py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold hover:opacity-95 disabled:opacity-60 transition-opacity inline-flex items-center justify-center gap-2"
                >
                  {isVerifyingCode && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isVerifyingCode ? t.authVerifyingBtn : t.authVerifyBtn}</span>
                </button>

                <div className="flex justify-center">
                  <button
                    type="button"
                    disabled={resendSeconds > 0 || isSendingCode}
                    onClick={() => void handleSendCode()}
                    className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold text-[#6B141A] dark:text-[#D4AF37] disabled:text-[#A46469] dark:disabled:text-[#CFA8AC] hover:underline disabled:no-underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {resendSeconds > 0
                        ? `${t.authResendCountdownPrefix} ${resendSeconds} ${t.authResendCountdownSuffix}`
                        : t.authResendBtn}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </>
        ) : (
          /* Forgot Username Recovery View */
          <div className="space-y-4">
            <div className="text-center mb-2">
              <div className="w-14 h-14 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] flex items-center justify-center mx-auto text-[#6B141A] dark:text-[#D4AF37]">
                <Mail className="w-7 h-7 text-[#D4AF37]" />
              </div>
              <h2
                id="customer-auth-title"
                className="mt-3 font-serif-luxury text-xl sm:text-2xl font-bold text-[#6B141A] dark:text-[#FDF8F5]"
              >
                {t.authForgotTitle}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
                {t.authForgotSubtitle}
              </p>
            </div>

            <form onSubmit={handleRecoverUsername} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                  {t.authEmailLabel}{' '}
                  <span className="text-[#C81E2B] dark:text-[#FDA4AF]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A46469] dark:text-[#D4AF37] absolute top-1/2 -translate-y-1/2 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    dir="ltr"
                    required
                    autoFocus
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value);
                      if (forgotError) setForgotError(null);
                      if (forgotSuccess) setForgotSuccess(false);
                    }}
                    placeholder="name@example.com"
                    className="w-full rtl:pr-10 rtl:pl-3.5 ltr:pl-10 ltr:pr-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/70 dark:border-[#D4AF37]/45 text-sm text-[#6B141A] dark:text-[#FDF8F5] placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              {forgotError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FDF2F2] dark:bg-[#3A1116] border border-[#B91C1C]/60 dark:border-[#FCA5A5]/60 p-3 flex items-center gap-2 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{forgotError}</span>
                </div>
              )}

              {forgotSuccess && (
                <div
                  role="status"
                  className="rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] p-3 flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5]"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <span>{t.authForgotSentSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isRecovering}
                className="w-full py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold hover:opacity-95 disabled:opacity-60 transition-opacity inline-flex items-center justify-center gap-2"
              >
                {isRecovering && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isRecovering ? t.authForgotSubmittingBtn : t.authForgotSubmitBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setView('auth')}
                className="w-full py-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#8D3A40] dark:text-[#D4AF37] hover:underline"
              >
                <BackIcon className="w-3.5 h-3.5" />
                <span>{t.authForgotBackBtn}</span>
              </button>
            </form>
          </div>
        )}

        <p className="mt-4 pt-3 border-t border-[#F8EFEA] dark:border-[#D4AF37]/25 text-[11px] text-center text-[#A46469] dark:text-[#CFA8AC] leading-relaxed">
          {t.authSecurityNote}
        </p>
      </div>
    </div>
  );
};
