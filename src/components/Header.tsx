import React from 'react';
import { ShoppingCart, User, Moon, Sun, Globe } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { usePreferences } from '../context/PreferencesContext';

export type ActiveView = 'home' | 'builder' | 'cart' | 'account' | 'admin';

interface HeaderProps {
  businessName: string;
  logoUrl?: string;
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  cartCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  businessName,
  logoUrl,
  activeView,
  onNavigate,
  cartCount,
}) => {
  const {
    lang,
    t,
    toggleLanguage,
    isDark,
    toggleTheme,
    isLoggedIn,
    openAuthModal,
  } = usePreferences();

  const handleAccountClick = () => {
    if (isLoggedIn) {
      onNavigate('account');
    } else {
      openAuthModal(() => onNavigate('account'));
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FDF8F5]/94 dark:bg-[#1F080A]/94 backdrop-blur-md border-b border-[#D4AF37]/35 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 md:gap-8">
        {/* Zone 1: Circular Logo + Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-xl px-1"
        >
          <LogoMark logoUrl={logoUrl} businessName={businessName} size="sm" />
          <span className="font-serif-luxury text-lg sm:text-xl md:text-2xl font-bold text-[#6B141A] dark:text-[#FDF8F5]">
            {lang === 'en' ? 'Atara Boutique' : businessName}
          </span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#8D3A40] dark:text-[#E8D5D7]"
          aria-label={t.navCatalog}
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === 'home'
                ? 'text-[#6B141A] dark:text-[#FDF8F5] border-[#D4AF37] font-semibold'
                : 'border-transparent hover:text-[#6B141A] dark:hover:text-[#FDF8F5] hover:border-[#E8A5B0]'
            }`}
          >
            {t.navCatalog}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('builder')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === 'builder'
                ? 'text-[#6B141A] dark:text-[#FDF8F5] border-[#D4AF37] font-semibold'
                : 'border-transparent hover:text-[#6B141A] dark:hover:text-[#FDF8F5] hover:border-[#E8A5B0]'
            }`}
          >
            {t.navBuilder}
          </button>
          <button
            type="button"
            onClick={handleAccountClick}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === 'account'
                ? 'text-[#6B141A] dark:text-[#FDF8F5] border-[#D4AF37] font-semibold'
                : 'border-transparent hover:text-[#6B141A] dark:hover:text-[#FDF8F5] hover:border-[#E8A5B0]'
            }`}
          >
            {isLoggedIn ? t.navAccount : t.navLogin}
          </button>
        </nav>

        {/* Zone 3: Language Switch + Light/Dark Toggle + Account Icon + Cart Icon */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Language Switch Button */}
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t.langSwitchAria}
            title={t.langSwitchAria}
            className="inline-flex items-center gap-1 px-2.5 h-9 sm:h-10 rounded-full bg-[#FFFFFF] dark:bg-[#2D0C10] border border-[#D4AF37]/60 text-xs font-bold text-[#6B141A] dark:text-[#FDF8F5] hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116] transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t.langSwitchLabel}</span>
          </button>

          {/* Day / Night Mode Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? t.toggleThemeToLight : t.toggleThemeToDark}
            title={isDark ? t.toggleThemeToLight : t.toggleThemeToDark}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FFFFFF] dark:bg-[#2D0C10] border border-[#D4AF37]/60 flex items-center justify-center text-[#6B141A] dark:text-[#D4AF37] hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116] transition-colors shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4 text-[#D4AF37]" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Customer Account / Login Button */}
          <button
            type="button"
            onClick={handleAccountClick}
            aria-label={isLoggedIn ? t.navAccount : t.navLogin}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 h-9 sm:h-10 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'account' || isLoggedIn
                ? 'bg-[#6B141A] dark:bg-[#D4AF37] border-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A]'
                : 'bg-[#FFFFFF] dark:bg-[#2D0C10] border-[#D4AF37]/60 text-[#6B141A] dark:text-[#FDF8F5] hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116]'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isLoggedIn ? t.navAccount : t.navLogin}
            </span>
          </button>

          {/* Shopping Cart Button with Circular Count Badge */}
          <button
            type="button"
            onClick={() => onNavigate('cart')}
            aria-label={`${t.navCart} (${cartCount})`}
            className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border-2 transition-all shadow-[0_6px_16px_-6px_rgba(107,20,26,0.22)] shrink-0 ${
              activeView === 'cart'
                ? 'bg-[#6B141A] border-[#D4AF37] text-[#D4AF37]'
                : 'bg-[#FFFFFF] dark:bg-[#2D0C10] border-[#D4AF37] text-[#6B141A] dark:text-[#FDF8F5] hover:bg-[#F8EFEA] dark:hover:bg-[#3A1116]'
            }`}
          >
            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
            <span
              className={`absolute -top-1.5 -left-1.5 min-w-[20px] h-[20px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums border border-[#D4AF37] shadow-xs ${
                activeView === 'cart'
                  ? 'bg-[#D4AF37] text-[#6B141A]'
                  : 'bg-[#6B141A] dark:bg-[#D4AF37] text-[#FDF8F5] dark:text-[#1F080A]'
              }`}
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
