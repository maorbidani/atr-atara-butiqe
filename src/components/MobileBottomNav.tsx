import React from 'react';
import { Store, Wand2, ShoppingBag } from 'lucide-react';
import { ActiveView } from './Header';

interface MobileBottomNavProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  cartCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  onNavigate,
  cartCount,
}) => {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#D4AF37]/35 shadow-[0_-6px_24px_-8px_rgba(107,20,26,0.12)]"
      aria-label="ניווט מהיר במובייל"
    >
      <div className="grid grid-cols-3 h-14 items-center">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
            activeView === 'home' ? 'text-[#6B141A] font-semibold' : 'text-[#9D5B60]'
          }`}
        >
          <Store
            className={`w-5 h-5 ${activeView === 'home' ? 'text-[#D4AF37]' : 'text-[#9D5B60]'}`}
          />
          <span className="text-[11px] mt-0.5 whitespace-nowrap">קטלוג</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('builder')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
            activeView === 'builder' ? 'text-[#6B141A] font-semibold' : 'text-[#9D5B60]'
          }`}
        >
          <Wand2
            className={`w-5 h-5 ${activeView === 'builder' ? 'text-[#D4AF37]' : 'text-[#9D5B60]'}`}
          />
          <span className="text-[11px] mt-0.5 whitespace-nowrap">הרכבה אישית</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cart')}
          className={`relative flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
            activeView === 'cart' ? 'text-[#6B141A] font-semibold' : 'text-[#9D5B60]'
          }`}
        >
          <div className="relative">
            <ShoppingBag
              className={`w-5 h-5 ${activeView === 'cart' ? 'text-[#D4AF37]' : 'text-[#9D5B60]'}`}
            />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -left-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#6B141A] text-[#FDF8F5] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[11px] mt-0.5 whitespace-nowrap">סל קניות</span>
        </button>
      </div>
    </nav>
  );
};
