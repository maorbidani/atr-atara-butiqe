export type AppLanguage = 'he' | 'en';

/**
 * Strips any character that is not valid in a personal name (blocks numbers & special symbols).
 * Allows letters in the active language, spaces, hyphen (-), and apostrophe (').
 */
export function sanitizeNameInput(value: string, lang: AppLanguage): string {
  if (lang === 'he') {
    return value.replace(/[^\u0590-\u05FF\s'-]/g, '');
  }
  return value.replace(/[^A-Za-z\s'-]/g, '');
}

/**
 * Validates that a person's name contains at least 2 letters and ONLY letters in the active language.
 */
export function validatePersonName(
  value: string,
  lang: AppLanguage,
  required = true
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    if (!required) return null;
    return lang === 'he' ? 'שדה חובה — יש להזין שם מלא' : 'Required — please enter a full name';
  }

  if (/\d/.test(trimmed)) {
    return lang === 'he'
      ? 'לא ניתן להזין מספרים בשדה שם'
      : 'Numbers are not allowed in name fields';
  }

  const pattern =
    lang === 'he' ? /^[\u0590-\u05FF\s'-]{2,}$/ : /^[A-Za-z\s'-]{2,}$/;

  if (!pattern.test(trimmed)) {
    return lang === 'he'
      ? 'יש להזין אותיות בעברית בלבד (לפחות 2 אותיות, ללא מספרים או תווים מיוחדים)'
      : 'Please enter English letters only (at least 2 letters, no numbers or special symbols)';
  }

  const letterCount =
    lang === 'he'
      ? (trimmed.match(/[\u0590-\u05FF]/g) || []).length
      : (trimmed.match(/[A-Za-z]/g) || []).length;

  if (letterCount < 2) {
    return lang === 'he'
      ? 'יש להזין לפחות 2 אותיות תקינות'
      : 'Please enter at least 2 valid letters';
  }

  return null;
}

/**
 * Strips everything except digits 0-9.
 */
export function sanitizeDigitsInput(value: string, maxLength = 10): string {
  return value.replace(/\D/g, '').slice(0, maxLength);
}

/**
 * Validates an Israeli phone number:
 * - Mobile: 10 digits starting with 05 (e.g. 0501234567)
 * - Landline (optional): 9 digits starting with 02/03/04/07/08/09
 */
export function validateIsraeliPhone(
  value: string,
  lang: AppLanguage,
  options: { required?: boolean; mobileOnly?: boolean } = {}
): string | null {
  const { required = true, mobileOnly = false } = options;
  const digits = value.replace(/\D/g, '');

  if (!digits) {
    if (!required) return null;
    return lang === 'he'
      ? 'שדה חובה — יש להזין מספר טלפון תקין (ספרות בלבד)'
      : 'Required — please enter a valid phone number (digits only)';
  }

  const isMobile = /^05\d{8}$/.test(digits);
  const isLandline = /^0[234789]\d{7}$/.test(digits);

  if (mobileOnly) {
    if (!isMobile) {
      return lang === 'he'
        ? 'יש להזין מספר נייד ישראלי תקין בן 10 ספרות המתחיל ב-05'
        : 'Enter a valid 10-digit Israeli mobile number starting with 05';
    }
    return null;
  }

  if (!isMobile && !isLandline) {
    return lang === 'he'
      ? 'מספר לא תקין — יש להזין 10 ספרות (מתחיל ב-05) או 9 ספרות לקווי (מתחיל ב-02/03/04/07/08/09)'
      : 'Invalid Israeli phone — enter 10 digits starting with 05 or 9-digit landline (02/03/04/07/08/09)';
  }

  return null;
}

/**
 * Validates email format.
 */
export function validateEmailAddress(value: string, lang: AppLanguage): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return lang === 'he' ? 'שדה חובה — יש להזין כתובת אימייל' : 'Required — please enter an email address';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return lang === 'he'
      ? 'כתובת האימייל אינה תקינה (לדוגמה: name@example.com)'
      : 'Invalid email address format (e.g. name@example.com)';
  }
  return null;
}

/**
 * Validates postal code (digits only, 5 to 7 digits in Israel; optional when empty unless required).
 */
export function validatePostalCode(
  value: string,
  lang: AppLanguage,
  required = false
): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) {
    if (!required) return null;
    return lang === 'he' ? 'יש להזין מיקוד תקין' : 'Please enter a valid postal code';
  }
  if (!/^\d{5,7}$/.test(digits)) {
    return lang === 'he'
      ? 'המיקוד חייב להכיל 5–7 ספרות בלבד (בישראל 7 ספרות)'
      : 'Postal code must contain 5–7 digits only';
  }
  return null;
}

/**
 * Validates non-empty shipping address when required.
 */
export function validateAddress(
  value: string,
  lang: AppLanguage,
  required: boolean
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    if (!required) return null;
    return lang === 'he'
      ? 'בעת בחירת משלוח יש למלא כתובת מלאה (עיר, רחוב, מספר בית)'
      : 'Please enter a full delivery address (city, street, house number)';
  }
  if (trimmed.length < 5) {
    return lang === 'he'
      ? 'נא להזין כתובת מלאה ומפורטת יותר'
      : 'Please enter a more detailed street address';
  }
  return null;
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('972')) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

/**
 * Strips whitespace and any characters other than Hebrew/English letters and digits 0-9.
 */
export function sanitizeUsernameInput(value: string, maxLength = 30): string {
  return value.replace(/[^A-Za-z\u0590-\u05FF0-9]/g, '').slice(0, maxLength);
}

/**
 * Validates unique username: required, letters and digits only, no spaces, minimum 3 characters.
 */
export function validateUsername(value: string, lang: AppLanguage): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return lang === 'he'
      ? 'שדה חובה — יש להזין שם משתמש'
      : 'Required — please enter a username';
  }
  if (/\s/.test(value)) {
    return lang === 'he'
      ? 'שם המשתמש אינו יכול להכיל רווחים'
      : 'Username cannot contain spaces';
  }
  if (!/^[A-Za-z\u0590-\u05FF0-9]+$/.test(trimmed)) {
    return lang === 'he'
      ? 'שם המשתמש יכול להכיל אותיות ומספרים בלבד (ללא רווחים או תווים מיוחדים)'
      : 'Username must contain letters and numbers only (no spaces or special characters)';
  }
  if (trimmed.length < 3) {
    return lang === 'he'
      ? 'שם המשתמש חייב להכיל לפחות 3 תווים'
      : 'Username must be at least 3 characters long';
  }
  return null;
}

/**
 * Escapes SQL LIKE wildcards (% and _) for exact case-insensitive PostgREST ilike lookups.
 */
export function escapeSqlLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
