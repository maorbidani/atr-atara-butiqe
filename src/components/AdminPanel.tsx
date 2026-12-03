import React, { useState } from 'react';
import {
  Lock,
  Package,
  Layers,
  Truck,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Check,
  X,
  RotateCcw,
  ArrowRight,
  Cloud,
  ClipboardList,
  Store,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AdminOrdersTab } from './AdminOrdersTab';
import { CATEGORIES, PHOTO_ASSETS } from '../data/initialStoreData';
import {
  BuilderComponent,
  BuilderComponentType,
  CategoryId,
  ReadyPackage,
  ShippingOption,
} from '../types/store';
import { formatIsraeliPrice, readFileAsDataUrl } from '../utils/formatters';
import { LogoMark } from './LogoMark';
import { LAYER_ASSETS } from '../utils/visualAssets';

interface AdminPanelProps {
  onExitAdmin: () => void;
}

type PrimaryAdminTab = 'orders' | 'store';
type AdminTab = 'packages' | 'builder' | 'shipping' | 'settings';

export const AdminPanel: React.FC<AdminPanelProps> = ({ onExitAdmin }) => {
  const {
    store,
    newOrdersCount,
    isCloudSyncing,
    cloudNotice,
    addPackage,
    updatePackage,
    deletePackage,
    addBuilderComponent,
    updateBuilderComponent,
    deleteBuilderComponent,
    addShippingOption,
    updateShippingOption,
    deleteShippingOption,
    updateSettings,
    resetStoreToDefaults,
  } = useStore();

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [mainTab, setMainTab] = useState<PrimaryAdminTab>('orders');
  const [activeTab, setActiveTab] = useState<AdminTab>('packages');
  const [savedNotice, setSavedNotice] = useState('');

  // Packages State
  const [pkgCategoryFilter, setPkgCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [editingPkg, setEditingPkg] = useState<Partial<ReadyPackage> | null>(null);

  // Builder Component State
  const [builderTypeFilter, setBuilderTypeFilter] = useState<BuilderComponentType | 'all'>('all');
  const [editingComp, setEditingComp] = useState<Partial<BuilderComponent> | null>(null);

  // Shipping State
  const [editingShip, setEditingShip] = useState<Partial<ShippingOption> | null>(null);

  // Settings local form
  const [logoUrlDraft, setLogoUrlDraft] = useState(store.settings.logoUrl);
  const [whatsappDraft, setWhatsappDraft] = useState(store.settings.whatsappNumber);
  const [businessNameDraft, setBusinessNameDraft] = useState(store.settings.businessName);
  const [taglineDraft, setTaglineDraft] = useState(store.settings.tagline);
  const [adminPassDraft, setAdminPassDraft] = useState(store.settings.adminPassword);

  const showNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(''), 2400);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim() === store.settings.adminPassword) {
      setIsUnlocked(true);
      setAuthError('');
    } else {
      setAuthError('סיסמה שגויה. נסו שוב (ברירת מחדל: 1234)');
    }
  };

  const handleImageUpload = async (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      onLoaded(dataUrl);
    } catch {
      showNotice('שגיאה בטעינת התמונה');
    }
  };

  if (!isUnlocked) {
    return (
      <div className="max-w-md mx-auto px-4 pt-12 pb-24">
        <div className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/50 p-6 sm:p-8 shadow-[0_18px_46px_-14px_rgba(107,20,26,0.16)] text-center">
          <div className="w-14 h-14 rounded-full bg-[#F8EFEA] border border-[#D4AF37] flex items-center justify-center mx-auto text-[#6B141A]">
            <Lock className="w-6 h-6 text-[#D4AF37]" />
          </div>
          <h1 className="mt-4 font-serif-luxury text-2xl font-bold text-[#6B141A]">
            כניסה למערכת הניהול
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#8D3A40]">
            הזינו סיסמת מנהל לניהול קטלוג, רכיבי הרכבה, משלוחים ולוגו
          </p>

          <form onSubmit={handleUnlock} className="mt-6 space-y-4 text-right">
            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                סיסמת ניהול
              </label>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="הזינו סיסמה (ברירת מחדל: 1234)"
                className="w-full px-4 py-3 min-h-[46px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A] focus:outline-none focus:border-[#6B141A]"
              />
            </div>

            {authError && (
              <p className="text-xs font-semibold text-[#6B141A] bg-[#F8EFEA] border border-[#E8A5B0] rounded-xl p-2.5">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 min-h-[48px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm font-semibold hover:bg-[#821B22] transition-colors"
            >
              כניסה לניהול
            </button>

            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full py-3 min-h-[44px] rounded-2xl bg-[#F8EFEA] text-[#6B141A] text-xs font-medium hover:bg-[#F2E2DA] transition-colors"
            >
              חזרה לחנות
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredPackages =
    pkgCategoryFilter === 'all'
      ? store.packages
      : store.packages.filter((p) => p.categoryId === pkgCategoryFilter);

  const filteredComponents =
    builderTypeFilter === 'all'
      ? store.builderComponents
      : store.builderComponents.filter((c) => c.type === builderTypeFilter);

  const handleSavePackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg?.name?.trim()) return;
    const payload = {
      name: editingPkg.name.trim(),
      description: editingPkg.description?.trim() || '',
      price: Number(editingPkg.price) || 0,
      categoryId: (editingPkg.categoryId as CategoryId) || 'anniversary',
      image: editingPkg.image?.trim() || PHOTO_ASSETS.defaultBox,
      inStock: editingPkg.inStock ?? true,
    };

    if (editingPkg.id) {
      updatePackage({ ...payload, id: editingPkg.id });
      showNotice('המארז עודכן בהצלחה');
    } else {
      addPackage(payload);
      showNotice('מארז חדש נוסף לקטלוג');
    }
    setEditingPkg(null);
  };

  const handleSaveComponent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComp?.name?.trim()) return;
    const type = (editingComp.type as BuilderComponentType) || 'addon';
    const fallbackImg =
      type === 'box'
        ? LAYER_ASSETS.boxCream
        : type === 'balloon'
          ? LAYER_ASSETS.balloonHeartRoseGold
          : LAYER_ASSETS.addonFerrero;

    const payload: Omit<BuilderComponent, 'id'> = {
      name: editingComp.name.trim(),
      type,
      price: Number(editingComp.price) || 0,
      image: editingComp.image?.trim() || fallbackImg,
      inStock: editingComp.inStock ?? true,
      layerPosition: editingComp.layerPosition,
      balloonTextColor: editingComp.balloonTextColor || '#6B141A',
    };

    if (editingComp.id) {
      updateBuilderComponent({ ...payload, id: editingComp.id });
      showNotice('רכיב ההרכבה עודכן בהצלחה');
    } else {
      addBuilderComponent(payload);
      showNotice('רכיב הרכבה חדש נוסף');
    }
    setEditingComp(null);
  };

  const handleSaveShipping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShip?.name?.trim()) return;
    const payload = {
      name: editingShip.name.trim(),
      price: Number(editingShip.price) || 0,
      deliveryDaysText: editingShip.deliveryDaysText?.trim() || 'אספקה של עד 3 ימי עסקים',
    };

    if (editingShip.id) {
      updateShippingOption({ ...payload, id: editingShip.id });
      showNotice('אפשרות המשלוח עודכנה');
    } else {
      addShippingOption(payload);
      showNotice('אפשרות משלוח חדשה נוספה');
    }
    setEditingShip(null);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      logoUrl: logoUrlDraft.trim() || PHOTO_ASSETS.logo,
      heroBannerUrl: '',
      whatsappNumber: whatsappDraft.trim() || '058-7151809',
      businessName: businessNameDraft.trim() || 'עטרה בוטיק',
      tagline: taglineDraft.trim() || 'מארזים שמרגשים באמת',
      adminPassword: adminPassDraft.trim() || '1234',
    });
    showNotice('הגדרות הבוטיק נשמרו בהצלחה');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A]">
            ניהול חנות · {store.settings.businessName}
          </h1>
          <p className="text-xs sm:text-sm text-[#8D3A40] mt-0.5">
            כל שינוי נשמר מיידית ומתעדכן בזמן אמת בחנות הלקוחות
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-3">
          {isCloudSyncing && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-xs font-medium text-[#8D3A40]">
              <Cloud className="w-3.5 h-3.5 text-[#D4AF37]" />
              שומר בענן...
            </span>
          )}
          {(cloudNotice || savedNotice) && (
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold ${
                cloudNotice?.type === 'error'
                  ? 'bg-[#FDF8F5] border-[#C81E2B]/50 text-[#6B141A]'
                  : 'bg-[#F8EFEA] border-[#D4AF37] text-[#6B141A]'
              }`}
            >
              <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
              {cloudNotice ? cloudNotice.text : savedNotice}
            </span>
          )}
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#6B141A] text-[#FDF8F5] text-xs sm:text-sm font-semibold hover:bg-[#821B22] transition-colors whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
            <span>צפייה בחנות</span>
          </button>
        </div>
      </div>

      {/* Floating Cloud Save Confirmation Toast (Visible anywhere on scroll) */}
      {cloudNotice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 px-4 py-3 rounded-2xl border shadow-[0_14px_34px_-10px_rgba(107,20,26,0.28)] text-xs sm:text-sm font-semibold ${
            cloudNotice.type === 'error'
              ? 'bg-[#FFFFFF] border-[#C81E2B]/60 text-[#6B141A]'
              : 'bg-[#6B141A] border-[#D4AF37] text-[#FDF8F5]'
          }`}
        >
          <Cloud className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span>{cloudNotice.text}</span>
        </div>
      )}

      {/* TWO PRIMARY ADMIN TABS: 1. הזמנות שבוצעו (Default) | 2. ניהול החנות */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          type="button"
          onClick={() => setMainTab('orders')}
          className={`flex items-center justify-center gap-2.5 py-3.5 px-4 min-h-[54px] rounded-2xl border-2 text-sm sm:text-base font-bold transition-all ${
            mainTab === 'orders'
              ? 'bg-[#6B141A] text-[#FDF8F5] border-[#D4AF37] shadow-[0_12px_28px_-10px_rgba(107,20,26,0.35)]'
              : 'bg-[#FFFFFF] text-[#6B141A] border-[#D4AF37]/45 hover:bg-[#F8EFEA]'
          }`}
        >
          <ClipboardList
            className={`w-5 h-5 ${mainTab === 'orders' ? 'text-[#D4AF37]' : 'text-[#8D3A40]'}`}
          />
          <span>הזמנות שבוצעו</span>
          <span
            className={`min-w-[24px] h-6 px-1.5 rounded-full text-xs font-bold inline-flex items-center justify-center tabular-nums border ${
              mainTab === 'orders'
                ? 'bg-[#D4AF37] text-[#6B141A] border-[#FDF8F5]/40'
                : 'bg-[#6B141A] text-[#FDF8F5] border-[#D4AF37]'
            }`}
          >
            {newOrdersCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('store')}
          className={`flex items-center justify-center gap-2.5 py-3.5 px-4 min-h-[54px] rounded-2xl border-2 text-sm sm:text-base font-bold transition-all ${
            mainTab === 'store'
              ? 'bg-[#6B141A] text-[#FDF8F5] border-[#D4AF37] shadow-[0_12px_28px_-10px_rgba(107,20,26,0.35)]'
              : 'bg-[#FFFFFF] text-[#6B141A] border-[#D4AF37]/45 hover:bg-[#F8EFEA]'
          }`}
        >
          <Store
            className={`w-5 h-5 ${mainTab === 'store' ? 'text-[#D4AF37]' : 'text-[#8D3A40]'}`}
          />
          <span>ניהול החנות</span>
        </button>
      </div>

      {/* PRIMARY TAB 1: ORDERS */}
      {mainTab === 'orders' && <AdminOrdersTab />}

      {/* PRIMARY TAB 2: STORE MANAGEMENT */}
      {mainTab === 'store' && (
        <>
          {/* Store Sub-Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
            {(
              [
                { id: 'packages', label: 'מארזים מוכנים', icon: Package },
                { id: 'builder', label: 'רכיבי הרכבה אישית', icon: Layers },
                { id: 'shipping', label: 'משלוחים וזמני אספקה', icon: Truck },
                { id: 'settings', label: 'לוגו ופרטי קשר', icon: Settings },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-2xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                    active
                      ? 'bg-[#6B141A] text-[#FDF8F5] border-[#6B141A]'
                      : 'bg-[#FFFFFF] text-[#6B141A] border-[#D4AF37]/40 hover:bg-[#F8EFEA]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#D4AF37]' : 'text-[#8D3A40]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: READY PACKAGES */}
          {activeTab === 'packages' && (
        <div className="space-y-5">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setPkgCategoryFilter('all')}
                className={`px-3 py-1.5 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap ${
                  pkgCategoryFilter === 'all'
                    ? 'bg-[#6B141A] text-[#FDF8F5]'
                    : 'bg-[#F8EFEA] text-[#6B141A]'
                }`}
              >
                הכל ({store.packages.length})
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPkgCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap ${
                    pkgCategoryFilter === cat.id
                      ? 'bg-[#6B141A] text-[#FDF8F5]'
                      : 'bg-[#F8EFEA] text-[#6B141A]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setEditingPkg({
                  name: '',
                  description: '',
                  price: 320,
                  categoryId: pkgCategoryFilter === 'all' ? 'anniversary' : pkgCategoryFilter,
                  image: PHOTO_ASSETS.defaultBox,
                  inStock: true,
                })
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#6B141A] text-[#FDF8F5] text-xs sm:text-sm font-semibold hover:bg-[#821B22] whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-[#D4AF37]" />
              <span>הוספת מארז חדש</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPackages.map((pkg) => {
              const catName =
                CATEGORIES.find((c) => c.id === pkg.categoryId)?.name || pkg.categoryId;
              return (
                <div
                  key={pkg.id}
                  className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/30 p-3.5 flex gap-3.5 items-start shadow-[0_8px_24px_-14px_rgba(107,20,26,0.1)]"
                >
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover bg-[#F8EFEA] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-[#B68F20] font-semibold">{catName}</div>
                    <h3 className="text-sm font-bold text-[#6B141A] truncate">{pkg.name}</h3>
                    <div className="mt-1 text-sm font-bold text-[#6B141A] tabular-nums">
                      {formatIsraeliPrice(pkg.price)}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => updatePackage({ ...pkg, inStock: !pkg.inStock })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          pkg.inStock
                            ? 'bg-[#FDF8F5] border-[#D4AF37] text-[#6B141A]'
                            : 'bg-[#F8EFEA] border-[#E8A5B0] text-[#8D3A40]'
                        }`}
                      >
                        {pkg.inStock ? 'זמין במלאי' : 'אזל מהמלאי'}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingPkg(pkg)}
                          aria-label={`עריכת ${pkg.name}`}
                          className="p-2 rounded-lg text-[#6B141A] hover:bg-[#F8EFEA]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deletePackage(pkg.id);
                            showNotice('המארז נמחק');
                          }}
                          aria-label={`מחיקת ${pkg.name}`}
                          className="p-2 rounded-lg text-[#A46469] hover:text-[#6B141A] hover:bg-[#F8EFEA]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM BUILDER COMPONENTS */}
      {activeTab === 'builder' && (
        <div className="space-y-5">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'כל הרכיבים' },
                  { id: 'box', label: 'קופסאות' },
                  { id: 'balloon', label: 'בלונים' },
                  { id: 'addon', label: 'תוספות ותכולה' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBuilderTypeFilter(f.id)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap ${
                    builderTypeFilter === f.id
                      ? 'bg-[#6B141A] text-[#FDF8F5]'
                      : 'bg-[#F8EFEA] text-[#6B141A]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setEditingComp({
                  name: '',
                  type: builderTypeFilter === 'all' ? 'addon' : builderTypeFilter,
                  price: 65,
                  image: LAYER_ASSETS.addonFerrero,
                  inStock: true,
                  layerPosition: 'front-right',
                })
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#6B141A] text-[#FDF8F5] text-xs sm:text-sm font-semibold hover:bg-[#821B22] whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-[#D4AF37]" />
              <span>הוספת רכיב חדש</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredComponents.map((comp) => {
              const typeLabel =
                comp.type === 'box' ? 'קופסה' : comp.type === 'balloon' ? 'בלון' : 'תוספת למארז';
              return (
                <div
                  key={comp.id}
                  className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/30 p-4 flex gap-3.5 items-center"
                >
                  <div className="w-16 h-16 rounded-xl bg-[#F8EFEA] border border-[#D4AF37]/25 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={comp.image}
                      alt={comp.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-semibold text-[#B68F20]">{typeLabel}</div>
                    <h3 className="text-sm font-bold text-[#6B141A] truncate">{comp.name}</h3>
                    <div className="text-sm font-bold text-[#6B141A] tabular-nums mt-0.5">
                      {formatIsraeliPrice(comp.price)}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => updateBuilderComponent({ ...comp, inStock: !comp.inStock })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          comp.inStock
                            ? 'bg-[#FDF8F5] border-[#D4AF37] text-[#6B141A]'
                            : 'bg-[#F8EFEA] border-[#E8A5B0] text-[#8D3A40]'
                        }`}
                      >
                        {comp.inStock ? 'זמין במלאי' : 'אזל מהמלאי'}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingComp(comp)}
                          aria-label={`עריכת ${comp.name}`}
                          className="p-2 rounded-lg text-[#6B141A] hover:bg-[#F8EFEA]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteBuilderComponent(comp.id);
                            showNotice('הרכיב הוסר');
                          }}
                          aria-label={`מחיקת ${comp.name}`}
                          className="p-2 rounded-lg text-[#A46469] hover:text-[#6B141A] hover:bg-[#F8EFEA]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SHIPPING & DELIVERY TIMES */}
      {activeTab === 'shipping' && (
        <div className="space-y-5 max-w-3xl">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/30 p-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#6B141A]">ניהול אפשרויות משלוח וזמני אספקה</h2>
              <p className="text-xs text-[#8D3A40]">
                ניתן לערוך שמות, מחירים וזמני אספקה (למשל שינוי מ-3 ימים ל-5 ימים בעומס)
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingShip({
                  name: '',
                  price: 35,
                  deliveryDaysText: 'אספקה של עד 3 ימי עסקים',
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#6B141A] text-[#FDF8F5] text-xs sm:text-sm font-semibold hover:bg-[#821B22] whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-[#D4AF37]" />
              <span>הוספת משלוח</span>
            </button>
          </div>

          <div className="space-y-3">
            {store.shippingOptions.map((opt) => (
              <div
                key={opt.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#D4AF37]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-base font-bold text-[#6B141A]">{opt.name}</h3>
                  <p className="text-sm text-[#8D3A40] mt-0.5">{opt.deliveryDaysText}</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <span className="text-base font-bold text-[#6B141A] tabular-nums">
                    {opt.price === 0 ? 'ללא עלות' : formatIsraeliPrice(opt.price)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingShip(opt)}
                      aria-label={`עריכת ${opt.name}`}
                      className="p-2 rounded-lg text-[#6B141A] hover:bg-[#F8EFEA]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteShippingOption(opt.id);
                        showNotice('אפשרות המשלוח נמחקה');
                      }}
                      aria-label={`מחיקת ${opt.name}`}
                      className="p-2 rounded-lg text-[#A46469] hover:text-[#6B141A] hover:bg-[#F8EFEA]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: LOGO, HERO BANNER & CONTACT SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-[#FFFFFF] rounded-3xl border border-[#D4AF37]/35 p-5 sm:p-8 max-w-2xl space-y-6"
        >
          {/* Logo Upload */}
          <div className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b border-[#F8EFEA]">
            <LogoMark logoUrl={logoUrlDraft} businessName={businessNameDraft} size="md" />
            <div className="flex-1 space-y-2 text-center sm:text-right">
              <h2 className="text-base font-bold text-[#6B141A]">תמונת הלוגו העגולה</h2>
              <p className="text-xs text-[#8D3A40]">
                מוצגת במסך הפתיחה ובפינה העליונה של סרגל הניווט
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[#F8EFEA] border border-[#D4AF37]/50 text-xs font-semibold text-[#6B141A] cursor-pointer hover:bg-[#F2E2DA]">
                  <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>העלאת קובץ לוגו</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageUpload(e.target.files?.[0], (url) => setLogoUrlDraft(url))
                    }
                  />
                </label>
                {logoUrlDraft !== PHOTO_ASSETS.logo && (
                  <button
                    type="button"
                    onClick={() => setLogoUrlDraft(PHOTO_ASSETS.logo)}
                    className="px-3 py-2 min-h-[38px] rounded-xl text-xs font-medium text-[#8D3A40] hover:bg-[#FDF8F5]"
                  >
                    שחזור לוגו ברירת מחדל
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B141A] mb-1">
              קישור לתמונת לוגו (או קובץ מועלה)
            </label>
            <input
              type="text"
              value={logoUrlDraft}
              onChange={(e) => setLogoUrlDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-xs text-[#6B141A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">שם העסק</label>
              <input
                type="text"
                value={businessNameDraft}
                onChange={(e) => setBusinessNameDraft(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                מספר וואטסאפ של העסק
              </label>
              <input
                type="text"
                value={whatsappDraft}
                onChange={(e) => setWhatsappDraft(e.target.value)}
                placeholder="058-7151809"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">סלוגן מותג</label>
              <input
                type="text"
                value={taglineDraft}
                onChange={(e) => setTaglineDraft(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                סיסמת כניסה לניהול
              </label>
              <input
                type="text"
                value={adminPassDraft}
                onChange={(e) => setAdminPassDraft(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF8F5] border border-[#E8A5B0]/60 text-sm text-[#6B141A]"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#FDF8F5] border border-[#D4AF37]/30 p-3.5 text-xs text-[#8D3A40]">
            גישה סודית לניהול: <span className="font-semibold text-[#6B141A]" dir="ltr">?admin=atara2026</span> או{' '}
            <span className="font-semibold text-[#6B141A]" dir="ltr">/admin-portal</span>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 min-h-[46px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm font-semibold hover:bg-[#821B22] transition-colors"
            >
              שמירת הגדרות
            </button>

            <button
              type="button"
              onClick={() => {
                resetStoreToDefaults();
                setLogoUrlDraft(PHOTO_ASSETS.logo);
                setWhatsappDraft('058-7151809');
                setBusinessNameDraft('עטרה בוטיק');
                setTaglineDraft('מארזים שמרגשים באמת');
                setAdminPassDraft('1234');
                showNotice('כל נתוני החנות שוחזרו לברירת המחדל');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8D3A40] hover:text-[#6B141A] py-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>איפוס נתוני חנות לברירת מחדל</span>
            </button>
          </div>
        </form>
      )}

      {/* Modal: Add/Edit Ready Package */}
      {editingPkg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#6B141A]/40 backdrop-blur-xs"
          onClick={() => setEditingPkg(null)}
        >
          <form
            onSubmit={handleSavePackage}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFFFF] w-full max-w-lg rounded-3xl border border-[#D4AF37]/60 p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-[0_24px_60px_-14px_rgba(107,20,26,0.28)]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#6B141A]">
                {editingPkg.id ? 'עריכת מארז מוכן' : 'הוספת מארז חדש'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="p-2 rounded-full hover:bg-[#F8EFEA] text-[#6B141A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">שם המארז *</label>
              <input
                type="text"
                required
                value={editingPkg.name || ''}
                onChange={(e) => setEditingPkg({ ...editingPkg, name: e.target.value })}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">תיאור קצר</label>
              <textarea
                rows={2}
                value={editingPkg.description || ''}
                onChange={(e) => setEditingPkg({ ...editingPkg, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] mb-1">מחיר (₪) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editingPkg.price ?? 0}
                  onChange={(e) => setEditingPkg({ ...editingPkg, price: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] mb-1">קטגוריה</label>
                <select
                  value={editingPkg.categoryId || 'anniversary'}
                  onChange={(e) =>
                    setEditingPkg({ ...editingPkg, categoryId: e.target.value as CategoryId })
                  }
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                תמונת המארז (קישור או העלאה מהמכשיר)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editingPkg.image || ''}
                  onChange={(e) => setEditingPkg({ ...editingPkg, image: e.target.value })}
                  placeholder="https://..."
                  className="flex-1 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-xs text-[#6B141A]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8EFEA] border border-[#D4AF37]/50 text-xs font-semibold text-[#6B141A] cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>העלאה</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageUpload(e.target.files?.[0], (url) =>
                        setEditingPkg({ ...editingPkg, image: url })
                      )
                    }
                  />
                </label>
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={editingPkg.inStock ?? true}
                onChange={(e) => setEditingPkg({ ...editingPkg, inStock: e.target.checked })}
                className="w-4 h-4 accent-[#6B141A]"
              />
              <span className="text-sm font-medium text-[#6B141A]">המארז זמין במלאי</span>
            </label>

            <div className="pt-2 flex gap-2.5">
              <button
                type="submit"
                className="flex-1 py-3 min-h-[46px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm font-semibold hover:bg-[#821B22]"
              >
                שמירה
              </button>
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="px-5 py-3 min-h-[46px] rounded-2xl bg-[#F8EFEA] text-[#6B141A] text-sm font-medium"
              >
                ביטול
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add/Edit Builder Component */}
      {editingComp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#6B141A]/40 backdrop-blur-xs"
          onClick={() => setEditingComp(null)}
        >
          <form
            onSubmit={handleSaveComponent}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFFFF] w-full max-w-lg rounded-3xl border border-[#D4AF37]/60 p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-[0_24px_60px_-14px_rgba(107,20,26,0.28)]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#6B141A]">
                {editingComp.id ? 'עריכת רכיב הרכבה' : 'הוספת רכיב להרכבה אישית'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingComp(null)}
                className="p-2 rounded-full hover:bg-[#F8EFEA] text-[#6B141A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">שם הרכיב *</label>
              <input
                type="text"
                required
                value={editingComp.name || ''}
                onChange={(e) => setEditingComp({ ...editingComp, name: e.target.value })}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] mb-1">קטגוריית הרכבה</label>
                <select
                  value={editingComp.type || 'addon'}
                  onChange={(e) =>
                    setEditingComp({
                      ...editingComp,
                      type: e.target.value as BuilderComponentType,
                    })
                  }
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A]"
                >
                  <option value="box">קופסה</option>
                  <option value="balloon">בלון</option>
                  <option value="addon">תוספת למארז</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B141A] mb-1">מחיר (₪) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editingComp.price ?? 0}
                  onChange={(e) =>
                    setEditingComp({ ...editingComp, price: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                תמונה ללא רקע לתצוגה המקדימה (קישור או העלאה)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editingComp.image || ''}
                  onChange={(e) => setEditingComp({ ...editingComp, image: e.target.value })}
                  className="flex-1 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-xs text-[#6B141A]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8EFEA] border border-[#D4AF37]/50 text-xs font-semibold text-[#6B141A] cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>העלאה</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageUpload(e.target.files?.[0], (url) =>
                        setEditingComp({ ...editingComp, image: url })
                      )
                    }
                  />
                </label>
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={editingComp.inStock ?? true}
                onChange={(e) => setEditingComp({ ...editingComp, inStock: e.target.checked })}
                className="w-4 h-4 accent-[#6B141A]"
              />
              <span className="text-sm font-medium text-[#6B141A]">זמין במלאי</span>
            </label>

            <div className="pt-2 flex gap-2.5">
              <button
                type="submit"
                className="flex-1 py-3 min-h-[46px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm font-semibold hover:bg-[#821B22]"
              >
                שמירה
              </button>
              <button
                type="button"
                onClick={() => setEditingComp(null)}
                className="px-5 py-3 min-h-[46px] rounded-2xl bg-[#F8EFEA] text-[#6B141A] text-sm font-medium"
              >
                ביטול
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add/Edit Shipping Option */}
      {editingShip && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#6B141A]/40 backdrop-blur-xs"
          onClick={() => setEditingShip(null)}
        >
          <form
            onSubmit={handleSaveShipping}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFFFF] w-full max-w-md rounded-3xl border border-[#D4AF37]/60 p-6 space-y-4 shadow-[0_24px_60px_-14px_rgba(107,20,26,0.28)]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#6B141A]">
                {editingShip.id ? 'עריכת אפשרות משלוח' : 'הוספת אפשרות משלוח'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingShip(null)}
                className="p-2 rounded-full hover:bg-[#F8EFEA] text-[#6B141A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">שם המשלוח *</label>
              <input
                type="text"
                required
                value={editingShip.name || ''}
                onChange={(e) => setEditingShip({ ...editingShip, name: e.target.value })}
                placeholder="לדוגמה: משלוח רגיל עם שליח עד הבית"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">עלות (₪) *</label>
              <input
                type="number"
                required
                min={0}
                value={editingShip.price ?? 0}
                onChange={(e) => setEditingShip({ ...editingShip, price: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B141A] mb-1">
                זמן אספקה מוצג ללקוח *
              </label>
              <input
                type="text"
                required
                value={editingShip.deliveryDaysText || ''}
                onChange={(e) =>
                  setEditingShip({ ...editingShip, deliveryDaysText: e.target.value })
                }
                placeholder="לדוגמה: אספקה של עד 5 ימי עסקים"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#FDF8F5] border border-[#D4AF37]/50 text-sm text-[#6B141A]"
              />
            </div>

            <div className="pt-2 flex gap-2.5">
              <button
                type="submit"
                className="flex-1 py-3 min-h-[46px] rounded-2xl bg-[#6B141A] text-[#FDF8F5] text-sm font-semibold hover:bg-[#821B22]"
              >
                שמירה
              </button>
              <button
                type="button"
                onClick={() => setEditingShip(null)}
                className="px-5 py-3 min-h-[46px] rounded-2xl bg-[#F8EFEA] text-[#6B141A] text-sm font-medium"
              >
                ביטול
              </button>
            </div>
          </form>
        </div>
      )}
        </>
      )}
    </div>
  );
};
