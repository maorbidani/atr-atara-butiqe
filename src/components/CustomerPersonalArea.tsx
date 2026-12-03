import React, { useMemo, useState } from 'react';
import {
  User,
  LogOut,
  RefreshCw,
  ClipboardCheck,
  Package,
  Truck,
  CheckCircle2,
  Sparkles,
  Mail,
  Smartphone,
  ShieldCheck,
  Gift,
  Archive,
  MessageSquare,
  ExternalLink,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePreferences } from '../context/PreferencesContext';
import { OrderRecord, OrderStatus } from '../types/store';
import { buildDeliveryConfirmUrl, formatIsraeliPrice } from '../utils/formatters';
import { normalizePhoneDigits } from '../utils/validators';
import {
  getLocalizedCartItemDisplay,
  STATUS_LABELS_BI,
  translateShippingName,
} from '../i18n/translations';
import { DeliveryConfirmTarget } from './DeliveryConfirmModal';

export type PersonalOrdersSection = 'active' | 'completed';

interface CustomerPersonalAreaProps {
  onGoToCatalog: () => void;
  ordersSection?: PersonalOrdersSection;
  onChangeOrdersSection?: (section: PersonalOrdersSection) => void;
  recentlyCompletedOrderId?: string | null;
  onOpenSmsConfirm: (target: DeliveryConfirmTarget) => void;
}

const ORDER_STAGES: { status: OrderStatus; icon: React.FC<{ className?: string }> }[] = [
  { status: 'new', icon: ClipboardCheck },
  { status: 'preparing', icon: Package },
  { status: 'ready_or_shipped', icon: Truck },
  { status: 'completed', icon: CheckCircle2 },
];

