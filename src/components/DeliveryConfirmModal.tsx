import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Gift,
  PackageCheck,
  Sparkles,
  Truck,
  X,
  RefreshCw,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePreferences } from '../context/PreferencesContext';
import { OrderRecord } from '../types/store';
import { formatIsraeliPrice } from '../utils/formatters';
import { getLocalizedCartItemDisplay, translateShippingName } from '../i18n/translations';

export interface DeliveryConfirmTarget {
  orderIdOrNumber: string;
  token?: string;
}

interface DeliveryConfirmModalProps {
  target: DeliveryConfirmTarget | null;
  onClose: () => void;
  onConfirmedGoToCompletedArchive: (order: OrderRecord) => void;
}

function cleanNum(val: string | undefined): string {
  return String(val || '')
    .replace(/^#?AT-/i, '')
    .replace(/^#/, '')
    .trim();
}

export const DeliveryConfirmModal: React.FC<DeliveryConfirmModalProps> = ({
  target,
  onClose,
  onConfirmedGoToCompletedArchive,
}) => {
  const { store, orders, confirmOrderDelivery, refreshOrders } = useStore();
  const { lang, isRtl, t, isLoggedIn, completeCustomerLogin } = usePreferences();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorText, setErrorText] = useState('');

  const matchedOrder = useMemo(() => {
    if (!target) return null;
    const cleaned = cleanNum(target.orderIdOrNumber);
    return (
      orders.find(
        (o) => o.id === target.orderIdOrNumber || cleanNum(o.orderNumber) === cleaned
      ) || null
    );
  }, [orders, target]);

  if (!target) return null;

  const ensureSessionAndNavigate = (order: OrderRecord) => {
    if (!isLoggedIn && order.ordererPhone) {
      completeCustomerLogin({
        email: order.customerEmail || `${order.ordererPhone}@atara-client.co.il`,
        phone: order.ordererPhone,
        name: order.ordererName,
      });
    }
    onConfirmedGoToCompletedArchive(order);
  };

  const handleConfirmDelivery = async () => {
    if (!matchedOrder || isConfirming) return;
    setErrorText('');
    setIsConfirming(true);
    try {
      const updated = await confirmOrderDelivery(matchedOrder.id, target.token);
      if (!updated) {
        setErrorText(
          lang === 'en'
            ? 'Could not validate this delivery confirmation token.'
            : 'לא ניתן היה לאמת את קישור האישור עבור הזמנה זו.'
        );
        return;
      }
      ensureSessionAndNavigate(updated);
    } finally {
      setIsConfirming(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshOrders();
    setIsRefreshing(false);
  };

  const displayOrderNumber = matchedOrder
    ? `#AT-${cleanNum(matchedOrder.orderNumber || matchedOrder.id)}`
    : `#AT-${cleanNum(target.orderIdOrNumber)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#6B141A]/45 dark:bg-[#1F080A]/80 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFFFF] dark:bg-[#2D0C10] w-full max-w-lg rounded-3xl border-2 border-[#D4AF37] p-6 sm:p-8 space-y-5 shadow-[0_28px_70px_-14px_rgba(107,20,26,0.35)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] flex items-center justify-center text-[#6B141A] dark:text-[#D4AF37] shrink-0">
              <PackageCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                {t.smsModalTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] mt-0.5">
                {t.smsModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.smsModalCloseBtn}
            className="p-2 rounded-full hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!matchedOrder ? (
          <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/40 p-5 text-center space-y-3">
            <h3 className="text-base font-bold text-[#6B141A] dark:text-[#FDF8F5]">
              {t.smsModalNotFoundTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
              {t.smsModalNotFoundDesc}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/50 text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5]"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#D4AF37] ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{t.personalRefreshBtn}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-xs font-semibold"
              >
                {t.smsModalCloseBtn}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Order Summary Card */}
            <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/40 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E8A5B0]/40 dark:border-[#D4AF37]/25">
                <div className="text-sm font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                  {t.smsModalOrderLabel}{' '}
                  <span className="text-base text-[#B68F20] dark:text-[#D4AF37]">
                    {displayOrderNumber}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                  {formatIsraeliPrice(matchedOrder.total, lang)}
                </div>
              </div>

              <div className="text-xs sm:text-sm text-[#6B141A] dark:text-[#FDF8F5] space-y-1">
                <div>
                  <span className="text-[#8D3A40] dark:text-[#E8D5D7]">
                    {t.smsModalRecipientLabel}{' '}
                  </span>
                  <span className="font-bold">
                    {matchedOrder.recipientName || matchedOrder.ordererName}
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs text-[#8D3A40] dark:text-[#E8D5D7]">
                  <Truck className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{translateShippingName(matchedOrder.shippingName, lang)}</span>
                </div>
              </div>

              {matchedOrder.items.length > 0 && (
                <div className="pt-1.5 space-y-1">
                  {matchedOrder.items.map((item, idx) => {
                    const locItem = getLocalizedCartItemDisplay(item, store, lang);
                    return (
                      <div
                        key={item.cartItemId || idx}
                        className="flex items-center justify-between gap-2 text-xs text-[#6B141A] dark:text-[#FDF8F5]"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Gift className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                          <span className="truncate font-medium">
                            {locItem.title} (×{item.quantity})
                          </span>
                        </span>
                        {item.customDetails?.balloonText && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#B68F20] dark:text-[#D4AF37] shrink-0">
                            <Sparkles className="w-3 h-3" />
                            <span>&ldquo;{item.customDetails.balloonText}&rdquo;</span>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {errorText && (
              <p className="text-xs font-semibold text-[#A11D2B] dark:text-[#F4A8B2]">
                {errorText}
              </p>
            )}

            {matchedOrder.status === 'completed' ? (
              <div className="rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] p-4 space-y-3 text-center">
                <CheckCircle2 className="w-8 h-8 text-[#D4AF37] mx-auto" />
                <div>
                  <h3 className="text-base font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                    {t.smsModalAlreadyDoneTitle}
                  </h3>
                  <p className="text-xs text-[#8D3A40] dark:text-[#E8D5D7] mt-1">
                    {t.smsModalAlreadyDoneDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => ensureSessionAndNavigate(matchedOrder)}
                  className="w-full py-3 min-h-[46px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold hover:opacity-95 transition-opacity"
                >
                  {t.smsModalGoAccountBtn}
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isConfirming}
                  onClick={handleConfirmDelivery}
                  className="flex-1 py-3.5 min-h-[50px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold hover:opacity-95 transition-opacity flex items-center justify-center gap-2 disabled:opacity-65"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#D4AF37] dark:text-[#1F080A]" />
                  <span>
                    {isConfirming ? t.smsModalConfirmingBtn : t.smsModalConfirmBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3.5 min-h-[50px] rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] text-sm font-semibold"
                >
                  {t.smsModalCloseBtn}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
