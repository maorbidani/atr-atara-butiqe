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
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderRecord, OrderStatus } from '../types/store';
import { buildWhatsappUrl, formatIsraeliPrice } from '../utils/formatters';

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'new', label: 'הזמנה חדשה' },
  { value: 'preparing', label: 'בהכנה' },
  { value: 'ready_or_shipped', label: 'מוכן לאיסוף / יצא למשלוח' },
  { value: 'completed', label: 'הושלם' },
];

const STATUS_STYLES: Record<OrderStatus, string> = {
  new: 'bg-[#6B141A] text-[#FDF8F5] border-[#D4AF37]',
  preparing: 'bg-[#F8EFEA] text-[#6B141A] border-[#D4AF37]',
  ready_or_shipped: 'bg-[#FDF8F5] text-[#6B141A] border-[#E8A5B0]',
  completed: 'bg-[#F8EFEA] text-[#8D3A40] border-[#D4AF37]/40',
};

function formatOrderDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AdminOrdersTab: React.FC = () => {
  const { store, orders, updateOrderStatus, deleteOrder, refreshOrders } = useStore();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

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
    STATUS_OPTIONS.find((s) => s.value === status)?.label || 'הזמנה חדשה';

  const formatDisplayOrderNumber = (order: OrderRecord) =>
    `#AT-${String(order.orderNumber || order.id).replace(/^#?AT-/i, '')}`;

  const getCustomerWhatsappUrl = (order: OrderRecord) =>
    buildWhatsappUrl(
      order.ordererPhone,
      `היי ${order.ordererName}, כאן ${store.settings.businessName} בנוגע להזמנה ${formatDisplayOrderNumber(
        order
      )} שלך.`
    );

  return (
    <div className="space-y-5">
      {/* Toolbar: Status Filters + Refresh */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              statusFilter === 'all'
                ? 'bg-[#6B141A] text-[#FDF8F5]'
                : 'bg-[#F8EFEA] text-[#6B141A] hover:bg-[#F2E2DA]'
            }`}
          >
            כל ההזמנות ({orders.length})
          </button>
          {STATUS_OPTIONS.map((opt) => {
            const count = orders.filter((o) => o.status === opt.value).length;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === opt.value
                    ? 'bg-[#6B141A] text-[#FDF8F5]'
                    : 'bg-[#F8EFEA] text-[#6B141A] hover:bg-[#F2E2DA]'
                }`}
              >
                {opt.label} ({count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-xs font-semibold text-[#6B141A] hover:bg-[#F8EFEA] whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#D4AF37] ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>רענן מהענן</span>
        </button>
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/30 p-10 text-center shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
          <div className="w-14 h-14 rounded-full bg-[#F8EFEA] border border-[#D4AF37]/60 flex items-center justify-center mx-auto text-[#6B141A]">
            <ClipboardList className="w-6 h-6 text-[#D4AF37]" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-[#6B141A]">
            {orders.length === 0 ? 'עדיין לא התקבלו הזמנות' : 'אין הזמנות בסטטוס זה'}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#8D3A40]">
            ברגע שלקוח ישלים הזמנה בקופה, היא תופיע כאן אוטומטית בזמן אמת
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <article
              key={order.id}
              className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/40 p-5 sm:p-6 shadow-[0_12px_30px_-14px_rgba(107,20,26,0.12)] space-y-5"
            >
              {/* Card Top Row: Order Number, Date/Time, Status Badge & Controls */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#F8EFEA]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-lg sm:text-xl font-bold text-[#6B141A] tabular-nums">
                    הזמנה {formatDisplayOrderNumber(order)}
                  </span>
                  <span className="text-xs sm:text-sm text-[#8D3A40] tabular-nums">
                    {formatOrderDateTime(order.createdAt)}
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
                    className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/60 text-xs sm:text-sm font-semibold text-[#6B141A] focus:outline-none focus:border-[#6B141A]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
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
                        אישור מחיקה
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-[#F8EFEA] text-[#6B141A] text-xs font-medium"
                      >
                        ביטול
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(order.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0] text-xs font-medium text-[#8D3A40] hover:text-[#6B141A] hover:bg-[#F8EFEA]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>מחיקת הזמנת בדיקה</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Middle Grid: Customer + Delivery Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Customer & Recipient Box */}
                <div className="rounded-2xl bg-[#FDF8F5] border border-[#D4AF37]/25 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B68F20]">
                      <User className="w-4 h-4" />
                      <span>פרטי מזמין ומקבל</span>
                    </div>

                    {order.ordererPhone && (
                      <a
                        href={getCustomerWhatsappUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#6B141A] text-[#FDF8F5] text-xs font-semibold hover:bg-[#821B22] transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>וואטסאפ ללקוח</span>
                      </a>
                    )}
                  </div>

                  <div className="text-sm text-[#6B141A] space-y-1">
                    <div>
                      <span className="text-[#8D3A40]">מזמין/ה: </span>
                      <span className="font-bold">{order.ordererName}</span>
                      <span className="mx-1.5 text-[#D4AF37]">·</span>
                      <span className="tabular-nums font-semibold">{order.ordererPhone}</span>
                    </div>

                    {(order.recipientName || order.recipientPhone) && (
                      <div>
                        <span className="text-[#8D3A40]">מקבל/ת המתנה: </span>
                        <span className="font-semibold">
                          {[order.recipientName, order.recipientPhone].filter(Boolean).join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Shipping, Address & Building Code Box */}
                <div className="rounded-2xl bg-[#FDF8F5] border border-[#D4AF37]/25 p-4 space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B68F20]">
                    <MapPin className="w-4 h-4" />
                    <span>משלוח וכתובת</span>
                  </div>

                  <div className="text-sm text-[#6B141A] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{order.shippingName}</span>
                      {typeof order.shippingPrice === 'number' && (
                        <span className="text-xs text-[#8D3A40] tabular-nums">
                          {order.shippingPrice === 0
                            ? 'ללא עלות'
                            : formatIsraeliPrice(order.shippingPrice)}
                        </span>
                      )}
                    </div>

                    {order.address && (
                      <div>
                        <span className="text-[#8D3A40]">כתובת מלאה: </span>
                        <span className="font-semibold">{order.address}</span>
                      </div>
                    )}

                    {order.buildingDetails && (
                      <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#6B141A]">
                        <KeyRound className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span>
                          <span className="text-[#8D3A40]">קומה / דירה / קוד: </span>
                          <strong>{order.buildingDetails}</strong>
                        </span>
                      </div>
                    )}

                    {order.notes && (
                      <div className="text-xs sm:text-sm text-[#8D3A40] pt-1">
                        <span className="font-semibold text-[#6B141A]">הערות: </span>
                        {order.notes}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Items Breakdown */}
              <div className="rounded-2xl bg-[#F8EFEA]/65 border border-[#D4AF37]/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B141A]">
                    <Gift className="w-4 h-4 text-[#D4AF37]" />
                    <span>פירוט המארזים והמוצרים ({order.items.length})</span>
                  </div>
                  <div className="text-sm sm:text-base font-bold text-[#6B141A] tabular-nums">
                    סה״כ הזמנה: {formatIsraeliPrice(order.total)}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={item.cartItemId || idx}
                      className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/25 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-bold text-[#6B141A]">
                          {item.title}{' '}
                          <span className="text-xs font-medium text-[#8D3A40] tabular-nums">
                            (×{item.quantity})
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#6B141A] tabular-nums">
                          {formatIsraeliPrice(item.unitPrice * item.quantity)}
                        </div>
                      </div>

                      {item.kind === 'custom' && item.customDetails && (
                        <div className="space-y-2 text-xs text-[#6B141A]">
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#8D3A40]">
                            <span>
                              קופסה: <strong className="text-[#6B141A]">{item.customDetails.boxName}</strong>
                            </span>
                            {item.customDetails.balloonName && (
                              <span>
                                בלון: <strong className="text-[#6B141A]">{item.customDetails.balloonName}</strong>
                              </span>
                            )}
                          </div>

                          {/* Highlighted Exact Balloon Inscription */}
                          {item.customDetails.balloonText && (
                            <div className="rounded-xl bg-[#FDF8F5] border-2 border-[#D4AF37]/70 px-3 py-2 flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                              <div>
                                <span className="text-[11px] font-bold text-[#B68F20] ml-1.5">
                                  כיתוב מדויק על הבלון:
                                </span>
                                <span className="font-calligraphy text-base font-bold text-[#6B141A]">
                                  &ldquo;{item.customDetails.balloonText}&rdquo;
                                </span>
                              </div>
                            </div>
                          )}

                          {item.customDetails.addons.length > 0 && (
                            <div>
                              <span className="font-semibold text-[#8D3A40]">תכולה ותוספות: </span>
                              <span className="text-[#6B141A] font-medium">
                                {item.customDetails.addons.map((a) => a.name).join(' · ')}
                              </span>
                            </div>
                          )}

                          {item.customDetails.greetingCard && (
                            <div className="rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 px-3 py-2 text-[#6B141A]">
                              <span className="font-bold text-[#8D3A40]">כרטיס ברכה: </span>
                              &ldquo;{item.customDetails.greetingCard}&rdquo;
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
