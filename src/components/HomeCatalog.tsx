import React, { useMemo, useState } from 'react';
import {
  Heart,
  Cake,
  Baby,
  Sparkles,
  Crown,
  Gem,
  ArrowLeft,
  SlidersHorizontal,
  Search,
  ShoppingBag,
  Check,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/initialStoreData';
import { CategoryId, ReadyPackage } from '../types/store';
import { useStore } from '../context/StoreContext';
import { formatIsraeliPrice } from '../utils/formatters';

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
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('anniversary');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastAddedTitle, setLastAddedTitle] = useState<string | null>(null);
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
        if (
          !pkg.name.toLowerCase().includes(q) &&
          !pkg.description.toLowerCase().includes(q)
        ) {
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

  const handleAddReadyPackage = (pkg: ReadyPackage) => {
    if (!pkg.inStock) return;
    addToCart({
      kind: 'ready',
      title: pkg.name,
      unitPrice: pkg.price,
      quantity: 1,
      image: pkg.image,
      readyPackageId: pkg.id,
    });
    setLastAddedTitle(pkg.name);
    setAddedPackageIds((prev) => ({ ...prev, [pkg.id]: true }));
  };

  return (
    <div className="pb-24 md:pb-12">
      {/* Clean & Elegant Luxury Storefront Hero (No promotional flyer) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6">
        <div className="relative rounded-3xl overflow-hidden border border-[#D4AF37]/45 shadow-[0_18px_46px_-14px_rgba(107,20,26,0.14)] bg-gradient-to-bl from-[#FFFFFF] via-[#FDF8F5] to-[#F8EFEA] px-6 py-9 sm:px-12 sm:py-12 lg:py-14 text-center flex flex-col items-center">
          <span className="text-xs sm:text-sm font-semibold tracking-wide text-[#B68F20]">
            {store.settings.businessName} · אטלייה מתנות יוקרה
          </span>
          <h1 className="mt-2.5 font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#6B141A] leading-tight text-balance max-w-2xl">
            {store.settings.tagline}
          </h1>
          <div className="mt-3.5 w-20 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
          <p className="mt-4 text-sm sm:text-base text-[#8D3A40] leading-relaxed max-w-xl">
            מארזי מתנה בעבודת יד מוקפדת, המשלבים קופסאות קטיפה ושמנת, בלונים עם כיתוב אישי,
            שוקולדים מובחרים ופרחים טריים לכל רגע מרגש בחיים.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm sm:text-base font-semibold hover:bg-[#821B22] active:scale-[0.98] transition-all shadow-[0_12px_28px_-8px_rgba(107,20,26,0.42)] whitespace-nowrap"
            >
              <span>להרכבת מארז אישי</span>
              <ArrowLeft className="w-4 h-4 text-[#D4AF37]" />
            </button>
            <a
              href="#catalog-section"
              className="inline-flex items-center justify-center px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#FFFFFF] border border-[#D4AF37]/60 text-[#6B141A] text-sm font-medium hover:bg-[#F8EFEA] transition-colors whitespace-nowrap"
            >
              לצפייה בקולקציה המוכנה
            </a>
          </div>
        </div>
      </section>

      {/* Persistent Quick-Checkout Bar once items are added to cart */}
      {cartCount > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-5">
          <div className="bg-[#FFFFFF] rounded-2xl border-2 border-[#D4AF37]/70 px-4 py-3 shadow-[0_10px_28px_-12px_rgba(107,20,26,0.16)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#F8EFEA] border border-[#D4AF37] flex items-center justify-center text-[#6B141A] shrink-0">
                <Check className="w-4 h-4 text-[#D4AF37]" />
              </span>
              <div className="text-xs sm:text-sm text-[#6B141A]">
                {lastAddedTitle ? (
                  <>
                    <span className="font-bold">&ldquo;{lastAddedTitle}&rdquo;</span> נוסף לסל ·{' '}
                    <span className="tabular-nums font-semibold">סה״כ {cartCount} פריטים בסל</span>
                  </>
                ) : (
                  <span className="font-semibold tabular-nums">
                    יש לך {cartCount} פריטים שממתינים בסל הקניות
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToCart}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-[#6B141A] text-[#FDF8F5] text-xs sm:text-sm font-semibold hover:bg-[#821B22] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-[#D4AF37]" />
              <span>מעבר לסל הקניות ({cartCount})</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Circular Categories Menu with Gold Frame */}
      <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 sm:mt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A]">
              בחרו אירוע מהלב
            </h2>
            <p className="text-sm text-[#8D3A40] mt-1">
              לחצו על קטגוריה לצפייה במארזים המעוצבים שלנו
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`self-start sm:self-auto px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium transition-colors border whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-[#6B141A] text-[#FDF8F5] border-[#6B141A]'
                : 'bg-[#FFFFFF] text-[#6B141A] border-[#D4AF37]/50 hover:bg-[#F8EFEA]'
            }`}
          >
            כל הקטגוריות ({store.packages.length})
          </button>
        </div>

        <div className="flex items-start gap-4 sm:gap-6 overflow-x-auto pb-3 pt-1">
          {CATEGORIES.map((category) => {
            const IconComponent = CATEGORY_ICONS[category.iconName] || Heart;
            const isActive = selectedCategory === category.id;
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
                      ? 'bg-[#6B141A] border-[#D4AF37] shadow-[0_10px_24px_-6px_rgba(212,175,55,0.55)] scale-105'
                      : 'bg-[#FFFFFF] border-[#D4AF37]/75 group-hover:bg-[#F8EFEA] group-hover:scale-105 shadow-[0_6px_16px_-6px_rgba(107,20,26,0.1)]'
                  }`}
                >
                  <IconComponent
                    className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                      isActive ? 'text-[#D4AF37]' : 'text-[#6B141A]'
                    }`}
                  />
                </div>
                <span
                  className={`mt-2.5 text-xs sm:text-sm text-center leading-snug transition-colors ${
                    isActive ? 'font-bold text-[#6B141A]' : 'font-medium text-[#8D3A40]'
                  }`}
                >
                  {category.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters & Sorting Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-6">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/30 p-3.5 sm:p-4 shadow-[0_8px_24px_-12px_rgba(107,20,26,0.08)] flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          {/* Search + Budget Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-[#A46469] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="חיפוש מארז לפי שם או תכולה..."
                className="w-full pr-10 pl-3 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/50 text-sm text-[#6B141A] placeholder:text-[#A46469] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'all', label: 'כל תקציב' },
                  { id: 'under-300', label: 'עד 300 ₪' },
                  { id: '300-450', label: '300–450 ₪' },
                  { id: 'over-450', label: 'מעל 450 ₪' },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBudgetFilter(b.id)}
                  className={`px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    budgetFilter === b.id
                      ? 'bg-[#6B141A] text-[#FDF8F5]'
                      : 'bg-[#F8EFEA] text-[#6B141A] hover:bg-[#F2E2DA]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sort Select */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-[#8D3A40]">
              <SlidersHorizontal className="w-4 h-4 text-[#D4AF37]" />
              <span className="whitespace-nowrap">מיון:</span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="מיון מארזים לפי מחיר"
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/45 text-xs sm:text-sm font-medium text-[#6B141A] focus:outline-none focus:border-[#6B141A]"
            >
              <option value="default">מומלצי הבוטיק</option>
              <option value="price-asc">מחיר: מהנמוך לגבוה</option>
              <option value="price-desc">מחיר: מהגבוה לנמוך</option>
            </select>
          </div>
        </div>
      </section>

      {/* Active Category Header & Product Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-7">
        <div className="flex items-baseline justify-between mb-5">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#6B141A]">
              {activeCategoryMeta ? activeCategoryMeta.name : 'כל קולקציית המארזים'}
            </h3>
            <p className="text-xs sm:text-sm text-[#8D3A40] mt-0.5">
              {activeCategoryMeta
                ? `${activeCategoryMeta.subtitle} · ${filteredPackages.length} מארזים`
                : `${filteredPackages.length} מארזים זמינים לבחירה`}
            </p>
          </div>
        </div>

        {filteredPackages.length === 0 ? (
          <div className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/30 p-10 text-center">
            <p className="text-base font-semibold text-[#6B141A]">
              לא נמצאו מארזים התואמים לסינון שבחרתם
            </p>
            <p className="text-sm text-[#8D3A40] mt-1">
              אפשר לאפס את הסינון או לעבור להרכבה אישית מאפס
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setBudgetFilter('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#F8EFEA] text-[#6B141A] text-sm font-medium hover:bg-[#F2E2DA] transition-colors"
              >
                איפוס סינון
              </button>
              <button
                type="button"
                onClick={onOpenBuilder}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#6B141A] text-[#FDF8F5] text-sm font-medium hover:bg-[#821B22] transition-colors"
              >
                הרכבת מארז אישי
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {filteredPackages.map((pkg) => {
              const isAdded = Boolean(addedPackageIds[pkg.id]);
              return (
                <article
                  key={pkg.id}
                  className={`group bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/30 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 shadow-[0_10px_28px_-14px_rgba(107,20,26,0.12)] ${
                    !pkg.inStock ? 'opacity-70' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setQuickViewPkg(pkg)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#F8EFEA] text-right"
                  >
                    <img
                      src={pkg.image}
                      alt={pkg.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {!pkg.inStock && (
                      <div className="absolute inset-0 bg-[#FDF8F5]/65 flex items-center justify-center">
                        <span className="px-4 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#D4AF37] text-xs font-bold text-[#6B141A]">
                          אזל מהמלאי
                        </span>
                      </div>
                    )}
                  </button>

                  <div className="p-4 flex flex-col flex-1">
                    <button
                      type="button"
                      onClick={() => setQuickViewPkg(pkg)}
                      className="text-right"
                    >
                      <h4 className="text-base font-bold text-[#6B141A] leading-snug line-clamp-1">
                        {pkg.name}
                      </h4>
                    </button>

                    <p className="mt-1.5 text-xs sm:text-sm text-[#8D3A40] leading-relaxed line-clamp-2 flex-1">
                      {pkg.description}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#F8EFEA] flex items-center justify-between gap-2">
                      <span className="text-base sm:text-lg font-bold text-[#6B141A] tabular-nums">
                        {formatIsraeliPrice(pkg.price)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!pkg.inStock}
                          onClick={() => handleAddReadyPackage(pkg)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                            !pkg.inStock
                              ? 'bg-[#F8EFEA] text-[#A46469] cursor-not-allowed'
                              : isAdded
                                ? 'bg-[#D4AF37] text-[#6B141A]'
                                : 'bg-[#6B141A] text-[#FDF8F5] hover:bg-[#821B22]'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>בסל</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 text-[#D4AF37]" />
                              <span>{pkg.inStock ? 'הוסף לסל' : 'אזל'}</span>
                            </>
                          )}
                        </button>

                        {isAdded && (
                          <button
                            type="button"
                            onClick={onGoToCart}
                            className="inline-flex items-center justify-center px-2.5 py-2 min-h-[40px] rounded-xl bg-[#F8EFEA] border border-[#D4AF37] text-[11px] font-bold text-[#6B141A] hover:bg-[#F2E2DA] whitespace-nowrap"
                          >
                            לסל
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#6B141A]/40 backdrop-blur-xs"
          onClick={() => setQuickViewPkg(null)}
        >
          <div
            className="bg-[#FFFFFF] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#D4AF37]/50 overflow-hidden shadow-[0_24px_60px_-14px_rgba(107,20,26,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3] bg-[#F8EFEA]">
              <img
                src={quickViewPkg.image}
                alt={quickViewPkg.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setQuickViewPkg(null)}
                aria-label="סגירת תצוגה"
                className="absolute top-3 left-3 w-10 h-10 rounded-full bg-[#FFFFFF]/90 border border-[#D4AF37]/50 flex items-center justify-center text-[#6B141A] hover:bg-[#FDF8F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-serif-luxury text-2xl font-bold text-[#6B141A]">
                  {quickViewPkg.name}
                </h3>
                <span className="text-xl font-bold text-[#6B141A] tabular-nums shrink-0">
                  {formatIsraeliPrice(quickViewPkg.price)}
                </span>
              </div>
              <p className="mt-3 text-sm sm:text-base text-[#8D3A40] leading-relaxed">
                {quickViewPkg.description}
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={!quickViewPkg.inStock}
                  onClick={() => handleAddReadyPackage(quickViewPkg)}
                  className="flex-1 py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm font-semibold hover:bg-[#821B22] disabled:bg-[#F8EFEA] disabled:text-[#A46469] transition-colors flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    {!quickViewPkg.inStock
                      ? 'אזל מהמלאי'
                      : addedPackageIds[quickViewPkg.id]
                        ? 'נוסף! הוסף יחידה נוספת'
                        : 'הוספה לסל הקניות'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickViewPkg(null);
                    onGoToCart();
                  }}
                  className="py-3.5 px-5 min-h-[48px] rounded-2xl bg-[#F8EFEA] border-2 border-[#D4AF37] text-[#6B141A] text-sm font-bold hover:bg-[#F2E2DA] transition-colors whitespace-nowrap"
                >
                  מעבר לסל הקניות ({cartCount})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
