import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  MessageCircle,
  Trash2,
  RefreshCw,
  MapPin,
  KeyRound,
  User,
  Gift,
  Sparkles,
  MessageSquareHeart,
  MessageSquare,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePreferences } from '../context/PreferencesContext';
import { OrderRecord, OrderStatus } from '../types/store';
import { buildDeliveryConfirmUrl, buildWhatsappUrl, formatIsraeliPrice } from '../utils/formatters';
import {
  getLocalizedCartItemDisplay,
  STATUS_LABELS_BI,
  translateShippingName,
} from '../i18n/translations';
import { DeliveryConfirmTarget } from './DeliveryConfirmModal';

const STATUS_KEYS: OrderStatus[] = ['new', 'preparing', 'ready_or_shipped', 'completed'];

const STATUS_STYLES: Record<OrderStatus, string> = {
  new: 'bg-[#6B141A] text-[#FDF8F5] border-[#D4AF37]',
  preparing: 'bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] border-[#D4AF37]',
  ready_or_shipped:
    'bg-[#FDF8F5] dark:bg-[#2D0C10] text-[#6B141A] dark:text-[#FDF8F5] border-[#E8A5B0]',
  completed:
    'bg-[#F8EFEA] dark:bg-[#1F080A] text-[#8D3A40] dark:text-[#E8D5D7] border-[#D4AF37]/40',
};

