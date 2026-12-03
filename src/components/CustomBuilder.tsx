import React, { useMemo, useState } from 'react';
import {
  Check,
  ShoppingBag,
  Sparkles,
  Box,
  MessageSquareHeart,
  Gift,
  ArrowLeft,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PHOTO_ASSETS } from '../data/initialStoreData';
import { BuilderComponent } from '../types/store';
import { formatIsraeliPrice } from '../utils/formatters';
import { OPEN_BOX_LAYERS } from '../utils/visualAssets';

interface CustomBuilderProps {
  onAddedToCart: () => void;
}

/**
 * Coordinates inside the unified open-box staging container so items sit inside
 * the open box (z-20) and have their bottom edges naturally covered by the front wall (z-30).
 */
const INSIDE_BOX_SLOTS: Record<string, string> = {
  'top-inside-left': 'bottom-[38%] left-[7%] w-[44%] z-[18] -rotate-6',
  'top-inside-right': 'bottom-[38%] right-[7%] w-[44%] z-[19] rotate-6',
  'center-right': 'bottom-[36%] right-[17%] w-[34%] z-[21] rotate-3',
  'center-left': 'bottom-[34%] left-[14%] w-[38%] z-[22] -rotate-3',
  'front-right': 'bottom-[33%] right-[12%] w-[42%] z-[24] rotate-2',
  'front-left': 'bottom-[33%] left-[26%] w-[34%] z-[23] -rotate-2',
};

const FALLBACK_INSIDE_SLOTS = [
  'bottom-[38%] left-[10%] w-[40%] z-[19] -rotate-3',
  'bottom-[38%] right-[10%] w-[40%] z-[20] rotate-3',
  'bottom-[34%] left-[28%] w-[38%] z-[22]',
  'bottom-[34%] right-[24%] w-[38%] z-[23]',
];

const QUICK_INSCRIPTIONS = ['מזל טוב אהובה', 'אוהב אותך', 'יום הולדת שמח', 'ברוך הבא'];

