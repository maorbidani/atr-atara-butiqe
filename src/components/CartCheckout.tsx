import React, { useEffect, useMemo, useState } from 'react';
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
  ArrowLeft,
  CreditCard,
  AlertTriangle,
  Lock,
  UserCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePreferences } from '../context/PreferencesContext';
import { buildWhatsappUrl, formatIsraeliPrice } from '../utils/formatters';
import {
  getLocalizedCartItemDisplay,
  getLocalizedShipping,
  translateShippingName,
} from '../i18n/translations';
import {
  sanitizeDigitsInput,
  sanitizeNameInput,
  validateAddress,
  validateIsraeliPhone,
  validatePersonName,
  validatePostalCode,
} from '../utils/validators';

interface CartCheckoutProps {
  onBackToCatalog: () => void;
  onGoToBuilder: () => void;
  onGoToAccount: () => void;
}

interface ConfirmedOrderSummary {
  orderNumber: string;
  ordererName: string;
  ordererPhone: string;
  recipientName: string;
  recipientPhone: string;
  address: string;
  postalCode: string;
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

interface CheckoutFieldErrors {
  ordererName?: string | null;
  ordererPhone?: string | null;
  recipientName?: string | null;
  recipientPhone?: string | null;
  address?: string | null;
  postalCode?: string | null;
}

export const CartCheckout: React.FC<CartCheckoutProps> = ({
  onBackToCatalog,
  onGoToBuilder,
  onGoToAccount,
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
  const { lang, isRtl, t, customer, isLoggedIn, openAuthModal } = usePreferences();

  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'form'>('cart');
  const [selectedShippingId, setSelectedShippingId] = useState<string>(
    () => store.shippingOptions[1]?.id || store.shippingOptions[0]?.id || ''
  );

  const [ordererName, setOrdererName] = useState(() => customer?.name || '');
  const [ordererPhone, setOrdererPhone] = useState(() => customer?.phone || '');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [buildingDetails, setBuildingDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bit'>('card');

  const [fieldErrors, setFieldErrors] = useState<CheckoutFieldErrors>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderSummary | null>(null);

  // Pre-fill verified customer session details upon login
  useEffect(() => {
    if (customer) {
      if (customer.phone && !ordererPhone) {
        setOrdererPhone(sanitizeDigitsInput(customer.phone, 10));
      }
      if (customer.name && !ordererName) {
        setOrdererName(sanitizeNameInput(customer.name, lang));
      }
    }
  }, [customer, lang, ordererName, ordererPhone]);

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
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const ForwardArrow = isRtl ? ArrowLeft : ArrowRight;

  const urgentWhatsappUrl = useMemo(
    () =>
      buildWhatsappUrl(
        store.settings.whatsappNumber,
        lang === 'en'
          ? `Hi ${store.settings.businessName}! We need an urgent gift box today, could we check availability?`
          : `היי ${store.settings.businessName}! צריכים מארז דחוף להיום, נשמח לבדוק זמינות מיידית.`
      ),
    [store.settings.whatsappNumber, store.settings.businessName, lang]
  );

  const resolveComponentPrice = (id: string, storedPrice?: number): number => {
    if (typeof storedPrice === 'number') return storedPrice;
    const found = store.builderComponents.find((c) => c.id === id);
    return found ? found.price : 0;
  };

  const handleProceedToCheckout = () => {
    if (!isLoggedIn) {
      // Guest clicks "Proceed to Checkout" -> open SMS Auth modal; once verified, cart stays intact & transitions automatically to checkout form!
      openAuthModal(() => setCheckoutStep('form'));
      return;
    }
    setCheckoutStep('form');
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
      `*כתובת:* ${summary.address || 'איסוף עצמי מהבוטיק'}${
        summary.postalCode ? ` (מיקוד: ${summary.postalCode})` : ''
      }`,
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

    // Gate: enforce customer auth if session disappeared
    if (!isLoggedIn) {
      openAuthModal(() => setCheckoutStep('form'));
      return;
    }

    // Strict Form Validation across all fields
    const nextErrors: CheckoutFieldErrors = {
      ordererName: validatePersonName(ordererName, lang, true),
      ordererPhone: validateIsraeliPhone(ordererPhone, lang, { required: true, mobileOnly: false }),
      recipientName: validatePersonName(recipientName, lang, false),
      recipientPhone: validateIsraeliPhone(recipientPhone, lang, { required: false, mobileOnly: false }),
      address: validateAddress(address, lang, !isPickup),
      postalCode: validatePostalCode(postalCode, lang, false),
    };

    setFieldErrors(nextErrors);

    const hasAnyError = Object.values(nextErrors).some((msg) => Boolean(msg));
    if (hasAnyError) {
      setFormError(t.fixValidationError);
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
                  .map((a) => `   • ${a.name} (1 יח׳) - ${formatIsraeliPrice(a.price)}`)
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
    const trimmedPostal = postalCode.trim();
    const combinedAddress =
      address.trim() && trimmedPostal
        ? `${address.trim()} · ${lang === 'he' ? 'מיקוד' : 'Zip'} ${trimmedPostal}`
        : address.trim();

    try {
      const { order: created, cloudError } = await createOrder({
        ordererName: ordererName.trim(),
        ordererPhone: ordererPhone.trim(),
        customerEmail: customer?.email,
        recipientName: recipientName.trim() || undefined,
        recipientPhone: recipientPhone.trim() || undefined,
        shippingName,
        shippingDaysText,
        shippingPrice: shippingCost,
        address: combinedAddress || undefined,
        postalCode: trimmedPostal || undefined,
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
        postalCode: trimmedPostal,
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
        <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/60 p-6 sm:p-10 text-center shadow-[0_20px_50px_-14px_rgba(107,20,26,0.16)]">
          <div className="w-16 h-16 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border-2 border-[#D4AF37] flex items-center justify-center mx-auto text-[#6B141A]">
            <CheckCircle2 className="w-9 h-9 text-[#D4AF37]" />
          </div>
          <h1 className="mt-4 font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
            {t.confirmedTitle}
          </h1>
          <p className="mt-2 text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
            {t.confirmedOrderNum}{' '}
            <span className="font-bold text-[#6B141A] dark:text-[#D4AF37] tabular-nums">
              #{confirmedOrder.orderNumber}
            </span>
          </p>

          {confirmedOrder.supabaseError && (
            <div
              role="alert"
              className="mt-5 rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border-2 border-[#6B141A] dark:border-[#D4AF37] p-4 text-start text-[#6B141A] dark:text-[#FDF8F5] shadow-sm"
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 text-[#D4AF37]" />
                <span>Supabase orders insert notice:</span>
              </div>
              <p
                dir="ltr"
                className="mt-2 rounded-xl bg-[#FFFFFF] dark:bg-[#1F080A] border border-[#E8A5B0] dark:border-[#D4AF37]/40 px-3 py-2 text-xs sm:text-sm font-mono text-[#6B141A] dark:text-[#FDF8F5] break-words select-all text-left"
              >
                {confirmedOrder.supabaseError}
              </p>
            </div>
          )}

          <div className="mt-6 bg-[#FDF8F5] dark:bg-[#1F080A] rounded-2xl border border-[#D4AF37]/35 p-4 text-start space-y-2 text-sm text-[#6B141A] dark:text-[#FDF8F5]">
            <div className="flex justify-between">
              <span className="text-[#8D3A40] dark:text-[#E8D5D7]">{t.ordererNameLabel}:</span>
              <span className="font-semibold">{confirmedOrder.ordererName}</span>
            </div>
            {confirmedOrder.recipientName && (
              <div className="flex justify-between">
                <span className="text-[#8D3A40] dark:text-[#E8D5D7]">{t.recipientNameLabel}:</span>
                <span className="font-semibold">{confirmedOrder.recipientName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#8D3A40] dark:text-[#E8D5D7]">{t.shippingHeading}:</span>
              <span className="font-semibold">
                {translateShippingName(confirmedOrder.shippingName, lang)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#D4AF37]/30 flex justify-between text-base font-bold">
              <span>{t.totalLabel}</span>
              <span className="tabular-nums">{formatIsraeliPrice(confirmedOrder.total, lang)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3">
            <a
              href={orderWhatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 px-6 min-h-[52px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm sm:text-base font-semibold hover:opacity-95 transition-opacity flex items-center justify-center gap-2.5 shadow-[0_12px_28px_-8px_rgba(107,20,26,0.4)]"
            >
              <MessageCircle className="w-5 h-5 text-[#D4AF37] dark:text-[#1F080A]" />
              <span>{t.confirmedWhatsappBtn}</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onGoToAccount();
              }}
              className="w-full py-3.5 px-6 min-h-[46px] rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/60 text-[#6B141A] dark:text-[#FDF8F5] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              {t.confirmedTrackBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onBackToCatalog();
              }}
              className="w-full py-3.5 px-6 min-h-[46px] rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] text-sm font-medium hover:opacity-90 transition-opacity"
            >
              {t.confirmedBackHomeBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-12 pb-24">
        <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/35 p-8 sm:p-12 text-center shadow-[0_14px_34px_-12px_rgba(107,20,26,0.1)]">
          <div className="w-16 h-16 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/50 flex items-center justify-center mx-auto text-[#6B141A]">
            <ShoppingBag className="w-7 h-7 text-[#D4AF37]" />
          </div>
          <h2 className="mt-4 font-serif-luxury text-2xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
            {t.cartEmptyTitle}
          </h2>
          <p className="mt-2 text-sm text-[#8D3A40] dark:text-[#E8D5D7]">{t.cartEmptySubtitle}</p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToBuilder}
              className="w-full sm:w-auto px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-semibold hover:opacity-95 transition-opacity"
            >
              {t.heroPrimaryCta}
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="w-full sm:w-auto px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/45 text-[#6B141A] dark:text-[#FDF8F5] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              {t.cartBackCatalog}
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
          <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
            {t.cartTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] mt-0.5">
            {t.cartSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#6B141A] dark:text-[#FDF8F5] hover:underline whitespace-nowrap"
        >
          <BackArrow className="w-4 h-4" />
          <span>{t.continueShopping}</span>
        </button>
      </div>

      {/* Step 1: Cart Review View OR Step 2: Checkout Details Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={
            checkoutStep === 'cart' ? 'lg:col-span-7 space-y-6' : 'lg:col-span-7 space-y-6'
          }
        >
          {/* Cart Items Card */}
          <section className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)] space-y-4">
            <h2 className="text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
              {t.cartItemsHeading} ({cart.length})
            </h2>

            <div className="divide-y divide-[#F8EFEA] dark:divide-[#D4AF37]/20">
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

                const locItem = getLocalizedCartItemDisplay(item, store, lang);

                return (
                  <div
                    key={item.cartItemId}
                    className="py-4 first:pt-1 last:pb-1 flex gap-3.5 sm:gap-4"
                  >
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/30 overflow-hidden shrink-0 flex items-center justify-center p-1">
                      <img
                        src={item.image}
                        alt={locItem.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain rounded-xl"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-[#6B141A] dark:text-[#FDF8F5] leading-snug">
                            {locItem.title}
                          </h3>
                          {item.kind === 'ready' && (
                            <p className="text-xs text-[#8D3A40] dark:text-[#E8D5D7] mt-0.5 tabular-nums">
                              {formatIsraeliPrice(item.unitPrice, lang)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.cartItemId)}
                          aria-label={locItem.title}
                          className="p-2 text-[#A46469] dark:text-[#CFA8AC] hover:text-[#6B141A] dark:hover:text-[#FDF8F5] rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {item.kind === 'custom' && item.customDetails && (
                        <div className="mt-2.5 bg-[#FDF8F5] dark:bg-[#1F080A] rounded-2xl p-3 border border-[#D4AF37]/30 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2 text-[#6B141A] dark:text-[#FDF8F5]">
                            <span>
                              <span className="font-semibold">{locItem.boxName}</span>
                            </span>
                            <span className="tabular-nums shrink-0 text-[#8D3A40] dark:text-[#E8D5D7]">
                              {formatIsraeliPrice(boxPrice, lang)}
                            </span>
                          </div>

                          {locItem.balloonName && (
                            <div className="flex items-start justify-between gap-2 text-[#6B141A] dark:text-[#FDF8F5]">
                              <div>
                                <span className="font-semibold">{locItem.balloonName}</span>
                                {item.customDetails.balloonText && (
                                  <div className="text-[#8D3A40] dark:text-[#D4AF37] mt-0.5">
                                    <span className="font-calligraphy font-bold">
                                      &ldquo;{item.customDetails.balloonText}&rdquo;
                                    </span>
                                  </div>
                                )}
                              </div>
                              <span className="tabular-nums shrink-0 text-[#8D3A40] dark:text-[#E8D5D7]">
                                {formatIsraeliPrice(balloonPrice, lang)}
                              </span>
                            </div>
                          )}

                          {locItem.addons.map((addon) => (
                            <div
                              key={addon.id}
                              className="flex items-center justify-between gap-2 text-[#6B141A] dark:text-[#FDF8F5]"
                            >
                              <span className="font-semibold">{addon.name}</span>
                              <span className="tabular-nums shrink-0 text-[#8D3A40] dark:text-[#E8D5D7]">
                                {formatIsraeliPrice(addon.price, lang)}
                              </span>
                            </div>
                          ))}

                          {item.customDetails.greetingCard && (
                            <div className="pt-1 border-t border-[#D4AF37]/20 text-[#8D3A40] dark:text-[#E8D5D7]">
                              &ldquo;{item.customDetails.greetingCard}&rdquo;
                            </div>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/40">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.cartItemId, -1)}
                            className="w-9 h-9 flex items-center justify-center text-[#6B141A] dark:text-[#FDF8F5] hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116] rounded-s-xl"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-sm font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.cartItemId, 1)}
                            className="w-9 h-9 flex items-center justify-center text-[#6B141A] dark:text-[#FDF8F5] hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116] rounded-e-xl"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm sm:text-base font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                          {formatIsraeliPrice(item.unitPrice * item.quantity, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Shipping Selector */}
          <section className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-4">
              <Truck className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                {t.shippingHeading}
              </h2>
            </div>

            <div className="space-y-3">
              {store.shippingOptions.map((option) => {
                const isSelected = selectedShipping?.id === option.id;
                const locShip = getLocalizedShipping(option, lang);
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedShippingId(option.id)}
                    className={`w-full text-start rounded-2xl p-4 border-2 transition-all flex items-center justify-between gap-4 min-h-[64px] ${
                      isSelected
                        ? 'bg-[#FDF8F5] dark:bg-[#3A1116] border-[#6B141A] dark:border-[#D4AF37]'
                        : 'bg-[#FFFFFF] dark:bg-[#2D0C10] border-[#F8EFEA] dark:border-[#D4AF37]/25 hover:border-[#D4AF37]/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-[#6B141A] dark:border-[#D4AF37]' : 'border-[#D4AF37]'
                        }`}
                      >
                        {isSelected && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#6B141A] dark:bg-[#D4AF37]" />
                        )}
                      </span>
                      <div>
                        <div className="text-sm sm:text-base font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                          {locShip.name}
                        </div>
                        <div className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] mt-0.5">
                          {locShip.deliveryDaysText}
                        </div>
                      </div>
                    </div>

                    <span className="text-sm sm:text-base font-bold text-[#6B141A] dark:text-[#D4AF37] tabular-nums whitespace-nowrap">
                      {option.price === 0 ? t.freeLabel : formatIsraeliPrice(option.price, lang)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-2xl bg-gradient-to-l from-[#F8EFEA] to-[#FDF8F5] dark:from-[#3A1116] dark:to-[#2D0C10] border border-[#D4AF37]/65 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#6B141A] dark:text-[#FDF8F5] font-medium leading-relaxed">
                {t.urgentTitle}
              </div>
              <a
                href={urgentWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-[#D4AF37] dark:text-[#1F080A]" />
                <span>{t.urgentBtn}</span>
              </a>
            </div>
          </section>
        </div>

        {/* Right/Left Column: Step 1 Summary CTA OR Step 2 Customer Form */}
        <div className="lg:col-span-5">
          {checkoutStep === 'cart' ? (
            <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/45 p-5 sm:p-6 shadow-[0_14px_34px_-12px_rgba(107,20,26,0.12)] space-y-5 lg:sticky lg:top-20">
              <h2 className="text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                {t.checkoutFormHeading}
              </h2>

              <div className="bg-[#FDF8F5] dark:bg-[#1F080A] rounded-2xl border border-[#D4AF37]/30 p-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-[#8D3A40] dark:text-[#E8D5D7]">
                  <span>{t.subtotalLabel}</span>
                  <span className="tabular-nums font-medium text-[#6B141A] dark:text-[#FDF8F5]">
                    {formatIsraeliPrice(cartSubtotal, lang)}
                  </span>
                </div>
                <div className="flex justify-between text-[#8D3A40] dark:text-[#E8D5D7]">
                  <span>
                    {selectedShipping ? getLocalizedShipping(selectedShipping, lang).name : ''}:
                  </span>
                  <span className="tabular-nums font-medium text-[#6B141A] dark:text-[#FDF8F5]">
                    {shippingCost === 0 ? t.freeLabel : formatIsraeliPrice(shippingCost, lang)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#D4AF37]/30 flex justify-between text-base sm:text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                  <span>{t.totalLabel}</span>
                  <span className="tabular-nums text-[#6B141A] dark:text-[#D4AF37]">
                    {formatIsraeliPrice(grandTotal, lang)}
                  </span>
                </div>
              </div>

              {!isLoggedIn && (
                <div className="rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/45 p-3.5 flex items-start gap-2.5 text-xs text-[#6B141A] dark:text-[#E8D5D7]">
                  <Lock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>{t.authRequiredForCheckoutNote}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleProceedToCheckout}
                className="w-full py-4 px-6 min-h-[52px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm sm:text-base font-bold hover:opacity-95 active:scale-[0.98] transition-all shadow-[0_12px_28px_-8px_rgba(107,20,26,0.42)] flex items-center justify-center gap-2"
              >
                <span>{t.proceedToCheckoutBtn}</span>
                <ForwardArrow className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleCheckoutSubmit}
              noValidate
              className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/45 p-5 sm:p-6 shadow-[0_14px_34px_-12px_rgba(107,20,26,0.12)] space-y-4 lg:sticky lg:top-20"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                  {t.checkoutFormHeading}
                </h2>
                <button
                  type="button"
                  onClick={() => setCheckoutStep('cart')}
                  className="text-xs font-semibold text-[#8D3A40] dark:text-[#D4AF37] hover:underline"
                >
                  {t.backToCartReviewBtn}
                </button>
              </div>

              {customer && (
                <div className="rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/35 px-3 py-2 flex items-center gap-2 text-xs text-[#6B141A] dark:text-[#E8D5D7]">
                  <UserCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span dir="ltr" className="truncate">
                    {customer.username ? `@${customer.username} · ` : ''}
                    {customer.email}
                    {customer.phone ? ` · ${customer.phone}` : ''}
                  </span>
                </div>
              )}

              {/* Orderer Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                    {t.ordererNameLabel}{' '}
                    <span className="text-[#C81E2B] dark:text-[#FDA4AF]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={ordererName}
                    onChange={(e) => {
                      const cleaned = sanitizeNameInput(e.target.value, lang);
                      setOrdererName(cleaned);
                      setFieldErrors((prev) => ({
                        ...prev,
                        ordererName: validatePersonName(cleaned, lang, true),
                      }));
                    }}
                    placeholder={lang === 'he' ? t.lettersOnlyHintHe : t.lettersOnlyHintEn}
                    className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border text-sm text-[#6B141A] dark:text-[#FDF8F5] focus:outline-none ${
                      fieldErrors.ordererName
                        ? 'border-[#B91C1C] dark:border-[#FDA4AF]'
                        : 'border-[#E8A5B0]/60 dark:border-[#D4AF37]/40 focus:border-[#D4AF37]'
                    }`}
                  />
                  {fieldErrors.ordererName && (
                    <p className="mt-1 text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                      {fieldErrors.ordererName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                    {t.ordererPhoneLabel}{' '}
                    <span className="text-[#C81E2B] dark:text-[#FDA4AF]">*</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={10}
                    required
                    value={ordererPhone}
                    onChange={(e) => {
                      const digits = sanitizeDigitsInput(e.target.value, 10);
                      setOrdererPhone(digits);
                      setFieldErrors((prev) => ({
                        ...prev,
                        ordererPhone: validateIsraeliPhone(digits, lang, {
                          required: true,
                          mobileOnly: false,
                        }),
                      }));
                    }}
                    placeholder="0501234567"
                    className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border text-sm text-[#6B141A] dark:text-[#FDF8F5] tabular-nums focus:outline-none ${
                      fieldErrors.ordererPhone
                        ? 'border-[#B91C1C] dark:border-[#FDA4AF]'
                        : 'border-[#E8A5B0]/60 dark:border-[#D4AF37]/40 focus:border-[#D4AF37]'
                    }`}
                  />
                  {fieldErrors.ordererPhone && (
                    <p className="mt-1 text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                      {fieldErrors.ordererPhone}
                    </p>
                  )}
                </div>
              </div>

              {/* Recipient Name & Phone (Optional, strict letters/digits validation if filled) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                    {t.recipientNameLabel}
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => {
                      const cleaned = sanitizeNameInput(e.target.value, lang);
                      setRecipientName(cleaned);
                      setFieldErrors((prev) => ({
                        ...prev,
                        recipientName: validatePersonName(cleaned, lang, false),
                      }));
                    }}
                    placeholder={t.optionalPlaceholder}
                    className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border text-sm text-[#6B141A] dark:text-[#FDF8F5] focus:outline-none ${
                      fieldErrors.recipientName
                        ? 'border-[#B91C1C] dark:border-[#FDA4AF]'
                        : 'border-[#E8A5B0]/60 dark:border-[#D4AF37]/40 focus:border-[#D4AF37]'
                    }`}
                  />
                  {fieldErrors.recipientName && (
                    <p className="mt-1 text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                      {fieldErrors.recipientName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                    {t.recipientPhoneLabel}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={10}
                    value={recipientPhone}
                    onChange={(e) => {
                      const digits = sanitizeDigitsInput(e.target.value, 10);
                      setRecipientPhone(digits);
                      setFieldErrors((prev) => ({
                        ...prev,
                        recipientPhone: validateIsraeliPhone(digits, lang, {
                          required: false,
                          mobileOnly: false,
                        }),
                      }));
                    }}
                    placeholder={t.optionalPlaceholder}
                    className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border text-sm text-[#6B141A] dark:text-[#FDF8F5] tabular-nums focus:outline-none ${
                      fieldErrors.recipientPhone
                        ? 'border-[#B91C1C] dark:border-[#FDA4AF]'
                        : 'border-[#E8A5B0]/60 dark:border-[#D4AF37]/40 focus:border-[#D4AF37]'
                    }`}
                  />
                  {fieldErrors.recipientPhone && (
                    <p className="mt-1 text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                      {fieldErrors.recipientPhone}
                    </p>
                  )}
                </div>
              </div>

              {/* Address + Postal Code */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                    {t.addressLabel}{' '}
                    {!isPickup && <span className="text-[#C81E2B] dark:text-[#FDA4AF]">*</span>}
                  </label>
                  <input
                    type="text"
                    required={!isPickup}
                    value={address}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAddress(v);
                      setFieldErrors((prev) => ({
                        ...prev,
                        address: validateAddress(v, lang, !isPickup),
                      }));
                    }}
                    placeholder={
                      isPickup ? t.addressPlaceholderPickup : t.addressPlaceholderDelivery
                    }
                    className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border text-sm text-[#6B141A] dark:text-[#FDF8F5] focus:outline-none ${
                      fieldErrors.address
                        ? 'border-[#B91C1C] dark:border-[#FDA4AF]'
                        : 'border-[#E8A5B0]/60 dark:border-[#D4AF37]/40 focus:border-[#D4AF37]'
                    }`}
                  />
                  {fieldErrors.address && (
                    <p className="mt-1 text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                      {fieldErrors.address}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                    {t.postalCodeLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={7}
                    value={postalCode}
                    onChange={(e) => {
                      const digits = sanitizeDigitsInput(e.target.value, 7);
                      setPostalCode(digits);
                      setFieldErrors((prev) => ({
                        ...prev,
                        postalCode: validatePostalCode(digits, lang, false),
                      }));
                    }}
                    placeholder="6100001"
                    className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border text-sm text-[#6B141A] dark:text-[#FDF8F5] tabular-nums focus:outline-none ${
                      fieldErrors.postalCode
                        ? 'border-[#B91C1C] dark:border-[#FDA4AF]'
                        : 'border-[#E8A5B0]/60 dark:border-[#D4AF37]/40 focus:border-[#D4AF37]'
                    }`}
                  />
                  {fieldErrors.postalCode && (
                    <p className="mt-1 text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                      {fieldErrors.postalCode}
                    </p>
                  )}
                </div>
              </div>

              {/* Building Details */}
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                  {t.buildingDetailsLabel}
                </label>
                <input
                  type="text"
                  value={buildingDetails}
                  onChange={(e) => setBuildingDetails(e.target.value)}
                  placeholder={t.buildingDetailsPlaceholder}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/60 dark:border-[#D4AF37]/40 text-sm text-[#6B141A] dark:text-[#FDF8F5] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {/* General Order Notes */}
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1">
                  {t.notesLabel}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.notesPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/60 dark:border-[#D4AF37]/40 text-sm text-[#6B141A] dark:text-[#FDF8F5] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {/* Payment Method */}
              <div className="pt-2 border-t border-[#F8EFEA] dark:border-[#D4AF37]/25">
                <div className="text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-2">
                  {t.paymentMethodLabel}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2.5 px-3 min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      paymentMethod === 'card'
                        ? 'bg-[#FDF8F5] dark:bg-[#3A1116] border-[#6B141A] dark:border-[#D4AF37] text-[#6B141A] dark:text-[#FDF8F5]'
                        : 'bg-[#FFFFFF] dark:bg-[#1F080A] border-[#F8EFEA] dark:border-[#D4AF37]/25 text-[#8D3A40] dark:text-[#CFA8AC]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-[#D4AF37]" />
                    <span>{t.paymentCard}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bit')}
                    className={`py-2.5 px-3 min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      paymentMethod === 'bit'
                        ? 'bg-[#FDF8F5] dark:bg-[#3A1116] border-[#6B141A] dark:border-[#D4AF37] text-[#6B141A] dark:text-[#FDF8F5]'
                        : 'bg-[#FFFFFF] dark:bg-[#1F080A] border-[#F8EFEA] dark:border-[#D4AF37]/25 text-[#8D3A40] dark:text-[#CFA8AC]'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                    <span>{t.paymentBit}</span>
                  </button>
                </div>
              </div>

              {/* Totals Breakdown */}
              <div className="bg-[#FDF8F5] dark:bg-[#1F080A] rounded-2xl border border-[#D4AF37]/30 p-4 space-y-2 text-sm">
                <div className="flex justify-between text-[#8D3A40] dark:text-[#E8D5D7]">
                  <span>{t.subtotalLabel}</span>
                  <span className="tabular-nums font-medium text-[#6B141A] dark:text-[#FDF8F5]">
                    {formatIsraeliPrice(cartSubtotal, lang)}
                  </span>
                </div>
                <div className="flex justify-between text-[#8D3A40] dark:text-[#E8D5D7]">
                  <span>
                    {selectedShipping ? getLocalizedShipping(selectedShipping, lang).name : ''}:
                  </span>
                  <span className="tabular-nums font-medium text-[#6B141A] dark:text-[#FDF8F5]">
                    {shippingCost === 0 ? t.freeLabel : formatIsraeliPrice(shippingCost, lang)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#D4AF37]/30 flex justify-between text-base sm:text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                  <span>{t.totalLabel}</span>
                  <span className="tabular-nums dark:text-[#D4AF37]">
                    {formatIsraeliPrice(grandTotal, lang)}
                  </span>
                </div>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#E8A5B0] dark:border-[#D4AF37]/50 rounded-xl p-3">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-6 min-h-[52px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm sm:text-base font-semibold hover:opacity-95 active:scale-[0.98] disabled:opacity-70 transition-all shadow-[0_12px_28px_-8px_rgba(107,20,26,0.42)] flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-5 h-5 text-[#D4AF37] dark:text-[#1F080A]" />
                <span>{isSubmitting ? t.submittingOrderBtn : t.submitOrderBtn}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
