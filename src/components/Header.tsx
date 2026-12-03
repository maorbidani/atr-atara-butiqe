import React from 'react';
import { ShoppingCart } from 'lucide-react';
import { LogoMark } from './LogoMark';

export type ActiveView = 'home' | 'builder' | 'cart' | 'admin';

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
  return (
    <header className="sticky top-0 z-30 bg-[#FDF8F5]/94 backdrop-blur-md border-b border-[#D4AF37]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1 (Right in RTL): Circular Logo + Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-xl px-1"
        >
          <LogoMark logoUrl={logoUrl} businessName={businessName} size="sm" />
          <span className="font-serif-luxury text-xl md:text-2xl font-bold text-[#6B141A]">
            {businessName}
          </span>
        </button>

        {/* Zone 2 (Center): Clean single-line text navigation links */}
        <nav
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#8D3A40]"
          aria-label="ניווט ראשי"
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === 'home'
                ? 'text-[#6B141A] border-[#D4AF37] font-semibold'
                : 'border-transparent hover:text-[#6B141A] hover:border-[#E8A5B0]'
            }`}
          >
            קטלוג מארזים
          </button>
          <button
            type="button"
            onClick={() => onNavigate('builder')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === 'builder'
                ? 'text-[#6B141A] border-[#D4AF37] font-semibold'
                : 'border-transparent hover:text-[#6B141A] hover:border-[#E8A5B0]'
            }`}
          >
            הרכבה אישית
          </button>
        </nav>

        {/* Zone 3 (Left in RTL): Burgundy & Gold Shopping Cart Icon with Circular Count Badge */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('cart')}
            aria-label={`סל קניות (${cartCount} פריטים)`}
            className={`relative w-11 h-11 rounded-full flex items-center justify-center border-2 transition-all shadow-[0_6px_16px_-6px_rgba(107,20,26,0.22)] ${
              activeView === 'cart'
                ? 'bg-[#6B141A] border-[#D4AF37] text-[#D4AF37]'
                : 'bg-[#FFFFFF] border-[#D4AF37] text-[#6B141A] hover:bg-[#F8EFEA]'
            }`}
          >
            <ShoppingCart className="w-5 h-5" />
            <span
              className={`absolute -top-1.5 -left-1.5 min-w-[20px] h-[20px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums border border-[#D4AF37] shadow-xs ${
                activeView === 'cart'
                  ? 'bg-[#D4AF37] text-[#6B141A]'
                  : 'bg-[#6B141A] text-[#FDF8F5]'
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
