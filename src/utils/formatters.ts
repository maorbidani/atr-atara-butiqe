export function formatIsraeliPrice(amount: number, lang: 'he' | 'en' = 'he'): string {
  if (lang === 'en') {
    return `₪${amount.toLocaleString('en-US')}`;
  }
  return `${amount.toLocaleString('he-IL')} ₪`;
}

export function normalizeWhatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('972')) return digits;
  if (digits.startsWith('0')) return `972${digits.slice(1)}`;
  return digits;
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsappNumber(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function buildDeliveryConfirmUrl(orderNumber: string, token?: string): string {
  const cleanNum = String(orderNumber || '').replace(/^#?AT-/i, '').trim();
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://atara-boutique.app';
  const params = new URLSearchParams();
  params.set('confirmDelivery', cleanNum);
  if (token) {
    params.set('token', token);
  }
  return `${origin}/?${params.toString()}`;
}
