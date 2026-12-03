import React, { useEffect, useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { PreferencesProvider, usePreferences } from './context/PreferencesContext';
import { SplashScreen } from './components/SplashScreen';
import { Header, ActiveView } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomeCatalog } from './components/HomeCatalog';
import { CustomBuilder } from './components/CustomBuilder';
import { CartCheckout } from './components/CartCheckout';
import { CustomerPersonalArea, PersonalOrdersSection } from './components/CustomerPersonalArea';
import { CustomerAuthModal } from './components/CustomerAuthModal';
import {
  DeliveryConfirmModal,
  DeliveryConfirmTarget,
} from './components/DeliveryConfirmModal';
import { AdminPanel } from './components/AdminPanel';
import { buildWhatsappUrl } from './utils/formatters';
import { OrderRecord } from './types/store';

function isSecretAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname.replace(/\/+$/, '');
  return params.get('admin') === 'atara2026' || path === '/admin-portal';
}

function getConfirmDeliveryFromUrl(): DeliveryConfirmTarget | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const confirmOrder = params.get('confirmDelivery');
  if (!confirmOrder || !confirmOrder.trim()) return null;
  const token = params.get('token')?.trim() || undefined;
  return {
    orderIdOrNumber: confirmOrder.trim(),
    token,
  };
}

