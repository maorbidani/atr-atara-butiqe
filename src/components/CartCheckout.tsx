import React, { useMemo, useState } from 'react';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Truck,
  MessageCircle,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  CreditCard,
  AlertTriangle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsappUrl, formatIsraeliPrice } from '../utils/formatters';

interface CartCheckoutProps {
  onBackToCatalog: () => void;
  onGoToBuilder: () => void;
}

interface ConfirmedOrderSummary {
  orderNumber: string;
  ordererName: string;
  ordererPhone: string;
  recipientName: string;
  recipientPhone: string;
  address: string;
  buildingDetails: string;
  notes: string;
  shippingName: string;
  shippingDaysText: string;
  shippingPrice: number;
  subtotal: number;
  total: number;
  itemsText: string;
  supabaseError?: string;
}

export const CartCheckout: React.FC<CartCheckoutProps> = ({
  onBackToCatalog,
  onGoToBuilder,
}) => {
  const {
    store,
    cart,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    createOrder,
  } = useStore();

  const [selectedShippingId, setSelectedShippingId] = useState<string>(
    () => store.shippingOptions[1]?.id || store.shippingOptions[0]?.id || ''
  );

  const [ordererName, setOrdererName] = useState('');
  const [ordererPhone, setOrdererPhone] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [address, setAddress] = useState('');
  const [buildingDetails, setBuildingDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bit'>('card');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderSummary | null>(null);

  const selectedShipping = useMemo(
    () =>
      store.shippingOptions.find((s) => s.id === selectedShippingId) ||
      store.shippingOptions[0],
    [store.shippingOptions, selectedShippingId]
  );

  const isPickup = useMemo(() => {
    if (!selectedShipping) return false;
    return selectedShipping.id === 'pickup' || selectedShipping.name.includes('איסוף');
  }, [selectedShipping]);

  const shippingCost = selectedShipping ? selectedShipping.price : 0;
  const grandTotal = cartSubtotal + shippingCost;

  const urgentWhatsappUrl = useMemo(
    () =>
      buildWhatsappUrl(
        store.settings.whatsappNumber,
        `היי ${store.settings.businessName}! צריכים מארז דחוף להיום, נשמח לבדוק זמינות מיידית.`
      ),
    [store.settings.whatsappNumber, store.settings.businessName]
  );

  const resolveComponentPrice = (id: string, storedPrice?: number): number => {
    if (typeof storedPrice === 'number') return storedPrice;
    const found = store.builderComponents.find((c) => c.id === id);
    return found ? found.price : 0;
  };

  const buildOrderWhatsappText = (summary: ConfirmedOrderSummary) => {
    return [
      `היי ${store.settings.businessName}, הזמנה חדשה #${summary.orderNumber} 🎉`,
      ``,
      `*פרטי המזמין:* ${summary.ordererName} (${summary.ordererPhone})`,
      summary.recipientName || summary.recipientPhone
        ? `*מקבל/ת המתנה:* ${[summary.recipientName, summary.recipientPhone]
            .filter(Boolean)
            .join(' · ')}`
        : '',
      `*כתובת:* ${summary.address || 'איסוף עצמי מהבוטיק'}`,
      summary.buildingDetails ? `*קומה / דירה / קוד:* ${summary.buildingDetails}` : '',
      summary.notes ? `*הערות להזמנה:* ${summary.notes}` : '',
      ``,
      `*פריטים בהזמנה:*`,
      summary.itemsText,
      ``,
      `*אופן קבלה:* ${summary.shippingName} (${summary.shippingDaysText})`,
      `*סה״כ לתשלום:* ${formatIsraeliPrice(summary.total)}`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!ordererName.trim() || !ordererPhone.trim()) {
      setFormError('אנא מלאו שם וטלפון של המזמין/ה');
      return;
    }

    if (!isPickup && !address.trim()) {
      setFormError('בעת בחירת משלוח יש למלא כתובת מלאה למשלוח (עיר, רחוב, מספר בית)');
      return;
    }

    setFormError('');
    setIsSubmitting(true);

    const itemsText = cart
      .map((item, index) => {
        if (item.kind === 'custom' && item.customDetails) {
          const boxPrice = resolveComponentPrice(
            item.customDetails.boxId,
            item.customDetails.boxPrice
          );
          const balloonPrice = resolveComponentPrice(
            item.customDetails.balloonId,
            item.customDetails.balloonPrice
          );
          const addonsLines =
            item.customDetails.addons.length > 0
              ? item.customDetails.addons
                  .map(
                    (a) =>
                      `   • ${a.name} (1 יח׳) - ${formatIsraeliPrice(a.price)}`
                  )
                  .join('\n')
              : '   • ללא תוספות נוספות';

          return [
            `${index + 1}. ${item.title} (כמות: ${item.quantity}) - ${formatIsraeliPrice(
              item.unitPrice * item.quantity
            )}`,
            `   • קופסה: ${item.customDetails.boxName} (1 יח׳) - ${formatIsraeliPrice(boxPrice)}`,
            `   • בלון: ${item.customDetails.balloonName} (1 יח׳) - ${formatIsraeliPrice(
              balloonPrice
            )}${
              item.customDetails.balloonText
                ? ` | כיתוב: "${item.customDetails.balloonText}"`
                : ''
            }`,
            addonsLines,
            item.customDetails.greetingCard
              ? `   • כרטיס ברכה: "${item.customDetails.greetingCard}"`
              : '',
          ]
            .filter(Boolean)
            .join('\n');
        }
        return `${index + 1}. ${item.title} (כמות: ${item.quantity}) - ${formatIsraeliPrice(
          item.unitPrice * item.quantity
        )}`;
      })
      .join('\n');

    const shippingName = selectedShipping?.name || 'משלוח';
    const shippingDaysText = selectedShipping?.deliveryDaysText || '';

    try {
      const { order: created, cloudError } = await createOrder({
        ordererName: ordererName.trim(),
        ordererPhone: ordererPhone.trim(),
        recipientName: recipientName.trim() || undefined,
        recipientPhone: recipientPhone.trim() || undefined,
        shippingName,
        shippingDaysText,
        shippingPrice: shippingCost,
        address: address.trim() || undefined,
        buildingDetails: buildingDetails.trim() || undefined,
        notes: notes.trim() || undefined,
        paymentMethod,
        items: cart,
        subtotal: cartSubtotal,
        total: grandTotal,
      });

      const cleanNum = created.orderNumber.replace(/^#?AT-/i, '');

      const summary: ConfirmedOrderSummary = {
        orderNumber: `AT-${cleanNum}`,
        ordererName: ordererName.trim(),
        ordererPhone: ordererPhone.trim(),
        recipientName: recipientName.trim(),
        recipientPhone: recipientPhone.trim(),
        address: address.trim(),
        buildingDetails: buildingDetails.trim(),
        notes: notes.trim(),
        shippingName,
        shippingDaysText,
        shippingPrice: shippingCost,
        subtotal: cartSubtotal,
        total: grandTotal,
        itemsText,
        supabaseError: cloudError,
      };

      setConfirmedOrder(summary);
      clearCart();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const orderWhatsappLink = buildWhatsappUrl(
      store.settings.whatsappNumber,
      buildOrderWhatsappText(confirmedOrder)
    );

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-24">
        <div className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/60 p-6 sm:p-10 text-center shadow-[0_20px_50px_-14px_rgba(107,20,26,0.16)]">
          <div className="w-16 h-16 rounded-full bg-[#F8EFEA] border-2 border-[#D4AF37] flex items-center justify-center mx-auto text-[#6B141A]">
            <CheckCircle2 className="w-9 h-9 text-[#D4AF37]" />
          </div>
          <h1 className="mt-4 font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A]">
            תודה רבה! ההזמנה נקלטה בהצלחה
          </h1>
          <p className="mt-2 text-sm text-[#8D3A40]">
            מספר הזמנה:{' '}
            <span className="font-bold text-[#6B141A] tabular-nums">
              #{confirmedOrder.orderNumber}
            </span>
          </p>

          {confirmedOrder.supabaseError && (
            <div
              role="alert"
              className="mt-5 rounded-2xl bg-[#F8EFEA] border-2 border-[#6B141A] p-4 text-right text-[#6B141A] shadow-sm"
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 text-[#6B141A] shrink-0" />
                <span>שגיאה בשמירה לטבלת orders ב-Supabase:</span>
              </div>
              <p
                dir="ltr"
                className="mt-2 rounded-xl bg-[#FFFFFF] border border-[#E8A5B0] px-3 py-2 text-xs sm:text-sm font-mono text-[#6B141A] break-words select-all text-left"
              >
                {confirmedOrder.supabaseError}
              </p>
              <p className="mt-2 text-xs text-[#8D3A40]">
                ההזמנה נשמרה בגיבוי המקומי/גיבוי החנות, ומוצגת כאן הודעת השגיאה המדויקת מהמסד לבדיקה.
              </p>
            </div>
          )}

          <div className="mt-6 bg-[#FDF8F5] rounded-2xl border border-[#D4AF37]/35 p-4 text-right space-y-2 text-sm text-[#6B141A]">
            <div className="flex justify-between">
              <span className="text-[#8D3A40]">מזמין/ה:</span>
              <span className="font-semibold">{confirmedOrder.ordererName}</span>
            </div>
            {confirmedOrder.recipientName && (
              <div className="flex justify-between">
                <span className="text-[#8D3A40]">מקבל/ת המתנה:</span>
                <span className="font-semibold">{confirmedOrder.recipientName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#8D3A40]">אופן קבלה:</span>
              <span className="font-semibold">{confirmedOrder.shippingName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8D3A40]">זמן אספקה משוער:</span>
              <span>{confirmedOrder.shippingDaysText}</span>
            </div>
            <div className="pt-2 border-t border-[#D4AF37]/30 flex justify-between text-base font-bold">
              <span>סה״כ לתשלום:</span>
              <span className="tabular-nums">{formatIsraeliPrice(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3">
            <a
              href={orderWhatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 px-6 min-h-[52px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm sm:text-base font-semibold hover:bg-[#821B22] transition-colors flex items-center justify-center gap-2.5 shadow-[0_12px_28px_-8px_rgba(107,20,26,0.4)]"
            >
              <MessageCircle className="w-5 h-5 text-[#D4AF37]" />
              <span>שליחת סיכום ההזמנה ישירות לוואטסאפ העסק</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onBackToCatalog();
              }}
              className="w-full py-3.5 px-6 min-h-[46px] rounded-2xl bg-[#F8EFEA] text-[#6B141A] text-sm font-medium hover:bg-[#F2E2DA] transition-colors"
            >
              חזרה לדף הבית
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-12 pb-24">
        <div className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/35 p-8 sm:p-12 text-center shadow-[0_14px_34px_-12px_rgba(107,20,26,0.1)]">
          <div className="w-16 h-16 rounded-full bg-[#F8EFEA] border border-[#D4AF37]/50 flex items-center justify-center mx-auto text-[#6B141A]">
            <ShoppingBag className="w-7 h-7 text-[#D4AF37]" />
          </div>
          <h2 className="mt-4 font-serif-luxury text-2xl font-bold text-[#6B141A]">
            סל הקניות שלכם ריק כרגע
          </h2>
          <p className="mt-2 text-sm text-[#8D3A40]">
            בחרו מארז מרגש מהקטלוג או הרכיבו מארז בעיצוב אישי עם בלון וכיתוב
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToBuilder}
              className="w-full sm:w-auto px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm font-semibold hover:bg-[#821B22] transition-colors"
            >
              להרכבת מארז אישי
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="w-full sm:w-auto px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#F8EFEA] border border-[#D4AF37]/45 text-[#6B141A] text-sm font-semibold hover:bg-[#F2E2DA] transition-colors"
            >
              חזרה לקטלוג
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-16">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A]">
            סל קניות והזמנה
          </h1>
          <p className="text-xs sm:text-sm text-[#8D3A40] mt-0.5">
            בדקו את פירוט הרכיבים ובחרו אופן משלוח נוח
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#6B141A] hover:underline whitespace-nowrap"
        >
          <ArrowRight className="w-4 h-4" />
          <span>המשך קנייה</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Column: Cart Items + Shipping + Urgent Banner */}
        <div className="lg:col-span-7 space-y-6">
          {/* Cart Items */}
          <section className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)] space-y-4">
            <h2 className="text-lg font-bold text-[#6B141A]">הפריטים בסל ({cart.length})</h2>

            <div className="divide-y divide-[#F8EFEA]">
              {cart.map((item) => {
                const boxPrice =
                  item.kind === 'custom' && item.customDetails
                    ? resolveComponentPrice(item.customDetails.boxId, item.customDetails.boxPrice)
                    : 0;
                const balloonPrice =
                  item.kind === 'custom' && item.customDetails
                    ? resolveComponentPrice(
                        item.customDetails.balloonId,
                        item.customDetails.balloonPrice
                      )
                    : 0;

                return (
                  <div key={item.cartItemId} className="py-4 first:pt-1 last:pb-1 flex gap-3.5 sm:gap-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#F8EFEA] border border-[#D4AF37]/30 overflow-hidden shrink-0 flex items-center justify-center p-1">
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain rounded-xl"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-[#6B141A] leading-snug">
                            {item.title}
                          </h3>
                          {item.kind === 'ready' && (
                            <p className="text-xs text-[#8D3A40] mt-0.5 tabular-nums">
                              מארז מוכן · {formatIsraeliPrice(item.unitPrice)} ליחידה
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.cartItemId)}
                          aria-label={`הסרת ${item.title}`}
                          className="p-2 text-[#A46469] hover:text-[#6B141A] rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Detailed Line-by-Line Component Breakdown for Custom Packages */}
                      {item.kind === 'custom' && item.customDetails && (
                        <div className="mt-2.5 bg-[#FDF8F5] rounded-2xl p-3 border border-[#D4AF37]/30 space-y-1.5 text-xs">
                          <div className="text-[11px] font-bold text-[#B68F20] mb-1">
                            פירוט רכיבי המארז האישי (ליחידה):
                          </div>

                          {/* Box row */}
                          <div className="flex items-center justify-between gap-2 text-[#6B141A]">
                            <span>
                              קופסה: <span className="font-semibold">{item.customDetails.boxName}</span>
                            </span>
                            <span className="tabular-nums shrink-0 text-[#8D3A40]">
                              1 יח׳ · <strong className="text-[#6B141A]">{formatIsraeliPrice(boxPrice)}</strong>
                            </span>
                          </div>

                          {/* Balloon row */}
                          {item.customDetails.balloonName && item.customDetails.balloonName !== 'ללא בלון' && (
                            <div className="flex items-start justify-between gap-2 text-[#6B141A]">
                              <div>
                                <span>
                                  בלון:{' '}
                                  <span className="font-semibold">{item.customDetails.balloonName}</span>
                                </span>
                                {item.customDetails.balloonText && (
                                  <div className="text-[#8D3A40] mt-0.5">
                                    כיתוב:{' '}
                                    <span className="font-calligraphy font-bold text-[#6B141A]">
                                      &ldquo;{item.customDetails.balloonText}&rdquo;
                                    </span>
                                  </div>
                                )}
                              </div>
                              <span className="tabular-nums shrink-0 text-[#8D3A40]">
                                1 יח׳ ·{' '}
                                <strong className="text-[#6B141A]">
                                  {formatIsraeliPrice(balloonPrice)}
                                </strong>
                              </span>
                            </div>
                          )}

                          {/* Each selected addon row */}
                          {item.customDetails.addons.map((addon) => (
                            <div
                              key={addon.id}
                              className="flex items-center justify-between gap-2 text-[#6B141A]"
                            >
                              <span>
                                תוספת: <span className="font-semibold">{addon.name}</span>
                              </span>
                              <span className="tabular-nums shrink-0 text-[#8D3A40]">
                                1 יח׳ ·{' '}
                                <strong className="text-[#6B141A]">
                                  {formatIsraeliPrice(addon.price)}
                                </strong>
                              </span>
                            </div>
                          ))}

                          {/* Greeting card */}
                          {item.customDetails.greetingCard && (
                            <div className="pt-1 border-t border-[#D4AF37]/20 flex items-start justify-between gap-2 text-[#8D3A40]">
                              <span>
                                כרטיס ברכה: &ldquo;{item.customDetails.greetingCard}&rdquo;
                              </span>
                              <span className="shrink-0">ללא עלות</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/40">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.cartItemId, -1)}
                            aria-label="הפחת כמות"
                            className="w-9 h-9 flex items-center justify-center text-[#6B141A] hover:bg-[#F8EFEA] rounded-r-xl"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-sm font-bold text-[#6B141A] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.cartItemId, 1)}
                            aria-label="הוסף כמות"
                            className="w-9 h-9 flex items-center justify-center text-[#6B141A] hover:bg-[#F8EFEA] rounded-l-xl"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm sm:text-base font-bold text-[#6B141A] tabular-nums">
                          {formatIsraeliPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Shipping Options (No Date Picker) */}
          <section className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-4">
              <Truck className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="text-lg font-bold text-[#6B141A]">בחירת אופן קבלה ומשלוח</h2>
            </div>

            <div className="space-y-3">
              {store.shippingOptions.map((option) => {
                const isSelected = selectedShipping?.id === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedShippingId(option.id)}
                    className={`w-full text-right rounded-2xl p-4 border-2 transition-all flex items-center justify-between gap-4 min-h-[64px] ${
                      isSelected
                        ? 'bg-[#FDF8F5] border-[#6B141A]'
                        : 'bg-[#FFFFFF] border-[#F8EFEA] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-[#6B141A]' : 'border-[#D4AF37]'
                        }`}
                      >
                        {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-[#6B141A]" />}
                      </span>
                      <div>
                        <div className="text-sm sm:text-base font-bold text-[#6B141A]">
                          {option.name}
                        </div>
                        <div className="text-xs sm:text-sm text-[#8D3A40] mt-0.5">
                          {option.deliveryDaysText}
                        </div>
                      </div>
                    </div>

                    <span className="text-sm sm:text-base font-bold text-[#6B141A] tabular-nums whitespace-nowrap">
                      {option.price === 0 ? 'ללא עלות' : formatIsraeliPrice(option.price)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Urgent Same-Day Banner */}
            <div className="mt-5 rounded-2xl bg-gradient-to-l from-[#F8EFEA] to-[#FDF8F5] border border-[#D4AF37]/65 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#6B141A] font-medium leading-relaxed">
                צריכים את המתנה דחוף להיום? לחצו כאן לבדיקת זמינות מיידית מולנו בוואטסאפ
              </div>
              <a
                href={urgentWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#6B141A] text-[#FDF8F5] text-xs sm:text-sm font-semibold hover:bg-[#821B22] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                <span>זמינות מיידית בוואטסאפ</span>
              </a>
            </div>
          </section>
        </div>

        {/* Left Column: Customer/Recipient Form + Checkout Summary */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleCheckoutSubmit}
            className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/40 p-5 sm:p-6 shadow-[0_14px_34px_-12px_rgba(107,20,26,0.12)] space-y-4 lg:sticky lg:top-20"
          >
            <h2 className="text-lg font-bold text-[#6B141A]">פרטי הזמנה ותשלום</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                  שם המזמין/ה <span className="text-[#C81E2B]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={ordererName}
                  onChange={(e) => setOrdererName(e.target.value)}
                  placeholder="שם מלא"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                  טלפון המזמין/ה <span className="text-[#C81E2B]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={ordererPhone}
                  onChange={(e) => setOrdererPhone(e.target.value)}
                  placeholder="050-0000000"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            {/* Recipient Name & Phone — Optional (NO asterisk, NO required) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                  שם מקבל/ת המתנה
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="אופציונלי"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                  טלפון מקבל/ת המתנה
                </label>
                <input
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="אופציונלי"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            {/* Full Shipping Address — Required with Red Asterisk when Delivery is selected */}
            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                כתובת מלאה למשלוח (עיר, רחוב, מספר בית ודירה){' '}
                {!isPickup && <span className="text-[#C81E2B]">*</span>}
              </label>
              <input
                type="text"
                required={!isPickup}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={
                  isPickup
                    ? 'אופציונלי (איסוף עצמי מהבוטיק)'
                    : 'חובה בעת בחירת משלוח: עיר, רחוב, מספר בית'
                }
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            {/* Dedicated Building/Apartment/Entry Code Field (Optional) */}
            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                קומה, דירה וקוד כניסה לבניין
              </label>
              <input
                type="text"
                value={buildingDetails}
                onChange={(e) => setBuildingDetails(e.target.value)}
                placeholder="לדוגמה: קומה 3, דירה 12, קוד 1234# (אופציונלי)"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            {/* General Order Notes (Separate from building code) */}
            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                הערות כלליות להזמנה
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="הנחיות מיוחדות לשליח או בקשות עיצוב נוספות..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            {/* Payment Method (Simulated / Ready for Clearing) */}
            <div className="pt-2 border-t border-[#F8EFEA]">
              <div className="text-xs font-semibold text-[#6B141A] mb-2">
                אמצעי תשלום מאובטח
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-2.5 px-3 min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    paymentMethod === 'card'
                      ? 'bg-[#FDF8F5] border-[#6B141A] text-[#6B141A]'
                      : 'bg-[#FFFFFF] border-[#F8EFEA] text-[#8D3A40]'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#D4AF37]" />
                  <span>כרטיס אשראי</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bit')}
                  className={`py-2.5 px-3 min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    paymentMethod === 'bit'
                      ? 'bg-[#FDF8F5] border-[#6B141A] text-[#6B141A]'
                      : 'bg-[#FFFFFF] border-[#F8EFEA] text-[#8D3A40]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                  <span>Bit / פייבוקס</span>
                </button>
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="bg-[#FDF8F5] rounded-2xl border border-[#D4AF37]/30 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#8D3A40]">
                <span>סכום המארזים:</span>
                <span className="tabular-nums font-medium text-[#6B141A]">
                  {formatIsraeliPrice(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#8D3A40]">
                <span>{selectedShipping?.name || 'משלוח'}:</span>
                <span className="tabular-nums font-medium text-[#6B141A]">
                  {shippingCost === 0 ? 'חינם' : formatIsraeliPrice(shippingCost)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#D4AF37]/30 flex justify-between text-base sm:text-lg font-bold text-[#6B141A]">
                <span>סה״כ לתשלום:</span>
                <span className="tabular-nums">{formatIsraeliPrice(grandTotal)}</span>
              </div>
            </div>

            {formError && (
              <p className="text-xs font-semibold text-[#6B141A] bg-[#F8EFEA] border border-[#E8A5B0] rounded-xl p-3">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 px-6 min-h-[52px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm sm:text-base font-semibold hover:bg-[#821B22] active:scale-[0.98] disabled:opacity-70 transition-all shadow-[0_12px_28px_-8px_rgba(107,20,26,0.42)] flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
              <span>{isSubmitting ? 'שומר את ההזמנה...' : 'אישור הזמנה ותשלום מאובטח'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
