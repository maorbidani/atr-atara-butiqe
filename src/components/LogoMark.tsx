import React, { useEffect, useState } from 'react';

interface LogoMarkProps {
  logoUrl?: string;
  businessName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LogoMark: React.FC<LogoMarkProps> = ({
  logoUrl,
  businessName,
  size = 'lg',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  const dimensions =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'md'
        ? 'w-20 h-20'
        : 'w-44 h-44 sm:w-52 sm:h-52';

  const showCustomImage = Boolean(logoUrl && logoUrl.trim().length > 0 && !imgError);

  return (
    <div
      className={`relative rounded-full flex items-center justify-center overflow-hidden bg-[#FFFFFF] border-2 border-[#D4AF37] shadow-[0_14px_40px_-8px_rgba(212,175,55,0.35)] ${dimensions} ${className}`}
    >
      {showCustomImage ? (
        <img
          src={logoUrl}
          alt={businessName}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#FFFFFF] via-[#FDF8F5] to-[#F8EFEA] p-3 text-center relative">
          {/* Ornate inner gold ring */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="#D4AF37"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <circle
              cx="100"
              cy="100"
              r="82"
              fill="none"
              stroke="#E8A5B0"
              strokeWidth="0.9"
            />
            {/* Top decorative botanical crown */}
            <path
              d="M78 36 C86 24 94 24 100 18 C106 24 114 24 122 36 C113 38 106 34 100 29 C94 34 87 38 78 36 Z"
              fill="#D4AF37"
              opacity="0.85"
            />
            <path
              d="M74 166 Q100 178 126 166"
              fill="none"
              stroke="#D4AF37"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>

          {size === 'sm' ? (
            <span className="font-serif-luxury text-lg font-bold text-[#6B141A] leading-none">
              ע
            </span>
          ) : (
            <div className="relative z-10 flex flex-col items-center">
              <span className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#6B141A] tracking-tight leading-tight">
                {businessName}
              </span>
              <span className="mt-1 text-[10px] sm:text-xs font-medium text-[#B68F20] tracking-wide">
                מארזים שמרגשים באמת
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