function formatOrderDateTime(iso: string, lang: 'he' | 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(lang === 'he' ? 'he-IL' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface AdminOrdersTabProps {
  onOpenSmsConfirm?: (target: DeliveryConfirmTarget) => void;
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({ onOpenSmsConfirm }) => {
  const { store, orders, updateOrderStatus, deleteOrder, refreshOrders } = useStore();
  const { lang } = usePreferences();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshOrders();
    setIsRefreshing(false);
  };

  const getStatusLabel = (status: OrderStatus) =>
    STATUS_LABELS_BI[status]?.[lang] || STATUS_LABELS_BI.new[lang];

  const formatDisplayOrderNumber = (order: OrderRecord) =>
    `#AT-${String(order.orderNumber || order.id).replace(/^#?AT-/i, '')}`;

  const getCustomerWhatsappUrl = (order: OrderRecord) =>
    buildWhatsappUrl(
      order.ordererPhone,
      lang === 'en'
        ? `Hi ${order.ordererName}, this is ${store.settings.businessName} regarding your order ${formatDisplayOrderNumber(
            order
          )}.`
        : `היי ${order.ordererName}, כאן ${store.settings.businessName} בנוגע להזמנה ${formatDisplayOrderNumber(
            order
          )} שלך.`
    );

  return (
    <div className="space-y-5">
      {/* Toolbar: Status Filters + Refresh */}
      <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-2xl border border-[#D4AF37]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              statusFilter === 'all'
                ? 'bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A]'
                : 'bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] hover:opacity-85'
            }`}
          >
            {lang === 'en' ? 'All Orders' : 'כל ההזמנות'} ({orders.length})
          </button>
          {STATUS_KEYS.map((statusKey) => {
            const count = orders.filter((o) => o.status === statusKey).length;
            return (
              <button
                key={statusKey}
                type="button"
                onClick={() => setStatusFilter(statusKey)}
                className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === statusKey
                    ? 'bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A]'
                    : 'bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] hover:opacity-85'
                }`}
              >
                {getStatusLabel(statusKey)} ({count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/50 text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] hover:opacity-90 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#D4AF37] ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{lang === 'en' ? 'Refresh Cloud' : 'רענן מהענן'}</span>
        </button>
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 ? (
        <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/30 p-10 text-center shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
          <div className="w-14 h-14 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/60 flex items-center justify-center mx-auto text-[#6B141A]">
            <ClipboardList className="w-6 h-6 text-[#D4AF37]" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
            {orders.length === 0
              ? lang === 'en'
                ? 'No orders received yet'
                : 'עדיין לא התקבלו הזמנות'
              : lang === 'en'
                ? 'No orders in this status'
                : 'אין הזמנות בסטטוס זה'}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
            {lang === 'en'
              ? 'Orders placed at checkout will appear here automatically in real time'
              : 'ברגע שלקוח ישלים הזמנה בקופה, היא תופיע כאן אוטומטית בזמן אמת'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <article
              key={order.id}
              className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/40 p-5 sm:p-6 shadow-[0_12px_30px_-14px_rgba(107,20,26,0.12)] space-y-5"
            >
              {/* Card Top Row: Order Number, Date/Time, Status Badge & Controls */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#F8EFEA] dark:border-[#D4AF37]/25">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-lg sm:text-xl font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                    {lang === 'en' ? 'Order' : 'הזמנה'} {formatDisplayOrderNumber(order)}
                  </span>
                  <span className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] tabular-nums">
                    {formatOrderDateTime(order.createdAt, lang)}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-xl border text-xs font-bold ${
                      STATUS_STYLES[order.status]
                    }`}
                  >
                    {getStatusLabel(order.status)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="sr-only" htmlFor={`status-${order.id}`}>
                    שינוי סטטוס הזמנה
                  </label>
                  <select
                    id={`status-${order.id}`}
                    value={order.status}
                    onChange={(e) =>
                      void updateOrderStatus(order.id, e.target.value as OrderStatus)
                    }
                    className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/60 text-xs sm:text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5] focus:outline-none focus:border-[#D4AF37]"
                  >
                    {STATUS_KEYS.map((statusKey) => (
                      <option key={statusKey} value={statusKey}>
                        {getStatusLabel(statusKey)}
                      </option>
                    ))}
                  </select>

                  {confirmDeleteId === order.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void deleteOrder(order.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-[#6B141A] text-[#FDF8F5] text-xs font-semibold hover:bg-[#821B22]"
                      >
                        {lang === 'en' ? 'Confirm Delete' : 'אישור מחיקה'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] text-xs font-medium"
                      >
                        {lang === 'en' ? 'Cancel' : 'ביטול'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(order.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0] dark:border-[#D4AF37]/40 text-xs font-medium text-[#8D3A40] dark:text-[#E8D5D7] hover:text-[#6B141A] dark:hover:text-[#FDF8F5]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Delete Test Order' : 'מחיקת הזמנת בדיקה'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* SMS Delivery Confirmation Status Box (when ready_or_shipped or completed via SMS) */}
              {order.status === 'ready_or_shipped' && (
                <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#3A1116] border-2 border-[#D4AF37]/75 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#6B141A] dark:text-[#D4AF37]">
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'en'
                          ? 'SMS delivery confirmation link sent to customer'
                          : 'נשלחה הודעת SMS ללקוח עם קישור לאישור מסירה (מעבר להושלם)'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]">
                    {lang === 'en'
                      ? 'Once the customer clicks the link and confirms receipt, this order automatically updates to Completed and moves to their archive.'
                      : 'ברגע שהלקוח לוחץ על הקישור ב-SMS ומאשר שקיבל את המשלוח, הסטטוס מתעדכן אוטומטית ל״הושלם״ וההזמנה עוברת לארכיון ההזמנות באזור האישי.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const url = buildDeliveryConfirmUrl(
                          order.orderNumber || order.id,
                          order.deliveryConfirmToken
                        );
                        void navigator.clipboard?.writeText(url);
                        setCopiedOrderId(order.id);
                        window.setTimeout(() => setCopiedOrderId(null), 2500);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[#FFFFFF] dark:bg-[#1F080A] border border-[#D4AF37]/60 text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] hover:opacity-90"
                    >
                      {copiedOrderId === order.id ? (
                        <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                      )}
                      <span>
                        {copiedOrderId === order.id
                          ? lang === 'en'
                            ? 'SMS Link Copied'
                            : 'קישור ה-SMS הועתק'
                          : lang === 'en'
                            ? 'Copy SMS Link'
                            : 'העתק קישור SMS'}
                      </span>
                    </button>

                    {order.ordererPhone && (
                      <a
                        href={buildWhatsappUrl(
                          order.ordererPhone,
                          `${store.settings.businessName}: הזמנה ${formatDisplayOrderNumber(
                            order
                          )} מוכנה לאיסוף / יצאה למשלוח! קיבלתם את המארז? לחצו כאן לאישור מסירה:\n${buildDeliveryConfirmUrl(
                            order.orderNumber || order.id,
                            order.deliveryConfirmToken
                          )}`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[#F8EFEA] dark:bg-[#2D0C10] border border-[#D4AF37]/50 text-xs font-semibold text-[#6B141A] dark:text-[#FDF8F5] hover:opacity-90"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>
                          {lang === 'en' ? 'Send Link on WhatsApp' : 'שלח קישור בוואטסאפ'}
                        </span>
                      </a>
                    )}

                    {onOpenSmsConfirm && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSmsConfirm({
                            orderIdOrNumber: order.id,
                            token: order.deliveryConfirmToken,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-xs font-bold hover:opacity-95"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'en' ? 'Open Customer SMS Screen' : 'תצוגת מסך אישור הלקוח'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {order.status === 'completed' && order.deliveryConfirmedAt && (
                <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/40 px-4 py-2.5 flex items-center gap-2 text-xs text-[#6B141A] dark:text-[#FDF8F5]">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>
                    {lang === 'en'
                      ? 'Customer confirmed delivery receipt on '
                      : 'הלקוח אישר קבלת משלוח בקישור בתאריך '}
                    <strong className="tabular-nums">
                      {formatOrderDateTime(order.deliveryConfirmedAt, lang)}
                    </strong>
                  </span>
                </div>
              )}

              {/* Middle Grid: Customer + Delivery Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/25 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B68F20] dark:text-[#D4AF37]">
                      <User className="w-4 h-4" />
                      <span>{lang === 'en' ? 'Customer & Recipient' : 'פרטי מזמין ומקבל'}</span>
                    </div>

                    {order.ordererPhone && (
                      <a
                        href={getCustomerWhatsappUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-xs font-semibold hover:opacity-95 transition-opacity"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37] dark:text-[#1F080A]" />
                        <span>{lang === 'en' ? 'WhatsApp Customer' : 'וואטסאפ ללקוח'}</span>
                      </a>
                    )}
                  </div>

                  <div className="text-sm text-[#6B141A] dark:text-[#FDF8F5] space-y-1">
                    <div>
                      <span className="text-[#8D3A40] dark:text-[#E8D5D7]">
                        {lang === 'en' ? 'Ordered by: ' : 'מזמין/ה: '}
                      </span>
                      <span className="font-bold">{order.ordererName}</span>
                      <span className="mx-1.5 text-[#D4AF37]">·</span>
                      <span dir="ltr" className="tabular-nums font-semibold">
                        {order.ordererPhone}
                      </span>
                    </div>

                    {order.customerEmail && (
                      <div className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]" dir="ltr">
                        {order.customerEmail}
                      </div>
                    )}

                    {(order.recipientName || order.recipientPhone) && (
                      <div>
                        <span className="text-[#8D3A40] dark:text-[#E8D5D7]">
                          {lang === 'en' ? 'Recipient: ' : 'מקבל/ת המתנה: '}
                        </span>
                        <span className="font-semibold">
                          {[order.recipientName, order.recipientPhone].filter(Boolean).join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/25 p-4 space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B68F20] dark:text-[#D4AF37]">
                    <MapPin className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Delivery & Address' : 'משלוח וכתובת'}</span>
                  </div>

                  <div className="text-sm text-[#6B141A] dark:text-[#FDF8F5] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{translateShippingName(order.shippingName, lang)}</span>
                      {typeof order.shippingPrice === 'number' && (
                        <span className="text-xs text-[#8D3A40] dark:text-[#E8D5D7] tabular-nums">
                          {order.shippingPrice === 0
                            ? lang === 'en'
                              ? 'Free'
                              : 'ללא עלות'
                            : formatIsraeliPrice(order.shippingPrice, lang)}
                        </span>
                      )}
                    </div>

                    {order.address && (
                      <div>
                        <span className="text-[#8D3A40] dark:text-[#E8D5D7]">
                          {lang === 'en' ? 'Address: ' : 'כתובת מלאה: '}
                        </span>
                        <span className="font-semibold">{order.address}</span>
                      </div>
                    )}

                    {order.buildingDetails && (
                      <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#6B141A] dark:text-[#FDF8F5]">
                        <KeyRound className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span>
                          <span className="text-[#8D3A40] dark:text-[#E8D5D7]">
                            {lang === 'en' ? 'Floor / Apt / Door Code: ' : 'קומה / דירה / קוד: '}
                          </span>
                          <strong>{order.buildingDetails}</strong>
                        </span>
                      </div>
                    )}

                    {order.notes && (
                      <div className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] pt-1">
                        <span className="font-semibold text-[#6B141A] dark:text-[#FDF8F5]">
                          {lang === 'en' ? 'Notes: ' : 'הערות: '}
                        </span>
                        {order.notes}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Full Itemized Order Contents */}
              <div className="rounded-2xl bg-[#F8EFEA]/65 dark:bg-[#3A1116]/65 border border-[#D4AF37]/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                    <Gift className="w-4 h-4 text-[#D4AF37]" />
                    <span>
                      {lang === 'en'
                        ? `Full Order Breakdown (${order.items.length})`
                        : `פירוט המארזים והמוצרים המלא (${order.items.length})`}
                    </span>
                  </div>
                  <div className="text-sm sm:text-base font-bold text-[#6B141A] dark:text-[#D4AF37] tabular-nums">
                    {lang === 'en' ? 'Total: ' : 'סה״כ הזמנה: '}
                    {formatIsraeliPrice(order.total, lang)}
                  </div>
                </div>

                {order.items.length === 0 ? (
                  <p className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]">
                    {lang === 'en'
                      ? 'No item details recorded for this order row'
                      : 'לא נשמר פירוט פריטים בשורה זו'}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {order.items.map((item, idx) => {
                      const isCustom = item.kind === 'custom' || Boolean(item.customDetails);
                      const details = item.customDetails;
                      const locItem = getLocalizedCartItemDisplay(item, store, lang);

                      return (
                        <div
                          key={item.cartItemId || idx}
                          className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-2xl border border-[#D4AF37]/25 p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                              <span>
                                {idx + 1}. {locItem.title}
                              </span>
                              <span className="text-xs font-semibold text-[#8D3A40] dark:text-[#D4AF37] tabular-nums">
                                ({lang === 'en' ? `Qty ${item.quantity}` : `כמות: ${item.quantity}`})
                              </span>
                              <span className="text-[11px] font-medium text-[#B68F20] dark:text-[#E8D5D7]">
                                ·{' '}
                                {isCustom
                                  ? lang === 'en'
                                    ? 'Custom Designed Box'
                                    : 'בהרכבה אישית'
                                  : lang === 'en'
                                    ? 'Ready Gift Box'
                                    : 'מארז מוכן'}
                              </span>
                            </div>
                            <div className="text-sm font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                              {formatIsraeliPrice(item.unitPrice * item.quantity, lang)}
                            </div>
                          </div>

                          {isCustom && details && (
                            <div className="space-y-2 text-xs text-[#6B141A] dark:text-[#FDF8F5]">
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#8D3A40] dark:text-[#E8D5D7]">
                                {locItem.boxName && (
                                  <span>
                                    {lang === 'en' ? 'Box: ' : 'סוג קופסה: '}
                                    <strong className="text-[#6B141A] dark:text-[#FDF8F5]">
                                      {locItem.boxName}
                                    </strong>
                                  </span>
                                )}
                                {locItem.balloonName && (
                                  <span>
                                    {lang === 'en' ? 'Balloon: ' : 'בלון: '}
                                    <strong className="text-[#6B141A] dark:text-[#FDF8F5]">
                                      {locItem.balloonName}
                                    </strong>
                                  </span>
                                )}
                              </div>

                              {/* Highlighted Exact Balloon Inscription */}
                              {details.balloonText && (
                                <div className="rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border-2 border-[#D4AF37]/80 px-3.5 py-2.5 flex items-center gap-2.5">
                                  <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                                  <div>
                                    <span className="text-[11px] font-bold text-[#B68F20] dark:text-[#D4AF37] me-1.5">
                                      {lang === 'en'
                                        ? 'Exact Balloon Inscription: '
                                        : 'כיתוב מדויק על הבלון: '}
                                    </span>
                                    <span className="font-calligraphy text-base sm:text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                                      &ldquo;{details.balloonText}&rdquo;
                                    </span>
                                  </div>
                                </div>
                              )}

                              {locItem.addons.length > 0 && (
                                <div className="rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/30 px-3 py-2">
                                  <span className="font-bold text-[#8D3A40] dark:text-[#D4AF37]">
                                    {lang === 'en'
                                      ? 'Included Add-ons: '
                                      : 'תוספות ורכיבים שנבחרו: '}
                                  </span>
                                  <span className="text-[#6B141A] dark:text-[#FDF8F5] font-medium">
                                    {locItem.addons.map((a) => a.name).join(' · ')}
                                  </span>
                                </div>
                              )}

                              {details.greetingCard && (
                                <div className="rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/60 dark:border-[#D4AF37]/35 px-3 py-2 flex items-start gap-2 text-[#6B141A] dark:text-[#FDF8F5]">
                                  <MessageSquareHeart className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-bold text-[#8D3A40] dark:text-[#E8D5D7]">
                                      {lang === 'en' ? 'Greeting Card: ' : 'כרטיס ברכה אישי: '}
                                    </span>
                                    &ldquo;{details.greetingCard}&rdquo;
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
