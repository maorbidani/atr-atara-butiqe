import React, { useEffect, useState } from 'react';
import { LogoMark } from './LogoMark';

interface SplashScreenProps {
  logoUrl?: string;
  businessName: string;
  tagline: string;
  onComplete: () => void;
}

const BOKEH_ORBS = [
  { top: '12%', right: '14%', size: 96, delay: '0s', opacity: 0.45 },
  { top: '24%', left: '16%', size: 128, delay: '0.7s', opacity: 0.35 },
  { top: '65%', right: '18%', size: 110, delay: '1.1s', opacity: 0.4 },
  { top: '72%', left: '12%', size: 84, delay: '0.4s', opacity: 0.5 },
  { top: '42%', right: '6%', size: 64, delay: '1.5s', opacity: 0.38 },
  { top: '48%', left: '8%', size: 72, delay: '0.9s', opacity: 0.42 },
  { top: '16%', left: '44%', size: 54, delay: '1.3s', opacity: 0.35 },
  { top: '82%', right: '42%', size: 68, delay: '0.2s', opacity: 0.4 },
];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  logoUrl,
  businessName,
  tagline,
  onComplete,
}) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 2600);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 3050);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FDF8F5] dark:bg-[#1F080A] transition-opacity duration-500 ease-out overflow-hidden ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Atara Boutique Splash"
    >
      {/* Golden Bokeh Light Effects */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {BOKEH_ORBS.map((orb, idx) => (
          <div
            key={idx}
            className="absolute rounded-full animate-bokeh"
            style={{
              top: orb.top,
              right: orb.right,
              left: orb.left,
              width: `${orb.size}px`,
              height: `${orb.size}px`,
              animationDelay: orb.delay,
              background:
                idx % 2 === 0
                  ? `radial-gradient(circle, rgba(212,175,55,${orb.opacity}) 0%, rgba(212,175,55,0.08) 60%, transparent 100%)`
                  : `radial-gradient(circle, rgba(232,165,176,${orb.opacity}) 0%, rgba(232,165,176,0.06) 60%, transparent 100%)`,
              filter: 'blur(2px)',
            }}
          />
        ))}
      </div>

      {/* Centered Circular Floating Logo */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="animate-float-pulse">
          <LogoMark logoUrl={logoUrl} businessName={businessName} size="lg" />
        </div>

        <p className="mt-7 font-serif-luxury text-xl sm:text-2xl text-[#6B141A] dark:text-[#FDF8F5] tracking-wide">
          {tagline}
        </p>

        <div className="mt-4 w-24 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
      </div>
    </div>
  );
};
