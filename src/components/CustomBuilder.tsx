import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ShoppingBag,
  Sparkles,
  Box,
  MessageSquareHeart,
  Gift,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePreferences } from '../context/PreferencesContext';
import { PHOTO_ASSETS } from '../data/initialStoreData';
import { BuilderComponent } from '../types/store';
import { formatIsraeliPrice } from '../utils/formatters';
import { OPEN_BOX_LAYERS } from '../utils/visualAssets';
import { getLocalizedComponentName } from '../i18n/translations';

interface CustomBuilderProps {
  onAddedToCart: () => void;
}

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

const QUICK_INSCRIPTIONS_HE = ['מזל טוב אהובה', 'אוהב אותך', 'יום הולדת שמח', 'ברוך הבא'];
const QUICK_INSCRIPTIONS_EN = ['Happy Birthday Love', 'Forever Yours', 'Congratulations', 'Best Wishes'];

export const CustomBuilder: React.FC<CustomBuilderProps> = ({ onAddedToCart }) => {
  const { store, cartCount, addToCart } = useStore();
  const { lang, isRtl, t } = usePreferences();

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
  const [balloonText, setBalloonText] = useState<string>(() =>
    lang === 'en' ? QUICK_INSCRIPTIONS_EN[0] : QUICK_INSCRIPTIONS_HE[0]
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>(() =>
    availableAddons.slice(0, 2).map((a) => a.id)
  );
  const [greetingCard, setGreetingCard] = useState<string>('');
  const [hasAddedCustom, setHasAddedCustom] = useState(false);

  // Sync default untouched phrase when switching Hebrew/English
  useEffect(() => {
    if (lang === 'en' && balloonText === QUICK_INSCRIPTIONS_HE[0]) {
      setBalloonText(QUICK_INSCRIPTIONS_EN[0]);
    } else if (lang === 'he' && balloonText === QUICK_INSCRIPTIONS_EN[0]) {
      setBalloonText(QUICK_INSCRIPTIONS_HE[0]);
    }
  }, [lang, balloonText]);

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
  const DirectionArrow = isRtl ? ArrowLeft : ArrowRight;
  const quickPhrases = lang === 'en' ? QUICK_INSCRIPTIONS_EN : QUICK_INSCRIPTIONS_HE;
  const selectedBoxName = selectedBox ? getLocalizedComponentName(selectedBox, lang) : '';

  const handleAddCustomToCart = () => {
    if (!selectedBox) return;
    const boxNameEn = getLocalizedComponentName(selectedBox, 'en');
    const balloonNameEn = selectedBalloon
      ? getLocalizedComponentName(selectedBalloon, 'en')
      : 'No Balloon';

    addToCart({
      kind: 'custom',
      title: `מארז אישי · ${selectedBox.name}`,
      title_en: `Custom Box · ${boxNameEn}`,
      unitPrice: totalPrice,
      quantity: 1,
      image: selectedBox.image,
      customDetails: {
        boxId: selectedBox.id,
        boxName: selectedBox.name,
        boxName_en: boxNameEn,
        boxPrice: selectedBox.price,
        balloonId: selectedBalloon?.id || '',
        balloonName: selectedBalloon?.name || 'ללא בלון',
        balloonName_en: balloonNameEn,
        balloonPrice: selectedBalloon?.price || 0,
        balloonText: balloonText.trim(),
        addons: selectedAddons.map((a) => ({
          id: a.id,
          name: a.name,
          name_en: getLocalizedComponentName(a, 'en'),
          price: a.price,
        })),
        greetingCard: greetingCard.trim(),
      },
    });
    setHasAddedCustom(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 sm:pt-6 pb-28 md:pb-16">
      <div className="mb-4 sm:mb-6">
        <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
          {t.builderTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] mt-1">
          {t.builderSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sticky Live Preview Stage */}
        <div className="lg:col-span-5 sticky top-14 lg:top-20 z-20">
          <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/50 p-2.5 sm:p-3.5 shadow-[0_18px_40px_-14px_rgba(107,20,26,0.18)]">
            <div className="relative w-full h-[250px] sm:h-[330px] lg:h-[420px] rounded-2xl overflow-hidden bg-[#F8EFEA] dark:bg-[#3A1116]">
              <img
                src={PHOTO_ASSETS.tableBg}
                alt="Atara Boutique Table"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#FDF8F5]/25 via-transparent to-[#FFFFFF]/20 dark:from-[#1F080A]/45 dark:to-[#1F080A]/15 pointer-events-none"
                aria-hidden="true"
              />

              {/* Unified Open-Box Layered Assembly Stage */}
              <div className="absolute bottom-[4%] left-1/2 -translate-x-1/2 w-[56%] sm:w-[54%] max-w-[245px] aspect-[320/260] pointer-events-none">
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

                {selectedBalloon && (
                  <div className="absolute bottom-[42%] left-1/2 -translate-x-1/2 w-[66%] z-[16] flex flex-col items-center">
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
                    <div
                      className="w-[3px] h-14 sm:h-20 -mt-2 rounded-full bg-gradient-to-b from-[#F5DE93] via-[#D4AF37] to-[#B68F20] shadow-xs"
                      aria-hidden="true"
                    />
                  </div>
                )}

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

                {selectedBox && (
                  <img
                    src={boxLayers ? boxLayers.front : selectedBox.image}
                    alt={selectedBox.name}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain z-30 drop-shadow-[0_12px_18px_rgba(107,20,26,0.2)]"
                  />
                )}
              </div>

              {greetingCard.trim().length > 0 && (
                <div className="absolute bottom-[6%] rtl:left-[5%] ltr:right-[5%] z-30 bg-[#FFFFFF]/95 dark:bg-[#2D0C10]/95 border border-[#D4AF37] rounded-lg px-2 py-1 shadow-sm pointer-events-none">
                  <span className="text-[10px] font-serif-luxury text-[#6B141A] dark:text-[#FDF8F5] whitespace-nowrap">
                    ✉ {t.builderGreetingAttached}
                  </span>
                </div>
              )}

              <div className="absolute top-2.5 rtl:right-2.5 ltr:left-2.5 z-30 bg-[#FFFFFF]/92 dark:bg-[#2D0C10]/92 backdrop-blur-sm border border-[#D4AF37]/60 rounded-xl px-3 py-1.5 shadow-sm text-start">
                <div className="text-[10px] text-[#8D3A40] dark:text-[#E8D5D7]">
                  {t.builderPriceBadge}
                </div>
                <div className="text-sm sm:text-base font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums leading-tight">
                  {formatIsraeliPrice(totalPrice, lang)}
                </div>
              </div>
            </div>

            <div
              dir={isRtl ? 'rtl' : 'ltr'}
              className="flex items-center justify-between gap-3 pt-2.5 sm:pt-3 px-1 text-xs text-[#8D3A40] dark:text-[#E8D5D7]"
            >
              <span className="truncate text-start">
                {selectedBoxName} · {selectedAddons.length} {t.builderAddonsSummary}
              </span>
              <span className="font-semibold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums shrink-0">
                {formatIsraeliPrice(totalPrice, lang)}
              </span>
            </div>
          </div>
        </div>

        {/* 4-Step Interactive Selection */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Box Selection */}
          <section className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A] dark:text-[#D4AF37]">
                <Box className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                  {t.builderStep1}
                </h2>
                <p className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]">{t.builderStep1Desc}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {availableBoxes.map((box) => {
                const isSelected = selectedBox?.id === box.id;
                const boxLabel = getLocalizedComponentName(box, lang);
                return (
                  <button
                    key={box.id}
                    type="button"
                    onClick={() => setSelectedBoxId(box.id)}
                    className={`relative rounded-2xl p-3 text-start border-2 transition-all flex sm:flex-col items-center gap-3 sm:gap-2 min-h-[68px] ${
                      isSelected
                        ? 'bg-[#FDF8F5] dark:bg-[#3A1116] border-[#6B141A] dark:border-[#D4AF37] shadow-[0_8px_20px_-8px_rgba(107,20,26,0.2)]'
                        : 'bg-[#FFFFFF] dark:bg-[#2D0C10] border-[#F8EFEA] dark:border-[#D4AF37]/25 hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <img
                      src={box.image}
                      alt={boxLabel}
                      referrerPolicy="no-referrer"
                      className="w-16 h-14 sm:w-24 sm:h-20 object-contain shrink-0"
                    />
                    <div className="flex-1 sm:text-center">
                      <div className="text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5] leading-snug">
                        {boxLabel}
                      </div>
                      <div className="text-xs font-bold text-[#B68F20] dark:text-[#D4AF37] mt-1 tabular-nums">
                        {formatIsraeliPrice(box.price, lang)}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] flex items-center justify-center shrink-0 sm:absolute sm:top-2.5 sm:end-2.5">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Balloon + Live Custom Inscription */}
          <section className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A] dark:text-[#D4AF37]">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                  {t.builderStep2}
                </h2>
                <p className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]">{t.builderStep2Desc}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              {availableBalloons.map((balloon) => {
                const isSelected = selectedBalloon?.id === balloon.id;
                const balloonLabel = getLocalizedComponentName(balloon, lang);
                return (
                  <button
                    key={balloon.id}
                    type="button"
                    onClick={() => setSelectedBalloonId(balloon.id)}
                    className={`relative rounded-2xl p-3 text-start border-2 transition-all flex sm:flex-col items-center gap-3 sm:gap-2 ${
                      isSelected
                        ? 'bg-[#FDF8F5] dark:bg-[#3A1116] border-[#6B141A] dark:border-[#D4AF37] shadow-[0_8px_20px_-8px_rgba(107,20,26,0.2)]'
                        : 'bg-[#FFFFFF] dark:bg-[#2D0C10] border-[#F8EFEA] dark:border-[#D4AF37]/25 hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <img
                      src={balloon.image}
                      alt={balloonLabel}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 sm:w-20 sm:h-20 object-contain shrink-0"
                    />
                    <div className="flex-1 sm:text-center">
                      <div className="text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5] leading-snug">
                        {balloonLabel}
                      </div>
                      <div className="text-xs font-bold text-[#B68F20] dark:text-[#D4AF37] mt-1 tabular-nums">
                        +{formatIsraeliPrice(balloon.price, lang)}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] flex items-center justify-center shrink-0 sm:absolute sm:top-2.5 sm:end-2.5">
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
                className="block text-xs sm:text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5] mb-1.5"
              >
                {t.builderBalloonLabel}
              </label>
              <input
                id="balloon-inscription-input"
                type="text"
                maxLength={28}
                value={balloonText}
                onChange={(e) => setBalloonText(e.target.value)}
                placeholder={t.builderBalloonPlaceholder}
                className="w-full px-4 py-3 min-h-[46px] rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/60 text-base font-calligraphy text-[#6B141A] dark:text-[#FDF8F5] placeholder:font-sans placeholder:text-sm placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]">
                  {t.builderQuickIdeas}
                </span>
                {quickPhrases.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => setBalloonText(phrase)}
                    className="px-3 py-1 rounded-xl bg-[#F8EFEA] dark:bg-[#3A1116] hover:opacity-85 text-xs font-medium text-[#6B141A] dark:text-[#FDF8F5] transition-opacity"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Step 3: Multi-select Addons */}
          <section className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A] dark:text-[#D4AF37]">
                <Gift className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                  {t.builderStep3}
                </h2>
                <p className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]">{t.builderStep3Desc}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {availableAddons.map((addon) => {
                const isSelected = selectedAddonIds.includes(addon.id);
                const addonLabel = getLocalizedComponentName(addon, lang);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() => toggleAddon(addon.id)}
                    className={`relative rounded-2xl p-3 text-center border-2 transition-all flex flex-col items-center justify-between ${
                      isSelected
                        ? 'bg-[#FDF8F5] dark:bg-[#3A1116] border-[#6B141A] dark:border-[#D4AF37] shadow-[0_8px_20px_-8px_rgba(107,20,26,0.18)]'
                        : 'bg-[#FFFFFF] dark:bg-[#2D0C10] border-[#F8EFEA] dark:border-[#D4AF37]/25 hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <img
                      src={addon.image}
                      alt={addonLabel}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 sm:w-20 sm:h-20 object-contain mb-2"
                    />
                    <div className="text-xs sm:text-sm font-semibold text-[#6B141A] dark:text-[#FDF8F5] leading-snug">
                      {addonLabel}
                    </div>
                    <div className="text-xs font-bold text-[#B68F20] dark:text-[#D4AF37] mt-1 tabular-nums">
                      +{formatIsraeliPrice(addon.price, lang)}
                    </div>
                    <span
                      className={`absolute top-2.5 end-2.5 w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-[#6B141A] dark:bg-[#D4AF37] border-[#6B141A] dark:border-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A]'
                          : 'bg-[#FDF8F5] dark:bg-[#1F080A] border-[#D4AF37]/50 text-transparent'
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
          <section className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/30 p-4 sm:p-6 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.08)]">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A] dark:text-[#D4AF37]">
                <MessageSquareHeart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                  {t.builderStep4}
                </h2>
                <p className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]">{t.builderStep4Desc}</p>
              </div>
            </div>

            <textarea
              rows={3}
              value={greetingCard}
              onChange={(e) => setGreetingCard(e.target.value)}
              placeholder={t.builderGreetingPlaceholder}
              className="w-full px-4 py-3 rounded-2xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/50 text-sm text-[#6B141A] dark:text-[#FDF8F5] placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
            />
          </section>

          {/* Final Action Bar */}
          <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border-2 border-[#D4AF37]/60 p-4 sm:p-5 shadow-[0_14px_34px_-12px_rgba(107,20,26,0.18)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#8D3A40] dark:text-[#E8D5D7]">
                {t.builderTotalLabel}
              </div>
              <div className="text-2xl font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                {formatIsraeliPrice(totalPrice, lang)}
              </div>
              {hasAddedCustom && (
                <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#B68F20] dark:text-[#D4AF37]">
                  <Check className="w-3.5 h-3.5" />
                  <span>{t.builderAddedSuccess}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleAddCustomToCart}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm sm:text-base font-semibold hover:opacity-95 active:scale-[0.98] transition-all shadow-[0_10px_24px_-8px_rgba(107,20,26,0.4)] whitespace-nowrap"
              >
                <ShoppingBag className="w-5 h-5 text-[#D4AF37] dark:text-[#1F080A]" />
                <span>{hasAddedCustom ? t.builderAddAnotherBtn : t.builderAddCustomBtn}</span>
              </button>

              {(hasAddedCustom || cartCount > 0) && (
                <button
                  type="button"
                  onClick={onAddedToCart}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border-2 border-[#D4AF37] text-[#6B141A] dark:text-[#FDF8F5] text-sm font-bold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <span>
                    {t.goToCartBtn} ({cartCount})
                  </span>
                  <DirectionArrow className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
