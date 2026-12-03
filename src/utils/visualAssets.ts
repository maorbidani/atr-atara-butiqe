function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export interface OpenBoxLayerPair {
  back: string;
  front: string;
}

export const OPEN_BOX_LAYERS: Record<string, OpenBoxLayerPair> = {
  'box-cream': {
    back: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
        <defs>
          <linearGradient id="cInt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E7D3C6"/>
            <stop offset="100%" stop-color="#C9AF9E"/>
          </linearGradient>
        </defs>
        <ellipse cx="160" cy="236" rx="118" ry="18" fill="#6B141A" fill-opacity="0.11"/>
        <!-- Back interior rim of open box -->
        <ellipse cx="160" cy="118" rx="106" ry="26" fill="url(#cInt)" stroke="#D4AF37" stroke-width="1.6"/>
        <!-- Soft tissue paper lining inside open box -->
        <path d="M68 118 Q84 82 112 104 Q138 78 164 102 Q194 76 220 104 Q242 84 252 118 Z" fill="#FFFDF9" stroke="#E8D8CE" stroke-width="1"/>
        <path d="M84 120 Q114 94 144 114 Q174 90 204 114 Q224 98 240 120 Z" fill="#F8EFEA" opacity="0.9"/>
      </svg>
    `),
    front: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
        <defs>
          <linearGradient id="cFrontBody" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stop-color="#FFFDF9"/>
            <stop offset="55%" stop-color="#F8EFEA"/>
            <stop offset="100%" stop-color="#E7D4C9"/>
          </linearGradient>
          <linearGradient id="cRibbon" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#C99F2C"/>
            <stop offset="45%" stop-color="#F6DF90"/>
            <stop offset="100%" stop-color="#B98E1D"/>
          </linearGradient>
        </defs>
        <!-- Front wall masking lower portion of items inside -->
        <path d="M54 118 C54 136 266 136 266 118 L258 214 C258 234 62 234 62 214 Z" fill="url(#cFrontBody)" stroke="#D4AF37" stroke-width="1.6"/>
        <!-- Horizontal satin ribbon around front body -->
        <path d="M57 148 C57 166 263 166 263 148 L261 174 C261 192 59 192 59 174 Z" fill="url(#cRibbon)" opacity="0.94"/>
        <!-- Vertical ribbon accent -->
        <path d="M142 132 L142 228 L178 228 L178 132 Z" fill="url(#cRibbon)" opacity="0.9"/>
        <!-- Front satin bow -->
        <path d="M160 158 C134 132 98 140 108 162 C116 178 148 168 160 158 Z" fill="#E9C767" stroke="#B68F20" stroke-width="1.2"/>
        <path d="M160 158 C186 132 222 140 212 162 C204 178 172 168 160 158 Z" fill="#F6DF90" stroke="#B68F20" stroke-width="1.2"/>
        <path d="M153 164 L132 204 L147 206 L160 168 Z" fill="#D4AF37"/>
        <path d="M167 164 L188 204 L173 206 L160 168 Z" fill="#E9C767"/>
        <circle cx="160" cy="159" r="9" fill="#D4AF37" stroke="#A67E15" stroke-width="1.3"/>
        <text x="160" y="213" text-anchor="middle" font-family="serif" font-size="13" fill="#6B141A" letter-spacing="2">ATARA</text>
      </svg>
    `),
  },

  'box-pink': {
    back: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
        <defs>
          <linearGradient id="pInt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E79AA7"/>
            <stop offset="100%" stop-color="#C97383"/>
          </linearGradient>
        </defs>
        <ellipse cx="160" cy="236" rx="118" ry="18" fill="#6B141A" fill-opacity="0.12"/>
        <ellipse cx="160" cy="118" rx="106" ry="26" fill="url(#pInt)" stroke="#D4AF37" stroke-width="1.6"/>
        <path d="M68 118 Q84 82 112 104 Q138 78 164 102 Q194 76 220 104 Q242 84 252 118 Z" fill="#FFF8FA" stroke="#F4C7D0" stroke-width="1"/>
        <path d="M84 120 Q114 94 144 114 Q174 90 204 114 Q224 98 240 120 Z" fill="#FCE5EA" opacity="0.9"/>
      </svg>
    `),
    front: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
        <defs>
          <linearGradient id="pFrontBody" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stop-color="#FAD4DC"/>
            <stop offset="55%" stop-color="#E8A5B0"/>
            <stop offset="100%" stop-color="#D48493"/>
          </linearGradient>
          <linearGradient id="pRibbon" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#C99F2C"/>
            <stop offset="45%" stop-color="#F6DF90"/>
            <stop offset="100%" stop-color="#B98E1D"/>
          </linearGradient>
        </defs>
        <path d="M54 118 C54 136 266 136 266 118 L258 214 C258 234 62 234 62 214 Z" fill="url(#pFrontBody)" stroke="#D4AF37" stroke-width="1.6"/>
        <path d="M57 148 C57 166 263 166 263 148 L261 174 C261 192 59 192 59 174 Z" fill="url(#pRibbon)" opacity="0.94"/>
        <path d="M142 132 L142 228 L178 228 L178 132 Z" fill="url(#pRibbon)" opacity="0.9"/>
        <path d="M160 158 C134 132 98 140 108 162 C116 178 148 168 160 158 Z" fill="#E9C767" stroke="#B68F20" stroke-width="1.2"/>
        <path d="M160 158 C186 132 222 140 212 162 C204 178 172 168 160 158 Z" fill="#F6DF90" stroke="#B68F20" stroke-width="1.2"/>
        <path d="M153 164 L132 204 L147 206 L160 168 Z" fill="#D4AF37"/>
        <path d="M167 164 L188 204 L173 206 L160 168 Z" fill="#E9C767"/>
        <circle cx="160" cy="159" r="9" fill="#D4AF37" stroke="#A67E15" stroke-width="1.3"/>
        <text x="160" y="213" text-anchor="middle" font-family="serif" font-size="13" fill="#6B141A" letter-spacing="2">ATARA</text>
      </svg>
    `),
  },

  'box-burgundy': {
    back: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
        <defs>
          <linearGradient id="bInt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#8A1E26"/>
            <stop offset="100%" stop-color="#4A0A0F"/>
          </linearGradient>
        </defs>
        <ellipse cx="160" cy="236" rx="118" ry="18" fill="#6B141A" fill-opacity="0.16"/>
        <ellipse cx="160" cy="118" rx="106" ry="26" fill="url(#bInt)" stroke="#D4AF37" stroke-width="1.7"/>
        <path d="M68 118 Q84 82 112 104 Q138 78 164 102 Q194 76 220 104 Q242 84 252 118 Z" fill="#FDF8F5" stroke="#E7C9C0" stroke-width="1"/>
        <path d="M84 120 Q114 94 144 114 Q174 90 204 114 Q224 98 240 120 Z" fill="#F8EFEA" opacity="0.92"/>
      </svg>
    `),
    front: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
        <defs>
          <linearGradient id="bFrontBody" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stop-color="#8E1F27"/>
            <stop offset="55%" stop-color="#6B141A"/>
            <stop offset="100%" stop-color="#4B0B10"/>
          </linearGradient>
          <linearGradient id="bRibbon" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#C99F2C"/>
            <stop offset="45%" stop-color="#F7E39D"/>
            <stop offset="100%" stop-color="#B98E1D"/>
          </linearGradient>
        </defs>
        <path d="M54 118 C54 136 266 136 266 118 L258 214 C258 234 62 234 62 214 Z" fill="url(#bFrontBody)" stroke="#D4AF37" stroke-width="1.7"/>
        <path d="M57 148 C57 166 263 166 263 148 L261 174 C261 192 59 192 59 174 Z" fill="url(#bRibbon)" opacity="0.96"/>
        <path d="M142 132 L142 228 L178 228 L178 132 Z" fill="url(#bRibbon)" opacity="0.92"/>
        <path d="M160 158 C134 132 98 140 108 162 C116 178 148 168 160 158 Z" fill="#E9C767" stroke="#B68F20" stroke-width="1.2"/>
        <path d="M160 158 C186 132 222 140 212 162 C204 178 172 168 160 158 Z" fill="#F6DF90" stroke="#B68F20" stroke-width="1.2"/>
        <path d="M153 164 L132 204 L147 206 L160 168 Z" fill="#D4AF37"/>
        <path d="M167 164 L188 204 L173 206 L160 168 Z" fill="#E9C767"/>
        <circle cx="160" cy="159" r="9" fill="#D4AF37" stroke="#A67E15" stroke-width="1.3"/>
        <text x="160" y="213" text-anchor="middle" font-family="serif" font-size="13" fill="#F5DE93" letter-spacing="2">ATARA</text>
      </svg>
    `),
  },
};