export const CustomBuilder: React.FC<CustomBuilderProps> = ({ onAddedToCart }) => {
  const { store, cartCount, addToCart } = useStore();

  const availableBoxes = useMemo(
    () => store.builderComponents.filter((c) => c.type === 'box' && c.inStock),
    [store.builderComponents]
  );
  const availableBalloons = useMemo(
    () => store.builderComponents.filter((c) => c.type === 'balloon' && c.inStock),
    [store.builderComponents]
  );
  const availableAddons = useMemo(
    () => store.builderComponents.filter((c) => c.type === 'addon' && c.inStock),
    [store.builderComponents]
  );

  const [selectedBoxId, setSelectedBoxId] = useState<string>(
    () => availableBoxes[0]?.id ?? ''
  );
  const [selectedBalloonId, setSelectedBalloonId] = useState<string>(
    () => availableBalloons[0]?.id ?? ''
  );
  const [balloonText, setBalloonText] = useState<string>('מזל טוב אהובה');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>(() =>
    availableAddons.slice(0, 2).map((a) => a.id)
  );
  const [greetingCard, setGreetingCard] = useState<string>('');
  const [hasAddedCustom, setHasAddedCustom] = useState(false);

  const selectedBox = useMemo(
    () => availableBoxes.find((b) => b.id === selectedBoxId) || availableBoxes[0],
    [availableBoxes, selectedBoxId]
  );

  const selectedBalloon = useMemo(
    () => availableBalloons.find((b) => b.id === selectedBalloonId) || availableBalloons[0],
    [availableBalloons, selectedBalloonId]
  );

  const selectedAddons = useMemo(
    () => availableAddons.filter((a) => selectedAddonIds.includes(a.id)),
    [availableAddons, selectedAddonIds]
  );

  const totalPrice = useMemo(() => {
    const boxPrice = selectedBox?.price || 0;
    const balloonPrice = selectedBalloon?.price || 0;
    const addonsPrice = selectedAddons.reduce((sum, item) => sum + item.price, 0);
    return boxPrice + balloonPrice + addonsPrice;
  }, [selectedBox, selectedBalloon, selectedAddons]);

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getAddonSlotClass = (addon: BuilderComponent, index: number) => {
    if (addon.layerPosition && INSIDE_BOX_SLOTS[addon.layerPosition]) {
      return INSIDE_BOX_SLOTS[addon.layerPosition];
    }
    return FALLBACK_INSIDE_SLOTS[index % FALLBACK_INSIDE_SLOTS.length];
  };

  const boxLayers = selectedBox ? OPEN_BOX_LAYERS[selectedBox.id] : undefined;

  const handleAddCustomToCart = () => {
    if (!selectedBox) return;
    addToCart({
      kind: 'custom',
      title: `מארז אישי · ${selectedBox.name}`,
      unitPrice: totalPrice,
      quantity: 1,
      image: selectedBox.image,
      customDetails: {
        boxId: selectedBox.id,
        boxName: selectedBox.name,
        boxPrice: selectedBox.price,
        balloonId: selectedBalloon?.id || '',
        balloonName: selectedBalloon?.name || 'ללא בלון',
        balloonPrice: selectedBalloon?.price || 0,
        balloonText: balloonText.trim(),
        addons: selectedAddons.map((a) => ({ id: a.id, name: a.name, price: a.price })),
        greetingCard: greetingCard.trim(),
      },
    });
    setHasAddedCustom(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 sm:pt-6 pb-28 md:pb-16">
      {/* Page Title */}
      <div className="mb-4 sm:mb-6">
        <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A]">
          הרכבת מארז אישי בתצוגה חיה
        </h1>
        <p className="text-xs sm:text-sm text-[#8D3A40] mt-1">
          בחרו קופסה, בלון עם הקדשה חיה ותכולת יוקרה — כל הפריטים משתלבים בתוך המארז בזמן אמת
        </p>
      </div>

      {/* Split Layout: Sticky Live Preview + Selection Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* TOP (Mobile Sticky) / SIDE (Desktop Sticky): Live Layered Preview Stage */}
        <div className="lg:col-span-5 sticky top-14 lg:top-20 z-20">
          <div className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/50 p-2.5 sm:p-3.5 shadow-[0_18px_40px_-14px_rgba(107,20,26,0.18)]">
            <div className="relative w-full h-[250px] sm:h-[330px] lg:h-[420px] rounded-2xl overflow-hidden bg-[#F8EFEA]">
              {/* Layer 0: Boutique Table Background */}
              <img
                src={PHOTO_ASSETS.tableBg}
                alt="שולחן תצוגה עטרה בוטיק"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#FDF8F5]/25 via-transparent to-[#FFFFFF]/20 pointer-events-none"
                aria-hidden="true"
              />

              {/* Unified Open-Box Layered Assembly Stage */}
              <div className="absolute bottom-[4%] left-1/2 -translate-x-1/2 w-[56%] sm:w-[54%] max-w-[245px] aspect-[320/260] pointer-events-none">
                {/* Z-10: Back Interior of Open Box + Tissue Paper */}
                {boxLayers ? (
                  <img
                    src={boxLayers.back}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-contain z-10"
                  />
                ) : (
                  <img
                    src={OPEN_BOX_LAYERS['box-cream'].back}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-contain z-10"
                  />
                )}

                {/* Z-15 to Z-25: Balloon Stick + Floating Balloon + Products Nested INSIDE Box */}
                {selectedBalloon && (
                  <div className="absolute bottom-[42%] left-1/2 -translate-x-1/2 w-[66%] z-[16] flex flex-col items-center">
                    {/* Floating Balloon with Real-Time Calligraphic Text */}
                    <div className="relative w-full animate-balloon-sway">
                      <img
                        src={selectedBalloon.image}
                        alt={selectedBalloon.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto object-contain drop-shadow-[0_8px_14px_rgba(107,20,26,0.16)]"
                      />
                      {balloonText.trim() && (
                        <div
                          className="absolute inset-x-3 top-[42%] -translate-y-1/2 flex items-center justify-center text-center px-1"
                          style={{
                            color: selectedBalloon.balloonTextColor || '#6B141A',
                          }}
                        >
                          <span
                            className="font-calligraphy font-bold leading-tight break-words drop-shadow-[0_1px_2px_rgba(255,255,255,0.88)]"
                            style={{
                              fontSize:
                                balloonText.length > 16
                                  ? 'clamp(8px, 1.7vw, 12px)'
                                  : balloonText.length > 10
                                    ? 'clamp(10px, 2.1vw, 14px)'
                                    : 'clamp(12px, 2.4vw, 17px)',
                            }}
                          >
                            {balloonText}
                          </span>
                        </div>
                      )}
                    </div>
                    {/* Balloon Stick descending inside the open box behind the front wall */}
                    <div
                      className="w-[3px] h-14 sm:h-20 -mt-2 rounded-full bg-gradient-to-b from-[#F5DE93] via-[#D4AF37] to-[#B68F20] shadow-xs"
                      aria-hidden="true"
                    />
                  </div>
                )}

                {/* Selected Products peeking out from inside the open box */}
                {selectedAddons.map((addon, idx) => (
                  <div
                    key={addon.id}
                    className={`absolute transition-all duration-300 ${getAddonSlotClass(
                      addon,
                      idx
                    )}`}
                  >
                    <img
                      src={addon.image}
                      alt={addon.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto object-contain drop-shadow-[0_6px_10px_rgba(107,20,26,0.16)]"
                    />
                  </div>
                ))}

                {/* Z-30: Front Box Wall + Satin Bow (Masks the bottom of products & balloon stick) */}
                {selectedBox && (
                  <img
                    src={boxLayers ? boxLayers.front : selectedBox.image}
                    alt={selectedBox.name}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain z-30 drop-shadow-[0_12px_18px_rgba(107,20,26,0.2)]"
                  />
                )}
              </div>

              {/* Subtle Miniature Greeting Card indicator when filled */}
              {greetingCard.trim().length > 0 && (
                <div className="absolute bottom-[6%] left-[5%] z-30 bg-[#FFFFFF]/95 border border-[#D4AF37] rounded-lg px-2 py-1 shadow-sm pointer-events-none">
                  <span className="text-[10px] font-serif-luxury text-[#6B141A] whitespace-nowrap">
                    ✉ כרטיס ברכה מצורף
                  </span>
                </div>
              )}

              {/* Live Price Badge inside top-right corner */}
              <div className="absolute top-2.5 right-2.5 z-30 bg-[#FFFFFF]/92 backdrop-blur-sm border border-[#D4AF37]/60 rounded-xl px-3 py-1.5 shadow-sm">
                <div className="text-[10px] text-[#8D3A40]">מחיר המארז</div>
                <div className="text-sm sm:text-base font-bold text-[#6B141A] tabular-nums leading-tight">
                  {formatIsraeliPrice(totalPrice)}
                </div>
              </div>
            </div>

            {/* Compact Live Summary Strip below Preview (desktop) */}
            <div className="hidden lg:flex items-center justify-between gap-3 pt-3 px-1 text-xs text-[#8D3A40]">
              <span>
                {selectedBox?.name} · {selectedAddons.length} תוספות בתוך המארז
              </span>
              <span className="font-semibold text-[#6B141A] tabular-nums">
                סה״כ: {formatIsraeliPrice(totalPrice)}
              </span>
            </div>
          </div>
        </div>

        {/* BOTTOM / SIDE: 4-Step Interactive Selection */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Box Selection */}
          <section className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-full bg-[#F8EFEA] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A]">
                <Box className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#6B141A]">
                  שלב 1 · בחירת קופסת הבסיס
                </h2>
                <p className="text-xs text-[#8D3A40]">קופסאות קשיחות ויוקרתיות עם סרט סאטן</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {availableBoxes.map((box) => {
                const isSelected = selectedBox?.id === box.id;
                return (
                  <button
                    key={box.id}
                    type="button"
                    onClick={() => setSelectedBoxId(box.id)}
                    className={`relative rounded-2xl p-3 text-right border-2 transition-all flex sm:flex-col items-center gap-3 sm:gap-2 min-h-[68px] ${
                      isSelected
                        ? 'bg-[#FDF8F5] border-[#6B141A] shadow-[0_8px_20px_-8px_rgba(107,20,26,0.2)]'
                        : 'bg-[#FFFFFF] border-[#F8EFEA] hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <img
                      src={box.image}
                      alt={box.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-14 sm:w-24 sm:h-20 object-contain shrink-0"
                    />
                    <div className="flex-1 sm:text-center">
                      <div className="text-sm font-semibold text-[#6B141A] leading-snug">
                        {box.name}
                      </div>
                      <div className="text-xs font-bold text-[#B68F20] mt-1 tabular-nums">
                        {formatIsraeliPrice(box.price)}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-[#6B141A] text-[#FDF8F5] flex items-center justify-center shrink-0 sm:absolute sm:top-2.5 sm:left-2.5">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Balloon + Live Custom Inscription */}
          <section className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-full bg-[#F8EFEA] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A]">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#6B141A]">
                  שלב 2 · בחירת בלון וכיתוב אישי
                </h2>
                <p className="text-xs text-[#8D3A40]">
                  הקלידו שם או הקדשה והיא תופיע מיד על הבלון בתצוגה
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              {availableBalloons.map((balloon) => {
                const isSelected = selectedBalloon?.id === balloon.id;
                return (
                  <button
                    key={balloon.id}
                    type="button"
                    onClick={() => setSelectedBalloonId(balloon.id)}
                    className={`relative rounded-2xl p-3 text-right border-2 transition-all flex sm:flex-col items-center gap-3 sm:gap-2 ${
                      isSelected
                        ? 'bg-[#FDF8F5] border-[#6B141A] shadow-[0_8px_20px_-8px_rgba(107,20,26,0.2)]'
                        : 'bg-[#FFFFFF] border-[#F8EFEA] hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <img
                      src={balloon.image}
                      alt={balloon.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 sm:w-20 sm:h-20 object-contain shrink-0"
                    />
                    <div className="flex-1 sm:text-center">
                      <div className="text-sm font-semibold text-[#6B141A] leading-snug">
                        {balloon.name}
                      </div>
                      <div className="text-xs font-bold text-[#B68F20] mt-1 tabular-nums">
                        +{formatIsraeliPrice(balloon.price)}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-[#6B141A] text-[#FDF8F5] flex items-center justify-center shrink-0 sm:absolute sm:top-2.5 sm:left-2.5">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="balloon-inscription-input"
                className="block text-xs sm:text-sm font-semibold text-[#6B141A] mb-1.5"
              >
                כיתוב אישי על הבלון (מופיע בתצוגה בזמן אמת)
              </label>
              <input
                id="balloon-inscription-input"
                type="text"
                maxLength={28}
                value={balloonText}
                onChange={(e) => setBalloonText(e.target.value)}
                placeholder="לדוגמה: מזל טוב נועה! / אוהב אותך לנצח"
                className="w-full px-4 py-3 min-h-[46px] rounded-2xl bg-[#FDF8F5] border border-[#D4AF37]/60 text-base font-calligraphy text-[#6B141A] placeholder:font-sans placeholder:text-sm placeholder:text-[#A46469] focus:outline-none focus:border-[#6B141A]"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#8D3A40]">רעיונות מהירים:</span>
                {QUICK_INSCRIPTIONS.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => setBalloonText(phrase)}
                    className="px-3 py-1 rounded-xl bg-[#F8EFEA] hover:bg-[#F2E2DA] text-xs font-medium text-[#6B141A] transition-colors"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Step 3: Multi-select Addons */}
          <section className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-full bg-[#F8EFEA] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A]">
                <Gift className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#6B141A]">
                  שלב 3 · בחירת תכולת המארז
                </h2>
                <p className="text-xs text-[#8D3A40]">
                  ניתן לבחור כמה פריטים שתרצו — כל פריט משתלב בתוך הקופסה
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {availableAddons.map((addon) => {
                const isSelected = selectedAddonIds.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() => toggleAddon(addon.id)}
                    className={`relative rounded-2xl p-3 text-center border-2 transition-all flex flex-col items-center justify-between ${
                      isSelected
                        ? 'bg-[#FDF8F5] border-[#6B141A] shadow-[0_8px_20px_-8px_rgba(107,20,26,0.18)]'
                        : 'bg-[#FFFFFF] border-[#F8EFEA] hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <img
                      src={addon.image}
                      alt={addon.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 sm:w-20 sm:h-20 object-contain mb-2"
                    />
                    <div className="text-xs sm:text-sm font-semibold text-[#6B141A] leading-snug">
                      {addon.name}
                    </div>
                    <div className="text-xs font-bold text-[#B68F20] mt-1 tabular-nums">
                      +{formatIsraeliPrice(addon.price)}
                    </div>
                    <span
                      className={`absolute top-2.5 left-2.5 w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-[#6B141A] border-[#6B141A] text-[#FDF8F5]'
                          : 'bg-[#FDF8F5] border-[#D4AF37]/50 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 4: Personal Greeting Card */}
          <section className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-full bg-[#F8EFEA] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A]">
                <MessageSquareHeart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#6B141A]">
                  שלב 4 · כרטיס ברכה אישית
                </h2>
                <p className="text-xs text-[#8D3A40]">
                  הברכה תודפס על כרטיס פנינה יוקרתי עם חותמת זהב (ללא עלות נוספת)
                </p>
              </div>
            </div>

            <textarea
              rows={3}
              value={greetingCard}
              onChange={(e) => setGreetingCard(e.target.value)}
              placeholder="כתבו כאן את ההקדשה האישית שלכם למקבל/ת המתנה..."
              className="w-full px-4 py-3 rounded-2xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A] placeholder:text-[#A46469] focus:outline-none focus:border-[#6B141A]"
            />
          </section>

          {/* Final Dynamic Action Bar with Persistent Go-To-Cart Button */}
          <div className="bg-[#FFFFFF] rounded-3xl border-2 border-[#D4AF37]/60 p-4 sm:p-5 shadow-[0_14px_34px_-12px_rgba(107,20,26,0.18)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#8D3A40]">סה״כ למארז האישי שלכם</div>
              <div className="text-2xl font-bold text-[#6B141A] tabular-nums">
                {formatIsraeliPrice(totalPrice)}
              </div>
              {hasAddedCustom && (
                <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#B68F20]">
                  <Check className="w-3.5 h-3.5" />
                  <span>המארז נוסף בהצלחה לסל הקניות</span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleAddCustomToCart}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm sm:text-base font-semibold hover:bg-[#821B22] active:scale-[0.98] transition-all shadow-[0_10px_24px_-8px_rgba(107,20,26,0.4)] whitespace-nowrap"
              >
                <ShoppingBag className="w-5 h-5 text-[#D4AF37]" />
                <span>{hasAddedCustom ? 'הוסף מארז נוסף לסל' : 'הוסף מארז אישי לסל'}</span>
              </button>

              {(hasAddedCustom || cartCount > 0) && (
                <button
                  type="button"
                  onClick={onAddedToCart}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-2xl bg-[#F8EFEA] border-2 border-[#D4AF37] text-[#6B141A] text-sm font-bold hover:bg-[#F2E2DA] transition-colors whitespace-nowrap"
                >
                  <span>מעבר לסל הקניות ({cartCount})</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
