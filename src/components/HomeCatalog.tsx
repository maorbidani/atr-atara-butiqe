import React, { useMemo, useState } from 'react';
import {
  Heart,
  Cake,
  Baby,
  Sparkles,
  Crown,
  Gem,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  Search,
  ShoppingBag,
  Check,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/initialStoreData';
import { CategoryId, ReadyPackage } from '../types/store';
import { useStore } from '../context/StoreContext';
import { usePreferences } from '../context/PreferencesContext';
import { formatIsraeliPrice } from '../utils/formatters';
import { getLocalizedCategory, getLocalizedPackage } from '../i18n/translations';

interface HomeCatalogProps {
  onOpenBuilder: () => void;
  onGoToCart: () => void;
}

type SortOption = 'default' | 'price-asc' | 'price-desc';
type BudgetFilter = 'all' | 'under-300' | '300-450' | 'over-450';

const CATEGORY_ICONS: Record<string, React.FC<{ className?: string }>> = {
  Heart,
  Cake,
  Baby,
  Sparkles,
  Crown,
  Gem,
};

export const HomeCatalog: React.FC<HomeCatalogProps> = ({ onOpenBuilder, onGoToCart }) => {
  const { store, cartCount, addToCart } = useStore();
  const { lang, isRtl, t } = usePreferences();
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('anniversary');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastAddedPkg, setLastAddedPkg] = useState<ReadyPackage | null>(null);
  const [addedPackageIds, setAddedPackageIds] = useState<Record<string, boolean>>({});
  const [quickViewPkg, setQuickViewPkg] = useState<ReadyPackage | null>(null);

  const filteredPackages = useMemo(() => {
    let list = store.packages.filter((pkg) => {
      if (selectedCategory !== 'all' && pkg.categoryId !== selectedCategory) return false;
      if (budgetFilter === 'under-300' && pkg.price > 300) return false;
      if (budgetFilter === '300-450' && (pkg.price < 300 || pkg.price > 450)) return false;
      if (budgetFilter === 'over-450' && pkg.price <= 450) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const loc = getLocalizedPackage(pkg, 'en');
        const matchesHe =
          pkg.name.toLowerCase().includes(q) || pkg.description.toLowerCase().includes(q);
        const matchesEn =
          loc.name.toLowerCase().includes(q) || loc.description.toLowerCase().includes(q);
        if (!matchesHe && !matchesEn) {
          return false;
        }
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }

    return [...list].sort((a, b) => Number(b.inStock) - Number(a.inStock));
  }, [store.packages, selectedCategory, budgetFilter, searchQuery, sortBy]);

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === selectedCategory);
  const localizedActiveCat = activeCategoryMeta
    ? getLocalizedCategory(activeCategoryMeta, lang)
    : null;
  const displayCatName = localizedActiveCat ? localizedActiveCat.name : t.allCollectionTitle;
  const displayCatSubtitle = localizedActiveCat ? localizedActiveCat.subtitle : '';

  const DirectionArrow = isRtl ? ArrowLeft : ArrowRight;

  const handleAddReadyPackage = (pkg: ReadyPackage) => {
    if (!pkg.inStock) return;
    const enMeta = getLocalizedPackage(pkg, 'en');
    addToCart({
      kind: 'ready',
      title: pkg.name,
      title_en: enMeta.name,
      unitPrice: pkg.price,
      quantity: 1,
      image: pkg.image,
      readyPackageId: pkg.id,
    });
    setLastAddedPkg(pkg);
    setAddedPackageIds((prev) => ({ ...prev, [pkg.id]: true }));
  };

  return (
    <div className="pb-24 md:pb-12">
      {/* Clean & Elegant Luxury Storefront Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6">
        <div className="relative rounded-3xl overflow-hidden border border-[#D4AF37]/45 shadow-[0_18px_46px_-14px_rgba(107,20,26,0.14)] dark:shadow-[0_18px_46px_-14px_rgba(31,8,10,0.7)] bg-gradient-to-bl from-[#FFFFFF] via-[#FDF8F5] to-[#F8EFEA] dark:from-[#2D0C10] dark:via-[#260A0D] dark:to-[#1F080A] px-6 py-9 sm:px-12 sm:py-12 lg:py-14 text-center flex flex-col items-center">
          <span className="text-xs sm:text-sm font-semibold tracking-wide text-[#B68F20] dark:text-[#D4AF37]">
            {lang === 'en' ? 'Atara Boutique' : store.settings.businessName} · {t.brandSubtitle}
          </span>
          <h1 className="mt-2.5 font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#6B141A] dark:text-[#FDF8F5] leading-tight text-balance max-w-2xl">
            {lang === 'en' ? t.defaultTagline : store.settings.tagline}
          </h1>
          <div className="mt-3.5 w-20 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
          <p className="mt-4 text-sm sm:text-base text-[#8D3A40] dark:text-[#E8D5D7] leading-relaxed max-w-xl">
            {t.heroDesc}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm sm:text-base font-semibold hover:opacity-95 active:scale-[0.98] transition-all shadow-[0_12px_28px_-8px_rgba(107,20,26,0.42)] whitespace-nowrap"
            >
              <span>{t.heroPrimaryCta}</span>
              <DirectionArrow className="w-4 h-4 text-[#D4AF37] dark:text-[#1F080A]" />
            </button>
            <a
              href="#catalog-section"
              className="inline-flex items-center justify-center px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#FFFFFF] dark:bg-[#2D0C10] border border-[#D4AF37]/60 text-[#6B141A] dark:text-[#FDF8F5] text-sm font-medium hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116] transition-colors whitespace-nowrap"
            >
              {t.heroSecondaryCta}
            </a>
          </div>
        </div>
      </section>

      {/* Persistent Quick-Checkout Bar once items are added to cart */}
      {cartCount > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-5">
          <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-2xl border-2 border-[#D4AF37]/70 px-4 py-3 shadow-[0_10px_28px_-12px_rgba(107,20,26,0.16)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] flex items-center justify-center text-[#6B141A] shrink-0">
                <Check className="w-4 h-4 text-[#D4AF37]" />
              </span>
              <div className="text-xs sm:text-sm text-[#6B141A] dark:text-[#FDF8F5]">
                {lastAddedPkg ? (
                  <>
                    <span className="font-bold">
                      &ldquo;{getLocalizedPackage(lastAddedPkg, lang).name}&rdquo;
                    </span>{' '}
                    {t.addedBannerAdded} ·{' '}
                    <span className="tabular-nums font-semibold">
                      {t.totalItemsInCart} {cartCount} {t.itemsUnit}
                    </span>
                  </>
                ) : (
                  <span className="font-semibold tabular-nums">
                    {t.addedBannerWaitingPrefix} {cartCount} {t.addedBannerWaitingSuffix}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToCart}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-[#D4AF37] dark:text-[#1F080A]" />
              <span>
                {t.goToCartBtn} ({cartCount})
              </span>
              <DirectionArrow className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Circular Categories Menu with Gold Frame */}
      <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 sm:mt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
              {t.categoriesHeading}
            </h2>
            <p className="text-sm text-[#8D3A40] dark:text-[#E8D5D7] mt-1">
              {t.categoriesSubheading}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`self-start sm:self-auto px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium transition-colors border whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] border-[#6B141A] dark:border-[#D4AF37]'
                : 'bg-[#FFFFFF] dark:bg-[#2D0C10] text-[#6B141A] dark:text-[#FDF8F5] border-[#D4AF37]/50 hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116]'
            }`}
          >
            {t.allCategoriesBtn} ({store.packages.length})
          </button>
        </div>

        <div className="flex items-start gap-4 sm:gap-6 overflow-x-auto pb-3 pt-1">
          {CATEGORIES.map((category) => {
            const IconComponent = CATEGORY_ICONS[category.iconName] || Heart;
            const isActive = selectedCategory === category.id;
            const catLabel = getLocalizedCategory(category, lang).name;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                className="group flex flex-col items-center shrink-0 w-[84px] sm:w-[104px] focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-2xl p-1"
              >
                <div
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center transition-all duration-200 border-2 ${
                    isActive
                      ? 'bg-[#6B141A] dark:bg-[#D4AF37] border-[#D4AF37] shadow-[0_10px_24px_-6px_rgba(212,175,55,0.55)] scale-105'
                      : 'bg-[#FFFFFF] dark:bg-[#2D0C10] border-[#D4AF37]/75 group-hover:bg-[#F8EFEA] dark:group-hover:bg-[#3A1116] group-hover:scale-105 shadow-[0_6px_16px_-6px_rgba(107,20,26,0.1)]'
                  }`}
                >
                  <IconComponent
                    className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                      isActive
                        ? 'text-[#D4AF37] dark:text-[#1F080A]'
                        : 'text-[#6B141A] dark:text-[#D4AF37]'
                    }`}
                  />
                </div>
                <span
                  className={`mt-2.5 text-xs sm:text-sm text-center leading-snug transition-colors ${
                    isActive
                      ? 'font-bold text-[#6B141A] dark:text-[#FDF8F5]'
                      : 'font-medium text-[#8D3A40] dark:text-[#E8D5D7]'
                  }`}
                >
                  {catLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters & Sorting Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-6">
        <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-2xl border border-[#D4AF37]/30 p-3.5 sm:p-4 shadow-[0_8px_24px_-12px_rgba(107,20,26,0.08)] flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          {/* Search + Budget Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-[#A46469] dark:text-[#CFA8AC] absolute rtl:right-3.5 ltr:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rtl:pr-10 rtl:pl-3 ltr:pl-10 ltr:pr-3 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#E8A5B0]/50 dark:border-[#D4AF37]/40 text-sm text-[#6B141A] dark:text-[#FDF8F5] placeholder:text-[#A46469] dark:placeholder:text-[#CFA8AC] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'all', label: t.budgetAll },
                  { id: 'under-300', label: t.budgetUnder300 },
                  { id: '300-450', label: t.budget300To450 },
                  { id: 'over-450', label: t.budgetOver450 },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBudgetFilter(b.id)}
                  className={`px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    budgetFilter === b.id
                      ? 'bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A]'
                      : 'bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] hover:bg-[#F2E2DA] dark:hover:bg-[#49171E]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sort Select */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-[#8D3A40] dark:text-[#E8D5D7]">
              <SlidersHorizontal className="w-4 h-4 text-[#D4AF37]" />
              <span className="whitespace-nowrap">{t.sortLabel}</span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label={t.sortLabel}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#FDF8F5] dark:bg-[#1F080A] border border-[#D4AF37]/45 text-xs sm:text-sm font-medium text-[#6B141A] dark:text-[#FDF8F5] focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="default">{t.sortDefault}</option>
              <option value="price-asc">{t.sortPriceAsc}</option>
              <option value="price-desc">{t.sortPriceDesc}</option>
            </select>
          </div>
        </div>
      </section>

      {/* Active Category Header & Product Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-7">
        <div className="flex items-baseline justify-between mb-5">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
              {displayCatName}
            </h3>
            <p className="text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] mt-0.5">
              {activeCategoryMeta
                ? `${displayCatSubtitle} · ${filteredPackages.length} ${t.packagesSuffix}`
                : `${filteredPackages.length} ${t.availableSuffix}`}
            </p>
          </div>
        </div>

        {filteredPackages.length === 0 ? (
          <div className="bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-3xl border border-[#D4AF37]/30 p-10 text-center">
            <p className="text-base font-semibold text-[#6B141A] dark:text-[#FDF8F5]">
              {t.noPackagesTitle}
            </p>
            <p className="text-sm text-[#8D3A40] dark:text-[#E8D5D7] mt-1">
              {t.noPackagesSubtitle}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setBudgetFilter('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#F8EFEA] dark:bg-[#3A1116] text-[#6B141A] dark:text-[#FDF8F5] text-sm font-medium hover:opacity-90 transition-opacity"
              >
                {t.resetFilterBtn}
              </button>
              <button
                type="button"
                onClick={onOpenBuilder}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-medium hover:opacity-90 transition-opacity"
              >
                {t.heroPrimaryCta}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {filteredPackages.map((pkg) => {
              const isAdded = Boolean(addedPackageIds[pkg.id]);
              const locPkg = getLocalizedPackage(pkg, lang);
              return (
                <article
                  key={pkg.id}
                  dir={isRtl ? 'rtl' : 'ltr'}
                  className={`group bg-[#FFFFFF] dark:bg-[#2D0C10] rounded-2xl border border-[#D4AF37]/30 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.12)] dark:shadow-[0_10px_28px_-14px_rgba(31,8,10,0.65)] ${
                    !pkg.inStock ? 'opacity-70' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setQuickViewPkg(pkg)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#F8EFEA] dark:bg-[#3A1116] text-start"
                  >
                    <img
                      src={pkg.image}
                      alt={locPkg.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {!pkg.inStock && (
                      <div className="absolute inset-0 bg-[#FDF8F5]/65 dark:bg-[#1F080A]/75 flex items-center justify-center">
                        <span className="px-4 py-1.5 rounded-xl bg-[#FFFFFF] dark:bg-[#2D0C10] border border-[#D4AF37] text-xs font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                          {t.outOfStock}
                        </span>
                      </div>
                    )}
                  </button>

                  <div className="p-4 flex flex-col flex-1 text-start">
                    <button
                      type="button"
                      onClick={() => setQuickViewPkg(pkg)}
                      className="text-start"
                    >
                      <h4 className="text-base font-bold text-[#6B141A] dark:text-[#FDF8F5] leading-snug line-clamp-1">
                        {locPkg.name}
                      </h4>
                    </button>

                    <p className="mt-1.5 text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7] leading-relaxed line-clamp-2 flex-1">
                      {locPkg.description}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#F8EFEA] dark:border-[#D4AF37]/25 flex items-center justify-between gap-2">
                      <span className="text-base sm:text-lg font-bold text-[#6B141A] dark:text-[#FDF8F5] tabular-nums">
                        {formatIsraeliPrice(pkg.price, lang)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!pkg.inStock}
                          onClick={() => handleAddReadyPackage(pkg)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                            !pkg.inStock
                              ? 'bg-[#F8EFEA] dark:bg-[#3A1116] text-[#A46469] dark:text-[#CFA8AC] cursor-not-allowed'
                              : isAdded
                                ? 'bg-[#D4AF37] text-[#1F080A]'
                                : 'bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] hover:opacity-95'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.inCartShort}</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 text-[#D4AF37] dark:text-[#1F080A]" />
                              <span>{pkg.inStock ? t.addToCartBtn : t.outOfStockShort}</span>
                            </>
                          )}
                        </button>

                        {isAdded && (
                          <button
                            type="button"
                            onClick={onGoToCart}
                            className="inline-flex items-center justify-center px-2.5 py-2 min-h-[40px] rounded-xl bg-[#F8EFEA] dark:bg-[#3A1116] border border-[#D4AF37] text-[11px] font-bold text-[#6B141A] dark:text-[#FDF8F5] hover:opacity-90 whitespace-nowrap"
                          >
                            {t.toCartShort}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick View Modal */}
      {quickViewPkg && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#6B141A]/40 dark:bg-[#1F080A]/75 backdrop-blur-xs"
          onClick={() => setQuickViewPkg(null)}
        >
          <div
            className="bg-[#FFFFFF] dark:bg-[#2D0C10] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#D4AF37]/50 overflow-hidden shadow-[0_24px_60px_-14px_rgba(107,20,26,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3] bg-[#F8EFEA] dark:bg-[#3A1116]">
              <img
                src={quickViewPkg.image}
                alt={getLocalizedPackage(quickViewPkg, lang).name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setQuickViewPkg(null)}
                aria-label="Close"
                className="absolute top-3 rtl:left-3 ltr:right-3 w-10 h-10 rounded-full bg-[#FFFFFF]/90 dark:bg-[#2D0C10]/90 border border-[#D4AF37]/50 flex items-center justify-center text-[#6B141A] dark:text-[#FDF8F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 text-start" dir={isRtl ? 'rtl' : 'ltr'}>
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-serif-luxury text-2xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
                  {getLocalizedPackage(quickViewPkg, lang).name}
                </h3>
                <span className="text-xl font-bold text-[#6B141A] dark:text-[#D4AF37] tabular-nums shrink-0">
                  {formatIsraeliPrice(quickViewPkg.price, lang)}
                </span>
              </div>
              <p className="mt-3 text-sm sm:text-base text-[#8D3A40] dark:text-[#E8D5D7] leading-relaxed">
                {getLocalizedPackage(quickViewPkg, lang).description}
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={!quickViewPkg.inStock}
                  onClick={() => handleAddReadyPackage(quickViewPkg)}
                  className="flex-1 py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A] text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4 text-[#D4AF37] dark:text-[#1F080A]" />
                  <span>
                    {!quickViewPkg.inStock
                      ? t.outOfStock
                      : addedPackageIds[quickViewPkg.id]
                        ? t.addAnotherFull
                        : t.addToCartFull}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickViewPkg(null);
                    onGoToCart();
                  }}
                  className="py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#F8EFEA] dark:bg-[#3A1116] border-2 border-[#D4AF37] text-[#6B141A] dark:text-[#FDF8F5] text-sm font-bold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  {t.goToCartBtn} ({cartCount})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