export const LAYER_ASSETS = {
  boxCream: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
      <defs>
        <linearGradient id="creamBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFDF9"/>
          <stop offset="55%" stop-color="#F8EFEA"/>
          <stop offset="100%" stop-color="#EAD8CE"/>
        </linearGradient>
        <linearGradient id="creamLid" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="50%" stop-color="#FDF8F5"/>
          <stop offset="100%" stop-color="#EFE0D7"/>
        </linearGradient>
        <linearGradient id="goldBand" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#C89F2B"/>
          <stop offset="45%" stop-color="#F4DB85"/>
          <stop offset="100%" stop-color="#B98E1D"/>
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="232" rx="115" ry="18" fill="#6B141A" fill-opacity="0.10"/>
      <path d="M58 106 C58 122 262 122 262 106 L256 212 C256 232 64 232 64 212 Z" fill="url(#creamBody)" stroke="#D4AF37" stroke-width="1.5"/>
      <path d="M138 118 L138 227 L182 227 L182 118 Z" fill="url(#goldBand)" opacity="0.92"/>
      <ellipse cx="160" cy="100" rx="108" ry="26" fill="url(#creamLid)" stroke="#D4AF37" stroke-width="1.8"/>
      <path d="M52 100 L52 122 C52 140 268 140 268 122 L268 100 C268 118 52 118 52 100 Z" fill="#F5E9E2" stroke="#D4AF37" stroke-width="1.5"/>
      <path d="M134 75 L186 75 L186 135 L134 135 Z" fill="url(#goldBand)" opacity="0.85"/>
      <path d="M160 95 C140 72 110 78 118 98 C124 112 152 104 160 95 Z" fill="#E9C767" stroke="#B68F20" stroke-width="1.2"/>
      <path d="M160 95 C180 72 210 78 202 98 C196 112 168 104 160 95 Z" fill="#F5DE93" stroke="#B68F20" stroke-width="1.2"/>
      <circle cx="160" cy="96" r="8" fill="#D4AF37" stroke="#A67E15" stroke-width="1.2"/>
      <text x="160" y="180" text-anchor="middle" font-family="serif" font-size="14" fill="#6B141A" letter-spacing="2">ATARA</text>
    </svg>
  `),

  boxPink: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
      <defs>
        <linearGradient id="pinkBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F7CFD6"/>
          <stop offset="55%" stop-color="#E8A5B0"/>
          <stop offset="100%" stop-color="#D48493"/>
        </linearGradient>
        <linearGradient id="pinkLid" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FCE3E8"/>
          <stop offset="50%" stop-color="#F0BCC5"/>
          <stop offset="100%" stop-color="#DF95A2"/>
        </linearGradient>
        <linearGradient id="goldBandP" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#C89F2B"/>
          <stop offset="45%" stop-color="#F5DE93"/>
          <stop offset="100%" stop-color="#B98E1D"/>
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="232" rx="115" ry="18" fill="#6B141A" fill-opacity="0.11"/>
      <path d="M58 106 C58 122 262 122 262 106 L256 212 C256 232 64 232 64 212 Z" fill="url(#pinkBody)" stroke="#D4AF37" stroke-width="1.5"/>
      <path d="M138 118 L138 227 L182 227 L182 118 Z" fill="url(#goldBandP)" opacity="0.95"/>
      <ellipse cx="160" cy="100" rx="108" ry="26" fill="url(#pinkLid)" stroke="#D4AF37" stroke-width="1.8"/>
      <path d="M52 100 L52 122 C52 140 268 140 268 122 L268 100 C268 118 52 118 52 100 Z" fill="#EEB6C0" stroke="#D4AF37" stroke-width="1.5"/>
      <path d="M134 75 L186 75 L186 135 L134 135 Z" fill="url(#goldBandP)" opacity="0.88"/>
      <path d="M160 95 C140 72 110 78 118 98 C124 112 152 104 160 95 Z" fill="#E9C767" stroke="#B68F20" stroke-width="1.2"/>
      <path d="M160 95 C180 72 210 78 202 98 C196 112 168 104 160 95 Z" fill="#F5DE93" stroke="#B68F20" stroke-width="1.2"/>
      <circle cx="160" cy="96" r="8" fill="#D4AF37" stroke="#A67E15" stroke-width="1.2"/>
      <text x="160" y="180" text-anchor="middle" font-family="serif" font-size="14" fill="#6B141A" letter-spacing="2">ATARA</text>
    </svg>
  `),

  boxBurgundy: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" fill="none">
      <defs>
        <linearGradient id="burgBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#8B1D25"/>
          <stop offset="55%" stop-color="#6B141A"/>
          <stop offset="100%" stop-color="#4B0B10"/>
        </linearGradient>
        <linearGradient id="burgLid" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#9A262E"/>
          <stop offset="50%" stop-color="#76161D"/>
          <stop offset="100%" stop-color="#530D12"/>
        </linearGradient>
        <linearGradient id="goldBandB" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#C89F2B"/>
          <stop offset="45%" stop-color="#F7E29B"/>
          <stop offset="100%" stop-color="#B98E1D"/>
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="232" rx="115" ry="18" fill="#6B141A" fill-opacity="0.16"/>
      <path d="M58 106 C58 122 262 122 262 106 L256 212 C256 232 64 232 64 212 Z" fill="url(#burgBody)" stroke="#D4AF37" stroke-width="1.6"/>
      <path d="M138 118 L138 227 L182 227 L182 118 Z" fill="url(#goldBandB)" opacity="0.96"/>
      <ellipse cx="160" cy="100" rx="108" ry="26" fill="url(#burgLid)" stroke="#D4AF37" stroke-width="1.8"/>
      <path d="M52 100 L52 122 C52 140 268 140 268 122 L268 100 C268 118 52 118 52 100 Z" fill="#611016" stroke="#D4AF37" stroke-width="1.6"/>
      <path d="M134 75 L186 75 L186 135 L134 135 Z" fill="url(#goldBandB)" opacity="0.92"/>
      <path d="M160 95 C140 72 110 78 118 98 C124 112 152 104 160 95 Z" fill="#E9C767" stroke="#B68F20" stroke-width="1.2"/>
      <path d="M160 95 C180 72 210 78 202 98 C196 112 168 104 160 95 Z" fill="#F5DE93" stroke="#B68F20" stroke-width="1.2"/>
      <circle cx="160" cy="96" r="8" fill="#D4AF37" stroke="#A67E15" stroke-width="1.2"/>
      <text x="160" y="180" text-anchor="middle" font-family="serif" font-size="14" fill="#F5DE93" letter-spacing="2">ATARA</text>
    </svg>
  `),

  balloonHeartRoseGold: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 230" fill="none">
      <defs>
        <radialGradient id="rgHeart" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FFF0F2"/>
          <stop offset="30%" stop-color="#F2B8C0"/>
          <stop offset="75%" stop-color="#DC8D9B"/>
          <stop offset="100%" stop-color="#B96A7A"/>
        </radialGradient>
      </defs>
      <path d="M114 212 L126 212 L120 222 Z" fill="#DC8D9B"/>
      <path d="M120 212 C62 170 20 128 20 78 C20 42 48 18 80 18 C100 18 114 30 120 44 C126 30 140 18 160 18 C192 18 220 42 220 78 C220 128 178 170 120 212 Z" fill="url(#rgHeart)" stroke="#E4A7B2" stroke-width="2"/>
      <ellipse cx="68" cy="58" rx="18" ry="10" transform="rotate(-25 68 58)" fill="#FFFFFF" fill-opacity="0.45"/>
      <circle cx="176" cy="54" r="5" fill="#FFFFFF" fill-opacity="0.35"/>
      <!-- Pink Satin Bow at balloon base -->
      <path d="M120 216 C106 206 94 212 98 220 C102 226 114 221 120 216 Z" fill="#E8A5B0" stroke="#C97383" stroke-width="1"/>
      <path d="M120 216 C134 206 146 212 142 220 C138 226 126 221 120 216 Z" fill="#F2BCC6" stroke="#C97383" stroke-width="1"/>
      <circle cx="120" cy="217" r="4" fill="#D4AF37"/>
    </svg>
  `),

  balloonStarGold: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 230" fill="none">
      <defs>
        <radialGradient id="goldStar" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#FFF9DC"/>
          <stop offset="35%" stop-color="#F5D97E"/>
          <stop offset="78%" stop-color="#D4AF37"/>
          <stop offset="100%" stop-color="#A88218"/>
        </radialGradient>
      </defs>
      <path d="M120 12 L149 77 L220 84 L166 132 L182 202 L120 165 L58 202 L74 132 L20 84 L91 77 Z" fill="url(#goldStar)" stroke="#B68F20" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="95" cy="72" rx="16" ry="7" transform="rotate(-22 95 72)" fill="#FFFFFF" fill-opacity="0.5"/>
      <path d="M120 185 C106 176 94 182 98 190 C102 196 114 191 120 185 Z" fill="#E8A5B0" stroke="#C97383" stroke-width="1"/>
      <path d="M120 185 C134 176 146 182 142 190 C138 196 126 191 120 185 Z" fill="#F2BCC6" stroke="#C97383" stroke-width="1"/>
      <circle cx="120" cy="186" r="4" fill="#D4AF37"/>
    </svg>
  `),

  balloonClearConfetti: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 230" fill="none">
      <defs>
        <radialGradient id="clearOrb" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.88"/>
          <stop offset="55%" stop-color="#FDF8F5" stop-opacity="0.52"/>
          <stop offset="100%" stop-color="#E8A5B0" stop-opacity="0.38"/>
        </radialGradient>
      </defs>
      <circle cx="120" cy="108" r="94" fill="url(#clearOrb)" stroke="#D4AF37" stroke-width="2" stroke-opacity="0.75"/>
      <circle cx="72" cy="70" r="6" fill="#D4AF37" fill-opacity="0.82"/>
      <circle cx="164" cy="64" r="5" fill="#E8A5B0" fill-opacity="0.9"/>
      <circle cx="176" cy="130" r="7" fill="#D4AF37" fill-opacity="0.78"/>
      <circle cx="76" cy="150" r="6" fill="#E8A5B0" fill-opacity="0.88"/>
      <circle cx="122" cy="172" r="5" fill="#D4AF37" fill-opacity="0.85"/>
      <circle cx="96" cy="44" r="4" fill="#6B141A" fill-opacity="0.48"/>
      <circle cx="152" cy="162" r="4.5" fill="#6B141A" fill-opacity="0.42"/>
      <ellipse cx="78" cy="54" rx="22" ry="11" transform="rotate(-30 78 54)" fill="#FFFFFF" fill-opacity="0.68"/>
      <path d="M120 202 C106 193 94 199 98 207 C102 213 114 208 120 202 Z" fill="#E8A5B0" stroke="#C97383" stroke-width="1"/>
      <path d="M120 202 C134 193 146 199 142 207 C138 213 126 208 120 202 Z" fill="#F2BCC6" stroke="#C97383" stroke-width="1"/>
      <circle cx="120" cy="203" r="4" fill="#D4AF37"/>
    </svg>
  `),

  addonTeddy: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" fill="none">
      <circle cx="52" cy="44" r="18" fill="#F1DFD2" stroke="#D7B9A5" stroke-width="1.5"/>
      <circle cx="52" cy="44" r="10" fill="#E8A5B0" fill-opacity="0.5"/>
      <circle cx="128" cy="44" r="18" fill="#F1DFD2" stroke="#D7B9A5" stroke-width="1.5"/>
      <circle cx="128" cy="44" r="10" fill="#E8A5B0" fill-opacity="0.5"/>
      <ellipse cx="90" cy="126" rx="40" ry="42" fill="#F7ECE4" stroke="#D7B9A5" stroke-width="1.5"/>
      <circle cx="90" cy="66" r="34" fill="#F7ECE4" stroke="#D7B9A5" stroke-width="1.5"/>
      <ellipse cx="90" cy="76" rx="16" ry="12" fill="#FFFBF8"/>
      <ellipse cx="90" cy="71" rx="5" ry="3.8" fill="#6B141A"/>
      <circle cx="76" cy="58" r="3.5" fill="#6B141A"/>
      <circle cx="104" cy="58" r="3.5" fill="#6B141A"/>
      <path d="M90 96 C78 88 64 94 70 105 C76 112 90 101 90 96 Z" fill="#D4AF37"/>
      <path d="M90 96 C102 88 116 94 110 105 C104 112 90 101 90 96 Z" fill="#F3D982"/>
      <circle cx="90" cy="97" r="4.5" fill="#6B141A"/>
      <ellipse cx="52" cy="122" rx="14" ry="20" transform="rotate(20 52 122)" fill="#F1DFD2" stroke="#D7B9A5" stroke-width="1.2"/>
      <ellipse cx="128" cy="122" rx="14" ry="20" transform="rotate(-20 128 122)" fill="#F1DFD2" stroke="#D7B9A5" stroke-width="1.2"/>
    </svg>
  `),

  addonFerrero: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150" fill="none">
      <rect x="26" y="72" width="128" height="62" rx="10" fill="#FFFDF9" stroke="#D4AF37" stroke-width="2"/>
      <rect x="34" y="80" width="112" height="44" rx="6" fill="#F8EFEA"/>
      <circle cx="56" cy="68" r="18" fill="#E3BA46" stroke="#B68F20" stroke-width="1.4"/>
      <circle cx="90" cy="62" r="19" fill="#F3D675" stroke="#B68F20" stroke-width="1.4"/>
      <circle cx="124" cy="68" r="18" fill="#E3BA46" stroke="#B68F20" stroke-width="1.4"/>
      <path d="M40 82 L72 82 L68 92 L44 92 Z" fill="#6B3E26"/>
      <path d="M74 78 L106 78 L102 89 L78 89 Z" fill="#6B3E26"/>
      <path d="M108 82 L140 82 L136 92 L112 92 Z" fill="#6B3E26"/>
      <rect x="74" y="52" width="32" height="12" rx="4" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
      <text x="90" y="108" text-anchor="middle" font-family="serif" font-size="11" fill="#6B141A" font-weight="bold">PRALINES</text>
    </svg>
  `),

  addonRoses: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" fill="none">
      <path d="M52 88 C66 72 78 96 64 102 Z" fill="#7D9B76"/>
      <path d="M128 88 C114 72 102 96 116 102 Z" fill="#7D9B76"/>
      <path d="M70 105 L78 164 L102 164 L110 105 Z" fill="#6D8C67"/>
      <circle cx="70" cy="74" r="24" fill="#E8A5B0" stroke="#C97383" stroke-width="1.3"/>
      <circle cx="70" cy="74" r="13" fill="#D57D8D"/>
      <circle cx="110" cy="74" r="24" fill="#F2C0C8" stroke="#C97383" stroke-width="1.3"/>
      <circle cx="110" cy="74" r="13" fill="#DF8E9D"/>
      <circle cx="90" cy="54" r="25" fill="#9A2029" stroke="#6B141A" stroke-width="1.3"/>
      <circle cx="90" cy="54" r="14" fill="#6B141A"/>
      <circle cx="90" cy="92" r="22" fill="#F9DCE0" stroke="#D68E9B" stroke-width="1.3"/>
      <circle cx="90" cy="92" r="11" fill="#E8A5B0"/>
    </svg>
  `),

  addonWine: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 220" fill="none">
      <path d="M57 18 L83 18 L84 60 C84 72 96 84 96 104 L96 206 C96 212 44 212 44 206 L44 104 C44 84 56 72 56 60 Z" fill="#6B141A" stroke="#D4AF37" stroke-width="1.5"/>
      <rect x="57" y="16" width="26" height="24" rx="3" fill="#D4AF37"/>
      <rect x="49" y="110" width="42" height="52" rx="4" fill="#FDF8F5" stroke="#D4AF37" stroke-width="1.5"/>
      <text x="70" y="133" text-anchor="middle" font-family="serif" font-size="9" fill="#6B141A" font-weight="bold">ROSÉ</text>
      <text x="70" y="146" text-anchor="middle" font-family="serif" font-size="7" fill="#B68F20">BOUTIQUE</text>
      <path d="M53 94 L53 182" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="3" stroke-linecap="round"/>
    </svg>
  `),

  addonCandle: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 170" fill="none">
      <path d="M75 26 C84 40 84 52 75 56 C66 52 66 40 75 26 Z" fill="#F4C752"/>
      <path d="M75 36 C79 44 79 50 75 53 C71 50 71 44 75 36 Z" fill="#FFF7D4"/>
      <rect x="42" y="64" width="66" height="92" rx="10" fill="#FFFDF9" stroke="#D4AF37" stroke-width="2"/>
      <rect x="48" y="70" width="54" height="20" rx="4" fill="#F8EFEA"/>
      <rect x="52" y="96" width="46" height="28" rx="4" fill="#FDF8F5" stroke="#D4AF37" stroke-width="1"/>
      <text x="75" y="113" text-anchor="middle" font-family="serif" font-size="9" fill="#6B141A">VANILLA</text>
    </svg>
  `),

  addonMacarons: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 140" fill="none">
      <rect x="28" y="68" width="114" height="58" rx="10" fill="#FFFDF9" stroke="#D4AF37" stroke-width="1.8"/>
      <rect x="38" y="54" width="38" height="16" rx="8" fill="#E8A5B0"/>
      <rect x="38" y="68" width="38" height="6" rx="3" fill="#FFFDF9"/>
      <rect x="38" y="73" width="38" height="14" rx="7" fill="#E8A5B0"/>
      <rect x="92" y="50" width="38" height="16" rx="8" fill="#F3D982"/>
      <rect x="92" y="64" width="38" height="6" rx="3" fill="#FFFDF9"/>
      <rect x="92" y="69" width="38" height="14" rx="7" fill="#F3D982"/>
      <text x="85" y="106" text-anchor="middle" font-family="serif" font-size="10" fill="#6B141A">MACARONS</text>
    </svg>
  `),
};