const StorefrontShell: React.FC = () => {
  const { store, cartCount } = useStore();
  const { lang, t } = usePreferences();
  const [initialAdminRoute] = useState<boolean>(() => isSecretAdminRoute());
  const [deliveryConfirmTarget, setDeliveryConfirmTarget] =
    useState<DeliveryConfirmTarget | null>(() => getConfirmDeliveryFromUrl());
  const [showSplash, setShowSplash] = useState<boolean>(
    () => !initialAdminRoute && !getConfirmDeliveryFromUrl()
  );
  const [activeView, setActiveView] = useState<ActiveView>(() =>
    initialAdminRoute ? 'admin' : 'home'
  );
  const [personalSection, setPersonalSection] =
    useState<PersonalOrdersSection>('active');
  const [recentlyCompletedOrderId, setRecentlyCompletedOrderId] = useState<string | null>(
    null
  );

  useEffect(() => {
    const handlePopState = () => {
      const smsTarget = getConfirmDeliveryFromUrl();
      if (smsTarget) {
        setDeliveryConfirmTarget(smsTarget);
        setShowSplash(false);
      }

      if (isSecretAdminRoute()) {
        setActiveView('admin');
        setShowSplash(false);
      } else {
        setActiveView((prev) => (prev === 'admin' ? 'home' : prev));
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const clearConfirmDeliveryParams = () => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.has('confirmDelivery') || params.has('token')) {
      params.delete('confirmDelivery');
      params.delete('token');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }
  };

  const navigate = (view: ActiveView) => {
    if (view !== 'admin' && isSecretAdminRoute()) {
      window.history.replaceState({}, '', '/');
    }
    if (view !== 'account') {
      setRecentlyCompletedOrderId(null);
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseDeliveryConfirm = () => {
    setDeliveryConfirmTarget(null);
    clearConfirmDeliveryParams();
  };

  const handleDeliveryConfirmedNavigate = (confirmedOrder: OrderRecord) => {
    setDeliveryConfirmTarget(null);
    clearConfirmDeliveryParams();
    setRecentlyCompletedOrderId(confirmedOrder.id);
    setPersonalSection('completed');
    setActiveView('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayBusinessName = lang === 'en' ? 'Atara Boutique' : store.settings.businessName;
  const displayTagline = lang === 'en' ? t.defaultTagline : store.settings.tagline;

  const floatingWhatsappUrl = buildWhatsappUrl(
    store.settings.whatsappNumber,
    lang === 'en'
      ? 'Hi Atara Boutique, I would love advice regarding a luxury custom gift box'
      : 'היי עטרה, אשמח להתייעץ לגבי מארז מתנה מעוצב'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FDF8F5] dark:bg-[#1F080A] text-[#6B141A] dark:text-[#FDF8F5] transition-colors">
      {showSplash && (
        <SplashScreen
          logoUrl={store.settings.logoUrl}
          businessName={displayBusinessName}
          tagline={displayTagline}
          onComplete={() => setShowSplash(false)}
        />
      )}

      <Header
        businessName={store.settings.businessName}
        logoUrl={store.settings.logoUrl}
        activeView={activeView}
        onNavigate={navigate}
        cartCount={cartCount}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeCatalog
            onOpenBuilder={() => navigate('builder')}
            onGoToCart={() => navigate('cart')}
          />
        )}
        {activeView === 'builder' && (
          <CustomBuilder onAddedToCart={() => navigate('cart')} />
        )}
        {activeView === 'cart' && (
          <CartCheckout
            onBackToCatalog={() => navigate('home')}
            onGoToBuilder={() => navigate('builder')}
            onGoToAccount={() => {
              setPersonalSection('active');
              navigate('account');
            }}
          />
        )}
        {activeView === 'account' && (
          <CustomerPersonalArea
            onGoToCatalog={() => navigate('home')}
            ordersSection={personalSection}
            onChangeOrdersSection={(sec) => {
              setPersonalSection(sec);
              if (sec === 'active') setRecentlyCompletedOrderId(null);
            }}
            recentlyCompletedOrderId={recentlyCompletedOrderId}
            onOpenSmsConfirm={(target) => setDeliveryConfirmTarget(target)}
          />
        )}
        {activeView === 'admin' && (
          <AdminPanel
            onExitAdmin={() => navigate('home')}
            onOpenSmsConfirm={(target) => setDeliveryConfirmTarget(target)}
          />
        )}
      </main>

      {/* Customer SMS Login Modal */}
      <CustomerAuthModal />

      {/* Customer SMS Delivery Confirmation Link Modal */}
      <DeliveryConfirmModal
        target={deliveryConfirmTarget}
        onClose={handleCloseDeliveryConfirm}
        onConfirmedGoToCompletedArchive={handleDeliveryConfirmedNavigate}
      />

      {/* Clean Boutique Footer (Zero Admin Entry, Zero Phone Text) */}
      <footer className="bg-[#F8EFEA] dark:bg-[#2D0C10] border-t border-[#D4AF37]/30 py-7 pb-24 md:pb-8 mt-auto transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-[#8D3A40] dark:text-[#E8D5D7]">
          <div className="text-center sm:text-start">
            <span className="font-serif-luxury font-bold text-[#6B141A] dark:text-[#FDF8F5] text-base">
              {displayBusinessName}
            </span>
            <span className="mx-2 text-[#D4AF37]">·</span>
            <span>{displayTagline}</span>
          </div>

          <div className="text-xs text-[#A46469] dark:text-[#CFA8AC]">
            © {new Date().getFullYear()} {displayBusinessName} · {t.footerRights}
          </div>
        </div>
      </footer>

      {/* Fixed Luxury Floating WhatsApp Button across all storefront pages */}
      {activeView !== 'admin' && (
        <a
          href={floatingWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.whatsappTooltip}
          title={t.whatsappTooltip}
          className="fixed bottom-20 md:bottom-6 left-4 sm:left-6 z-40 w-14 h-14 rounded-full bg-[#6B141A] dark:bg-[#2D0C10] border-2 border-[#D4AF37] text-[#FDF8F5] flex items-center justify-center shadow-[0_14px_30px_-6px_rgba(107,20,26,0.45)] hover:scale-105 hover:bg-[#821B22] dark:hover:bg-[#3A1116] active:scale-95 transition-all"
        >
          <svg
            viewBox="0 0 32 32"
            className="w-7 h-7 fill-[#D4AF37]"
            aria-hidden="true"
          >
            <path d="M16.01 3.2C8.95 3.2 3.2 8.94 3.2 16c0 2.25.59 4.45 1.71 6.39L3.1 29l6.78-1.78A12.74 12.74 0 0 0 16 28.8h.01c7.06 0 12.8-5.74 12.8-12.8S23.07 3.2 16.01 3.2zm7.46 18.08c-.31.88-1.82 1.69-2.53 1.79-.66.1-1.49.14-2.4-.15-.55-.18-1.26-.41-2.16-.8-3.8-1.64-6.28-5.48-6.47-5.73-.19-.25-1.54-2.05-1.54-3.91s.98-2.77 1.32-3.15c.34-.38.75-.48 1-.48.25 0 .5 0 .72.01.23.01.54-.09.85.65.31.76 1.07 2.61 1.16 2.8.09.19.16.41.03.66-.13.25-.19.41-.38.63-.19.22-.4.49-.57.66-.19.19-.39.39-.17.77.22.38.99 1.63 2.12 2.64 1.46 1.3 2.69 1.71 3.07 1.9.38.19.6.16.82-.1.22-.25.95-1.11 1.2-1.49.25-.38.51-.31.85-.19.34.13 2.2 1.04 2.58 1.23.38.19.63.28.72.44.1.16.1.92-.21 1.8z" />
          </svg>
        </a>
      )}

      {activeView !== 'admin' && (
        <MobileBottomNav
          activeView={activeView}
          onNavigate={navigate}
          cartCount={cartCount}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <PreferencesProvider>
      <StoreProvider>
        <StorefrontShell />
      </StoreProvider>
    </PreferencesProvider>
  );
}
