import React, { useState } from 'react';
import { Product, VisualMotif } from '../types/marketplace';

interface ProductVisualProps {
  product: Product;
  selectedColorHex?: string;
  className?: string;
  compact?: boolean;
}

function renderStudioIllustration(motif: VisualMotif, accentHex: string) {
  const stroke = '#141413';
  const muted = '#78716C';

  switch (motif) {
    case 'laptop':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-sm" aria-hidden="true">
          <rect x="44" y="34" width="152" height="96" rx="6" fill={accentHex} stroke={stroke} strokeWidth="2.5" />
          <rect x="52" y="42" width="136" height="80" rx="2" fill="#18181B" />
          <path d="M64 62 H140 M64 74 H118 M64 86 H156 M64 98 H104" stroke="#E4E4E7" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <circle cx="166" cy="96" r="10" fill="#B45309" opacity="0.85" />
          <path d="M28 130 H212 L222 144 H18 Z" fill="#D4D4D8" stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="102" y="135" width="36" height="4" rx="2" fill={muted} />
        </svg>
      );
    case 'smartphone':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <rect x="82" y="20" width="76" height="140" rx="14" fill={accentHex} stroke={stroke} strokeWidth="2.5" />
          <rect x="88" y="28" width="64" height="124" rx="10" fill="#18181B" />
          <circle cx="120" cy="36" r="2.5" fill="#52525B" />
          <rect x="104" y="48" width="32" height="32" rx="8" fill="#27272A" stroke="#52525B" strokeWidth="1.5" />
          <circle cx="114" cy="58" r="5" fill="#141413" stroke="#A1A1AA" strokeWidth="1.5" />
          <circle cx="126" cy="68" r="5" fill="#141413" stroke="#A1A1AA" strokeWidth="1.5" />
          <path d="M98 106 H142 M98 118 H130" stroke="#A1A1AA" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'camera':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <path d="M44 58 H82 L94 42 H146 L158 58 H196 V136 H44 Z" fill={accentHex} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="56" y="48" width="18" height="8" rx="2" fill="#D4D4D8" stroke={stroke} strokeWidth="2" />
          <circle cx="120" cy="96" r="34" fill="#27272A" stroke={stroke} strokeWidth="2.5" />
          <circle cx="120" cy="96" r="23" fill="#141413" stroke="#A1A1AA" strokeWidth="2" />
          <circle cx="120" cy="96" r="12" fill="#1E293B" stroke="#71717A" strokeWidth="1.5" />
          <circle cx="114" cy="90" r="4" fill="#FFFFFF" opacity="0.45" />
          <circle cx="176" cy="72" r="5" fill="#B45309" />
        </svg>
      );
    case 'watch':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <rect x="100" y="18" width="40" height="34" rx="4" fill="#3F3F46" stroke={stroke} strokeWidth="2" />
          <rect x="100" y="128" width="40" height="34" rx="4" fill="#3F3F46" stroke={stroke} strokeWidth="2" />
          <circle cx="120" cy="90" r="44" fill="#E4E4E7" stroke={stroke} strokeWidth="2.5" />
          <circle cx="120" cy="90" r="36" fill={accentHex} stroke={stroke} strokeWidth="2" />
          <path d="M120 62 V68 M120 112 V118 M92 90 H98 M142 90 H148" stroke="#FAFAF8" strokeWidth="2" strokeLinecap="round" />
          <path d="M120 90 V68 M120 90 L136 98" stroke="#FAFAF8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="120" cy="90" r="3" fill="#B45309" />
          <rect x="164" y="84" width="7" height="12" rx="2" fill="#D4D4D8" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    case 'dress':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <path d="M98 30 V50 M142 30 V50" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M94 50 L120 64 L146 50 L152 84 L176 154 H64 L88 84 Z" fill={accentHex} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M92 84 Q120 92 148 84" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.6" />
          <path d="M110 92 L102 152 M132 92 L144 152" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.35" />
        </svg>
      );
    case 'suit':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <path d="M76 42 L102 32 L120 56 L138 32 L164 42 L178 134 L154 138 L146 84 V146 H94 V84 L86 138 L62 134 Z" fill={accentHex} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M102 32 L120 76 L138 32" fill="#FAFAF8" stroke={stroke} strokeWidth="2" />
          <circle cx="120" cy="94" r="2.5" fill="#FAFAF8" />
          <circle cx="120" cy="110" r="2.5" fill="#FAFAF8" />
        </svg>
      );
    case 'makeup':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <rect x="64" y="88" width="32" height="62" rx="4" fill="#18181B" stroke={stroke} strokeWidth="2" />
          <rect x="68" y="64" width="24" height="24" fill="#D4AF37" stroke={stroke} strokeWidth="2" />
          <path d="M72 64 V42 C72 34 88 38 88 48 V64 Z" fill={accentHex} stroke={stroke} strokeWidth="2" />
          <circle cx="152" cy="114" r="34" fill="#F2F0EB" stroke={stroke} strokeWidth="2.5" />
          <circle cx="152" cy="114" r="24" fill={accentHex} opacity="0.9" />
          <circle cx="145" cy="107" r="6" fill="#FFFFFF" opacity="0.25" />
        </svg>
      );
    case 'perfume':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <rect x="104" y="28" width="32" height="26" rx="3" fill="#B5945B" stroke={stroke} strokeWidth="2" />
          <rect x="112" y="54" width="16" height="10" fill="#D4D4D8" stroke={stroke} strokeWidth="1.5" />
          <rect x="76" y="64" width="88" height="88" rx="10" fill="#F5EFE6" stroke={stroke} strokeWidth="2.5" />
          <rect x="82" y="76" width="76" height="68" rx="6" fill={accentHex} opacity="0.75" />
          <rect x="94" y="92" width="52" height="32" rx="2" fill="#FAFAF8" stroke={stroke} strokeWidth="1.5" />
          <path d="M104 104 H136 M108 112 H132" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'kettle':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <path d="M72 132 C56 124 44 92 48 64 C50 56 58 56 58 64 C56 88 64 110 76 116" fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
          <path d="M84 54 H152 L162 138 H74 Z" fill={accentHex} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="118" cy="54" rx="34" ry="7" fill="#D4D4D8" stroke={stroke} strokeWidth="2" />
          <circle cx="118" cy="44" r="6" fill="#78350F" stroke={stroke} strokeWidth="2" />
          <path d="M154 68 C178 68 184 108 160 120" fill="none" stroke="#78350F" strokeWidth="7" strokeLinecap="round" />
          <rect x="66" y="142" width="104" height="10" rx="3" fill="#27272A" />
        </svg>
      );
    case 'chair':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <rect x="86" y="28" width="68" height="64" rx="14" fill={accentHex} stroke={stroke} strokeWidth="2.5" />
          <path d="M96 42 H144 M96 56 H144 M96 70 H144" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.35" />
          <rect x="78" y="96" width="84" height="14" rx="6" fill="#27272A" stroke={stroke} strokeWidth="2" />
          <path d="M72 82 V102 H84 M168 82 V102 H156" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <line x1="120" y1="110" x2="120" y2="140" stroke={stroke} strokeWidth="5" />
          <path d="M120 140 L76 152 M120 140 L164 152 M120 140 V154" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'yoga':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <ellipse cx="74" cy="94" rx="22" ry="44" fill={accentHex} stroke={stroke} strokeWidth="2.5" />
          <ellipse cx="74" cy="94" rx="13" ry="26" fill="none" stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="74" cy="94" rx="5" ry="11" fill="#141413" />
          <rect x="74" y="50" width="94" height="88" rx="6" fill={accentHex} stroke={stroke} strokeWidth="2.5" opacity="0.88" />
          <rect x="134" y="72" width="52" height="58" rx="4" fill="#D4A373" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'stroller':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <path d="M62 82 C62 48 96 42 124 54 L132 94 H72 Z" fill={accentHex} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M124 54 L164 38 M78 94 L156 126 M124 94 L82 132" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="80" cy="138" r="14" fill="#27272A" stroke={stroke} strokeWidth="2" />
          <circle cx="80" cy="138" r="6" fill="#D4D4D8" />
          <circle cx="158" cy="138" r="14" fill="#27272A" stroke={stroke} strokeWidth="2" />
          <circle cx="158" cy="138" r="6" fill="#D4D4D8" />
        </svg>
      );
    case 'dashcam':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <path d="M96 36 H144 L136 58 H104 Z" fill="#3F3F46" stroke={stroke} strokeWidth="2" />
          <rect x="66" y="58" width="108" height="66" rx="10" fill={accentHex} stroke={stroke} strokeWidth="2.5" />
          <circle cx="110" cy="91" r="22" fill="#27272A" stroke="#A1A1AA" strokeWidth="2" />
          <circle cx="110" cy="91" r="12" fill="#0F172A" stroke="#71717A" strokeWidth="1.5" />
          <circle cx="106" cy="87" r="3.5" fill="#FFFFFF" opacity="0.5" />
          <rect x="146" y="76" width="16" height="30" rx="3" fill="#27272A" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <rect x="58" y="34" width="92" height="114" rx="4" fill={accentHex} stroke={stroke} strokeWidth="2.5" />
          <line x1="72" y1="34" x2="72" y2="148" stroke="#FAFAF8" strokeWidth="1.5" opacity="0.5" />
          <rect x="86" y="58" width="46" height="24" fill="#FAFAF8" opacity="0.9" />
          <rect x="116" y="48" width="76" height="100" rx="4" fill="#EAE2D3" stroke={stroke} strokeWidth="2" />
          <path d="M130 72 H178 M130 86 H172 M130 100 H164" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'serum':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <path d="M110 26 C110 18 130 18 130 26 V46 H110 Z" fill="#FAFAF8" stroke={stroke} strokeWidth="2" />
          <rect x="104" y="46" width="32" height="14" rx="2" fill="#B5945B" stroke={stroke} strokeWidth="2" />
          <rect x="92" y="60" width="56" height="90" rx="10" fill={accentHex} stroke={stroke} strokeWidth="2.5" />
          <rect x="98" y="84" width="44" height="44" rx="2" fill="#FAFAF8" stroke={stroke} strokeWidth="1.5" />
          <path d="M108 100 H132 M112 110 H128" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" aria-hidden="true">
          <rect x="70" y="44" width="100" height="96" rx="12" fill={accentHex} stroke={stroke} strokeWidth="2.5" />
          <path d="M96 44 V30 C96 20 144 20 144 30 V44" fill="none" stroke={stroke} strokeWidth="3.5" />
        </svg>
      );
  }
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  product,
  selectedColorHex,
  className = '',
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const accentHex = selectedColorHex || product.colors[0]?.hex || '#141413';

  if (product.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#ECEAE4] ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#F0EDE6] flex flex-col items-center justify-center p-6 ${className}`}
    >
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(20, 20, 19, 0.14) 1px, transparent 0)',
          backgroundSize: '18px 18px',
        }}
      />
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        {renderStudioIllustration(product.visualMotif, accentHex)}
      </div>
      {!compact && (
        <div className="relative z-10 mt-2 text-[11px] font-mono-num tracking-wider text-[#57534E]">
          {product.sku}
        </div>
      )}
    </div>
  );
};