export const CustomerPersonalArea: React.FC<CustomerPersonalAreaProps> = ({
  onGoToCatalog,
  ordersSection,
  onChangeOrdersSection,
  recentlyCompletedOrderId,
  onOpenSmsConfirm,
}) => {
  const { store, orders, refreshOrders } = useStore();
  const { customer, isLoggedIn, openAuthModal, logoutCustomer, lang, t } =
    usePreferences();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [internalSection, setInternalSection] = useState<PersonalOrdersSection>('active');

  const currentSection = ordersSection ?? internalSection;
  const setSection = (sec: PersonalOrdersSection) => {
    setInternalSection(sec);
    onChangeOrdersSection?.(sec);
  };

  const myOrders = useMemo(() => {
    if (!customer) return [];
    const targetPhone = normalizePhoneDigits(customer.phone);
    const targetEmail = customer.email.trim().toLowerCase();

    return orders.filter((order) => {
      const orderPhone = normalizePhoneDigits(order.ordererPhone || '');
      const orderEmail = (order.customerEmail || '').trim().toLowerCase();
      return (
        (targetPhone && orderPhone === targetPhone) ||
        (targetEmail && orderEmail === targetEmail)
      );
    });
  }, [orders, customer]);

  const activeOrders = useMemo(
    () => myOrders.filter((o) => o.status !== 'completed'),
    [myOrders]
  );

  const completedOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'completed'),
    [myOrders]
  );

  const displayedOrders = currentSection === 'active' ? activeOrders : completedOrders;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshOrders();
    setIsRefreshing(false);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(lang === 'he' ? 'he-IL' : 'en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStageIndex = (status: OrderStatus) => {
    const idx = ORDER_STAGES.findIndex((s) => s.status === status);
    return idx >= 0 ? idx : 0;
  };

  const formatOrderNumber = (order: OrderRecord) =>
    `#AT-${String(order.orderNumber || order.id).replace(/^#?AT-/i, '')}`;

  if (!isLoggedIn || !customer) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-10 pb-24">
        <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/45 p-8 sm:p-10 text-center shadow-[0_14px_34px_-12px_rgba(107,20,26,0.14)]">
          <div className="w-16 h-16 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] flex items-center justify-center mx-auto text-[#6B141A] dark:text-[#D4AF37]">
            <User className="w-7 h-7" />
          </div>
          <h1 className="mt-4 font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
            {t.personalNotLoggedTitle}
          </h1>
          <p className="mt-2 text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
            {t.personalNotLoggedDesc}
          </p>
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="mt-6 inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold hover:opacity-95 transition-opacity"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t.personalLoginCta}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-16 space-y-6">
      {/* Header & Account Profile Card */}
      <section className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/45 p-5 sm:p-7 shadow-[0_12px_30px_-14px_rgba(107,20,26,0.12)] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border-2 border-[#D4AF37] flex items-center justify-center text-[#6B141A] dark:text-[#D4AF37] shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
              {t.personalTitle}
              {customer.username
                ? ` · @${customer.username}`
                : customer.name
                ? ` · ${customer.name}`
                : ''}
            </h1>
            <p className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] mt-0.5">
              {t.personalSubtitle}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#6B141A] dark:text-[#FDF8F5]">
              {customer.username && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#6B141A] dark:text-[#D4AF37]">
                    <User className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span dir="ltr">@{customer.username}</span>
                  </span>
                  <span className="text-[#D4AF37]">·</span>
                </>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span dir="ltr">{customer.email}</span>
              </span>
              {customer.phone && (
                <>
                  <span className="text-[#D4AF37]">·</span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Smartphone className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span dir="ltr">{customer.phone}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/50 text-xs sm:text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5] hover:opacity-90"
          >
            <RefreshCw className={`w-4 h-4 text-[#D4AF37] ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{t.personalRefreshBtn}</span>
          </button>

          <button
            type="button"
            onClick={logoutCustomer}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0] dark:border-[#D4AF37]/40 text-xs sm:text-sm font-semibold text-[#8D3A40] dark:text-[#E8D5D7] hover:text-[#6B141A] dark:hover:text-[#FDF8F5]"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.personalLogoutBtn}</span>
          </button>
        </div>
      </section>

      {/* Moved-to-Completed Confirmation Banner */}
      {recentlyCompletedOrderId && currentSection === 'completed' && (
        <div className="rounded-2xl bg-[#6B141A] dark:bg-[#3A1116] border-2 border-[#D4AF37] px-5 py-4 text-[#FDF8F5] flex items-center gap-3 shadow-sm">
          <CheckCircle2 className="w-6 h-6 text-[#D4AF37] shrink-0" />
          <p className="text-xs sm:text-sm font-semibold leading-relaxed">
            {t.personalMovedToCompletedBanner}
          </p>
        </div>
      )}

      {/* Split Navigation Tabs: Active Orders vs Completed Orders Archive */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={() => setSection('active')}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-2xl border-2 text-xs sm:text-sm font-bold transition-all ${
                currentSection === 'active'
                  ? 'bg-[#6B141A] dark:bg-[#3A1116] text-[#FDF8F5] border-[#D4AF37] shadow-sm'
                  : 'bg-[#FFFFFF] dark:bg-[#2D0C10] text-[#6B141A] dark:text-[#FDF8F5] border-[#D4AF37]/40 hover:opacity-90'
              }`}
            >
              <Truck className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>{t.personalTabActive}</span>
              <span
                className={`px-2 py-0.5 rounded-lg text-xs tabular-nums ${
                  currentSection === 'active'
                    ? 'bg-[#D4AF37] text-[#1F080A]'
                    : 'bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#D4AF37]'
                }`}
              >
                {activeOrders.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSection('completed')}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-2xl border-2 text-xs sm:text-sm font-bold transition-all ${
                currentSection === 'completed'
                  ? 'bg-[#6B141A] dark:bg-[#3A1116] text-[#FDF8F5] border-[#D4AF37] shadow-sm'
                  : 'bg-[#FFFFFF] dark:bg-[#2D0C10] text-[#6B141A] dark:text-[#FDF8F5] border-[#D4AF37]/40 hover:opacity-90'
              }`}
            >
              <Archive className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>{t.personalTabCompleted}</span>
              <span
                className={`px-2 py-0.5 rounded-lg text-xs tabular-nums ${
                  currentSection === 'completed'
                    ? 'bg-[#D4AF37] text-[#1F080A]'
                    : 'bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#D4AF37]'
                }`}
              >
                {completedOrders.length}
              </span>
            </button>
          </div>

          <span className="text-xs text-[#8D3A40] dark:text-[#CFA8AC]">
            {t.authSecurityNote}
          </span>
        </div>

        {/* Orders List / Empty States */}
        {myOrders.length === 0 ? (
          <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/35 p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/60 flex items-center justify-center mx-auto text-[#6B141A] dark:text-[#D4AF37]">
              <Gift className="w-6 h-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
              {t.personalNoOrdersTitle}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
              {t.personalNoOrdersDesc}
            </p>
            <button
              type="button"
              onClick={onGoToCatalog}
              className="mt-5 px-6 py-3 min-h-[44px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold"
            >
              {t.personalShopNow}
            </button>
          </div>
        ) : displayedOrders.length === 0 ? (
          <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/35 p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/60 flex items-center justify-center mx-auto text-[#6B141A] dark:text-[#D4AF37]">
              {currentSection === 'active' ? (
                <CheckCircle2 className="w-6 h-6 text-[#D4AF37]" />
              ) : (
                <Archive className="w-6 h-6 text-[#D4AF37]" />
              )}
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
              {currentSection === 'active'
                ? t.personalActiveEmptyTitle
                : t.personalCompletedEmptyTitle}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
              {currentSection === 'active'
                ? t.personalActiveEmptyDesc
                : t.personalCompletedEmptyDesc}
            </p>
            {currentSection === 'active' && completedOrders.length > 0 && (
              <button
                type="button"
                onClick={() => setSection('completed')}
                className="mt-5 px-6 py-3 min-h-[44px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-bold"
              >
                {t.personalViewCompletedBtn} ({completedOrders.length})
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {displayedOrders.map((order) => {
              const currentIdx = getStageIndex(order.status);
              const statusText =
                STATUS_LABELS_BI[order.status]?.[lang] || STATUS_LABELS_BI.new[lang];
              const isRecentlyMoved = recentlyCompletedOrderId === order.id;
              const smsLinkUrl = buildDeliveryConfirmUrl(
                order.orderNumber || order.id,
                order.deliveryConfirmToken
              );

              return (
                <article
                  key={order.id}
                  className={`bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl p-5 sm:p-6 shadow-[0_12px_30px_-14px_rgba(107,20,26,0.12)] space-y-5 border-2 ${
                    isRecentlyMoved
                      ? 'border-[#D4AF37]'
                      : 'border-[#D4AF37]/45'
                  }`}
                >
                  {/* Order Top Summary */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F8EFEA] dark:border-[#D4AF37]/25">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-lg sm:text-xl font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                        {formatOrderNumber(order)}
                      </span>
                      <span className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] tabular-nums">
                        {formatDate(order.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {order.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] text-xs font-bold text-[#6B141A] dark:text-[#D4AF37]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{t.personalCompletedBadge}</span>
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[#8D3A40] dark:text-[#E8D5D7]">
                          {t.trackerCurrentStage}{' '}
                          <strong className="text-[#6B141A] dark:text-[#D4AF37]">
                            {statusText}
                          </strong>
                        </span>
                      )}

                      <span className="text-base font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                        {formatIsraeliPrice(order.total, lang)}
                      </span>
                    </div>
                  </div>

                  {/* Simulated SMS Delivery Confirmation Card (shown on Active Ready/Shipped Orders) */}
                  {order.status === 'ready_or_shipped' && (
                    <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#3A1116] border-2 border-[#D4AF37] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#6B141A] dark:text-[#D4AF37]">
                          <MessageSquare className="w-4 h-4 shrink-0" />
                          <span>{t.personalSmsTitle}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#8D3A40] dark:text-[#E8D5D7]" dir="ltr">
                          {customer.phone}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[#6B141A] dark:text-[#FDF8F5] leading-relaxed">
                        {t.personalSmsBodyPrefix}{' '}
                        <strong className="tabular-nums">{formatOrderNumber(order)}</strong>{' '}
                        {t.personalSmsBodySuffix}
                      </p>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenSmsConfirm({
                              orderIdOrNumber: order.id,
                              token: order.deliveryConfirmToken,
                            })
                          }
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-xs sm:text-sm font-bold hover:opacity-95 transition-opacity"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#D4AF37] dark:text-[#1F080A]" />
                          <span>{t.personalSmsClickHint}</span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                        </button>

                        <button
                          type="button"
                          dir="ltr"
                          onClick={() =>
                            onOpenSmsConfirm({
                              orderIdOrNumber: order.id,
                              token: order.deliveryConfirmToken,
                            })
                          }
                          className="text-[11px] text-[#8D3A40] dark:text-[#E8D5D7] underline truncate max-w-full text-left hover:text-[#6B141A] dark:hover:text-[#FDF8F5]"
                        >
                          {smsLinkUrl}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Active Orders: Live 4-Step Progress Tracker */}
                  {order.status !== 'completed' ? (
                    <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/35 p-4 space-y-2.5">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {ORDER_STAGES.map((stage, idx) => {
                          const Icon = stage.icon;
                          const isDone = idx <= currentIdx;
                          const isCurrent = idx === currentIdx;
                          const label = STATUS_LABELS_BI[stage.status][lang];

                          return (
                            <div
                              key={stage.status}
                              className={`relative rounded-xl p-3 border transition-all flex flex-col items-center text-center ${
                                isCurrent
                                  ? 'bg-[#6B141A] dark:bg-[#3A1116] border-[#D4AF37] text-[#FDF8F5] shadow-sm'
                                  : isDone
                                    ? 'bg-[#F8EFEA] dark:bg-[#2D0C10] border-[#D4AF37]/70 text-[#6B141A] dark:text-[#FDF8F5]'
                                    : 'bg-[#FFFFFF] dark:bg-[#1F080A] border-[#E8A5B0]/40 dark:border-[#D4AF37]/20 text-[#A46469] dark:text-[#CFA8AC] opacity-65'
                              }`}
                            >
                              <div
                                className={`w-9 h-9 rounded-full flex items-center justify-center mb-1.5 border ${
                                  isCurrent
                                    ? 'bg-[#D4AF37] text-[#1F080A] border-[#FDF8F5]/40'
                                    : isDone
                                      ? 'bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] border-[#D4AF37]'
                                      : 'bg-[#FDF8F5] dark:bg-[#2D0C10] border-[#E8A5B0]/50 dark:border-[#D4AF37]/25'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <span className="text-[11px] sm:text-xs font-bold leading-snug">
                                {label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <p className="text-[11px] text-center text-[#8D3A40] dark:text-[#E8D5D7]">
                        {t.personalSmsWaitStage4}
                      </p>
                    </div>
                  ) : (
                    order.deliveryConfirmedAt && (
                      <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/40 px-4 py-2.5 text-xs text-[#6B141A] dark:text-[#FDF8F5] flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                        <span>
                          {t.personalConfirmedAtLabel}{' '}
                          <strong className="tabular-nums">
                            {formatDate(order.deliveryConfirmedAt)}
                          </strong>
                        </span>
                      </div>
                    )
                  )}

                  {/* Items & Delivery Details */}
                  <div className="space-y-2.5">
                    {order.items.map((item, idx) => {
                      const locItem = getLocalizedCartItemDisplay(item, store, lang);
                      return (
                        <div
                          key={item.cartItemId || idx}
                          className="rounded-2xl bg-[#F8EFEA]/70 dark:bg-[#3A1116]/70 border border-[#D4AF37]/25 p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                            <span>
                              {locItem.title}{' '}
                              <span className="text-xs font-normal opacity-80 tabular-nums">
                                (×{item.quantity})
                              </span>
                            </span>
                            <span className="tabular-nums">
                              {formatIsraeliPrice(item.unitPrice * item.quantity, lang)}
                            </span>
                          </div>

                          {item.customDetails && (
                            <div className="text-xs text-[#8D3A40] dark:text-[#E8D5D7] space-y-1">
                              <div>
                                {locItem.boxName}
                                {locItem.balloonName ? ` · ${locItem.balloonName}` : ''}
                              </div>
                              {item.customDetails.balloonText && (
                                <div className="inline-flex items-center gap-1.5 text-[#6B141A] dark:text-[#D4AF37] font-semibold">
                                  <Sparkles className="w-3.5 h-3.5" />
                                  <span className="font-calligraphy text-sm">
                                    &ldquo;{item.customDetails.balloonText}&rdquo;
                                  </span>
                                </div>
                              )}
                              {locItem.addons.length > 0 && (
                                <div>{locItem.addons.map((a) => a.name).join(' · ')}</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-xs text-[#8D3A40] dark:text-[#E8D5D7] flex flex-wrap gap-x-4 gap-y-1 pt-1">
                    <span>{translateShippingName(order.shippingName, lang)}</span>
                    {order.address && (
                      <>
                        <span>·</span>
                        <span>{order.address}</span>
                      </>
                    )}
                    {order.buildingDetails && (
                      <>
                        <span>·</span>
                        <span>{order.buildingDetails}</span>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
