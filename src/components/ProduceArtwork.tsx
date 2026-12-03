import React, { useState } from 'react';
import { Sprout } from 'lucide-react';
import type { ProduceItem } from '../types/produce';

interface ProduceArtworkProps {
  item: ProduceItem;
  className?: string;
}

function EditorialSvgSpecimen({ item }: { item: ProduceItem }) {
  const key = item.illustrationKey;

  return (
    <svg
      viewBox="0 0 240 180"
      className="w-full h-full"
      role="img"
      aria-label={`${item.nameEn} (${item.nameRomanUrdu}) editorial illustration`}
    >
      <rect width="240" height="180" fill="#F5EFE3" />
      <circle cx="120" cy="90" r="64" fill="#EFE6D5" />
      {key === 'banana' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M55 110 C80 140, 155 135, 182 78 C187 68, 180 58, 172 62 C145 102, 92 110, 62 96 C54 92, 50 104, 55 110 Z" fill="#F2C230" />
          <path d="M68 95 C92 118, 150 112, 174 68 C176 62, 168 54, 162 58 C138 92, 96 96, 74 84 C68 81, 63 90, 68 95 Z" fill="#F9D553" />
          <path d="M170 60 L184 48 L188 53 L176 66" fill="#7D8C38" />
        </g>
      )}
      {key === 'apple' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M120 55 C95 45, 70 62, 72 98 C74 132, 98 145, 115 138 C119 136, 121 136, 125 138 C142 145, 166 132, 168 98 C170 62, 145 45, 120 55 Z" fill="#C4312B" />
          <path d="M120 56 C120 42, 126 35, 132 32" fill="none" />
          <path d="M122 44 C136 32, 154 36, 154 48 C142 52, 130 50, 122 44 Z" fill="#4B8B3B" />
          <ellipse cx="96" cy="82" rx="7" ry="16" transform="rotate(-18 96 82)" fill="#E4685E" stroke="none" opacity="0.6" />
        </g>
      )}
      {key === 'guava' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="115" cy="95" r="42" fill="#9AC658" />
          <path d="M115 53 L117 38" fill="none" />
          <path d="M117 44 C136 34, 152 44, 148 54 C135 58, 122 52, 117 44 Z" fill="#2E7D32" />
          <circle cx="115" cy="137" r="3" fill="#4E3B2C" />
          <ellipse cx="97" cy="80" rx="8" ry="13" transform="rotate(-25 97 80)" fill="#CBE694" stroke="none" opacity="0.65" />
        </g>
      )}
      {key === 'watermelon' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="120" cy="94" rx="64" ry="48" fill="#26733E" />
          <path d="M84 52 C74 78, 74 110, 84 136" fill="none" stroke="#164A27" strokeWidth="5" />
          <path d="M108 46 C100 76, 100 112, 108 142" fill="none" stroke="#164A27" strokeWidth="5" />
          <path d="M134 46 C142 76, 142 112, 134 142" fill="none" stroke="#164A27" strokeWidth="5" />
          <path d="M158 53 C168 78, 168 110, 158 135" fill="none" stroke="#164A27" strokeWidth="5" />
          <ellipse cx="120" cy="137" rx="22" ry="6" fill="#F2D16B" stroke="none" />
        </g>
      )}
      {key === 'pomegranate' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M108 46 L112 34 L120 42 L128 34 L132 46 Z" fill="#A62335" />
          <path d="M120 46 C82 48, 72 78, 76 108 C80 132, 100 144, 120 144 C140 144, 160 132, 164 108 C168 78, 158 48, 120 46 Z" fill="#B52B3D" />
          <ellipse cx="98" cy="84" rx="8" ry="15" transform="rotate(-14 98 84)" fill="#D96471" stroke="none" opacity="0.55" />
        </g>
      )}
      {key === 'orange' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="120" cy="96" rx="46" ry="42" fill="#EF7B1A" />
          <path d="M120 54 C122 46, 125 40, 128 38" fill="none" />
          <path d="M123 44 C138 35, 156 41, 150 52 C138 56, 128 52, 123 44 Z" fill="#2E7D32" />
          <circle cx="102" cy="84" r="2" fill="#B84F0B" stroke="none" />
          <circle cx="138" cy="108" r="2" fill="#B84F0B" stroke="none" />
          <circle cx="110" cy="116" r="2" fill="#B84F0B" stroke="none" />
        </g>
      )}
      {key === 'lemon' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M72 94 C72 68, 96 54, 122 54 C148 54, 170 68, 174 92 C178 94, 178 98, 172 100 C166 122, 144 134, 118 134 C92 134, 74 118, 72 94 Z" fill="#ECC92B" />
          <path d="M112 55 C124 38, 146 38, 148 50 C136 56, 120 58, 112 55 Z" fill="#3B873E" />
        </g>
      )}
      {key === 'ginger' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M68 112 C62 96, 76 80, 95 86 C100 66, 122 60, 130 78 C142 64, 168 72, 164 92 C178 96, 178 118, 156 120 C142 122, 132 132, 112 128 C94 136, 74 126, 68 112 Z" fill="#C9A263" />
          <path d="M96 96 C106 94, 114 98, 120 104" fill="none" opacity="0.55" />
          <path d="M132 92 C142 92, 150 96, 154 102" fill="none" opacity="0.55" />
        </g>
      )}
      {key === 'garlic' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M120 42 L116 58 C92 66, 78 90, 82 114 C86 132, 104 138, 120 138 C136 138, 154 132, 158 114 C162 90, 148 66, 124 58 Z" fill="#EFE4D8" />
          <path d="M118 58 C104 78, 100 106, 108 136" fill="none" opacity="0.55" />
          <path d="M122 58 C136 78, 140 106, 132 136" fill="none" opacity="0.55" />
          <path d="M110 138 L130 138" strokeWidth="3.5" />
        </g>
      )}
      {key === 'cucumber' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M62 118 C82 96, 138 66, 174 56 C186 53, 192 64, 182 74 C148 104, 102 128, 72 134 C60 136, 54 126, 62 118 Z" fill="#2F854A" />
          <path d="M84 114 C112 100, 142 82, 166 68" fill="none" stroke="#1E5C31" opacity="0.6" />
        </g>
      )}
      {key === 'spinach' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M120 144 L120 84" fill="none" stroke="#2D7840" strokeWidth="4" />
          <path d="M120 118 C88 118, 72 88, 92 58 C108 38, 132 38, 148 58 C168 88, 152 118, 120 118 Z" fill="#227A43" />
          <path d="M120 108 L120 56 M120 86 L102 72 M120 76 L138 64" fill="none" stroke="#9AD6A5" strokeWidth="1.8" />
        </g>
      )}
      {key === 'bitter-gourd' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M68 116 C82 88, 124 62, 166 56 C178 54, 184 68, 172 78 C142 104, 106 126, 78 132 C66 134, 60 124, 68 116 Z" fill="#257038" />
          <circle cx="105" cy="100" r="4" fill="#3E9654" stroke="none" />
          <circle cx="128" cy="86" r="4" fill="#3E9654" stroke="none" />
          <circle cx="148" cy="74" r="3.5" fill="#3E9654" stroke="none" />
        </g>
      )}
      {key === 'bottle-gourd' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M114 42 L126 42 L128 60 C138 72, 152 92, 146 118 C140 136, 100 136, 94 118 C88 92, 102 72, 112 60 Z" fill="#89BD66" />
          <path d="M120 42 L120 32" fill="none" />
          <ellipse cx="110" cy="102" rx="7" ry="15" fill="#B5DB96" stroke="none" opacity="0.6" />
        </g>
      )}
      {key === 'brinjal' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M116 42 C100 58, 86 88, 90 116 C94 136, 146 136, 150 116 C154 88, 140 58, 124 42 Z" fill="#5D245E" />
          <path d="M104 54 L112 40 L120 50 L128 40 L136 54 L124 58 L116 58 Z" fill="#4E873F" />
          <path d="M120 40 L120 29" fill="none" />
          <ellipse cx="106" cy="96" rx="6" ry="18" transform="rotate(-8 106 96)" fill="#9E569F" stroke="none" opacity="0.6" />
        </g>
      )}
      {key === 'cauliflower' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M74 106 C76 134, 164 134, 166 106 C156 122, 84 122, 74 106 Z" fill="#468A47" />
          <circle cx="102" cy="84" r="22" fill="#EFE6D2" />
          <circle cx="136" cy="84" r="22" fill="#EFE6D2" />
          <circle cx="120" cy="68" r="24" fill="#F8F3E6" />
          <circle cx="120" cy="94" r="22" fill="#F8F3E6" />
        </g>
      )}
      {key === 'melon' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="120" cy="94" rx="52" ry="44" fill="#E6AE32" />
          <path d="M100 52 C92 78, 92 110, 100 136" fill="none" stroke="#9C7A22" />
          <path d="M120 50 L120 138" fill="none" stroke="#9C7A22" />
          <path d="M140 52 C148 78, 148 110, 140 136" fill="none" stroke="#9C7A22" />
          <path d="M120 50 L124 38" fill="none" />
        </g>
      )}
      {key === 'grapes' && (
        <g stroke="#1A1916" strokeWidth="2.2">
          <path d="M120 34 L120 56" fill="none" stroke="#4D7531" strokeWidth="3.5" />
          <circle cx="104" cy="68" r="13" fill="#8BB23A" />
          <circle cx="124" cy="68" r="13" fill="#9EC248" />
          <circle cx="140" cy="76" r="12" fill="#8BB23A" />
          <circle cx="100" cy="88" r="13" fill="#9EC248" />
          <circle cx="120" cy="90" r="13" fill="#8BB23A" />
          <circle cx="136" cy="96" r="12" fill="#9EC248" />
          <circle cx="110" cy="110" r="12" fill="#8BB23A" />
          <circle cx="126" cy="114" r="12" fill="#9EC248" />
          <circle cx="118" cy="130" r="11" fill="#8BB23A" />
        </g>
      )}
      {key === 'papaya' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M116 44 C92 50, 82 82, 84 108 C86 132, 104 142, 120 142 C136 142, 154 132, 156 108 C158 82, 148 50, 124 44 Z" fill="#E38929" />
          <path d="M120 44 L120 32" fill="none" />
          <path d="M104 68 C96 88, 96 112, 104 128" fill="none" stroke="#629443" strokeWidth="4" opacity="0.55" />
        </g>
      )}
      {key === 'tinde' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="98" cy="100" rx="34" ry="31" fill="#8CC462" />
          <ellipse cx="144" cy="96" rx="32" ry="29" fill="#9ED175" />
          <path d="M98 69 L98 58" fill="none" />
          <path d="M144 67 L146 56" fill="none" />
          <ellipse cx="86" cy="88" rx="6" ry="10" transform="rotate(-18 86 88)" fill="#C5EA9E" stroke="none" opacity="0.6" />
        </g>
      )}
      {key === 'tori' && (
        <g stroke="#1A1916" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M56 122 C84 94, 134 62, 176 52 C186 50, 192 60, 182 70 C144 98, 98 124, 68 134 C56 138, 50 128, 56 122 Z" fill="#2E7D3E" />
          <path d="M74 118 C106 98, 138 78, 170 62" fill="none" stroke="#184D24" strokeWidth="2" />
          <path d="M84 124 C114 106, 144 86, 174 70" fill="none" stroke="#4CA65C" strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
}

export const ProduceArtwork: React.FC<ProduceArtworkProps> = ({ item, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#F5EFE3] ${className}`}>
        <img
          src={item.imageUrl}
          alt={`${item.nameEn} (${item.nameRomanUrdu}) illustration`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (item.imageUrl && imgFailed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#F5EFE3] flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <Sprout className="w-8 h-8 text-[#157A42] mb-2" />
        <span className="text-sm font-medium text-[#1A1916]">{item.nameEn}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F5EFE3] ${className}`}>
      <EditorialSvgSpecimen item={item} />
    </div>
  );
};
