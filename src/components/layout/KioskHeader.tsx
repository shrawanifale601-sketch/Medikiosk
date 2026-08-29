import React, { useState } from 'react';
import { useKiosk } from '../../context/KioskContext';
import { LANGUAGES } from '../../utils/translations';
import type { LanguageCode } from '../../types/kiosk';
import { Globe, Accessibility, Stethoscope, Sparkles } from 'lucide-react';

interface KioskHeaderProps {
  onOpenAccessibility: () => void;
}

export const KioskHeader: React.FC<KioskHeaderProps> = ({ onOpenAccessibility }) => {
  const { careMode, setCareMode, language, setLanguage, t } = useKiosk();
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);

  const currentLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <header className="w-full h-14 px-6 flex items-center justify-between bg-white/50 backdrop-blur-md border-b border-[#D5EEF5]/50 shrink-0 z-20">
      {/* Left status / location tag */}
      <div className="flex items-center gap-2">
        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-xs font-semibold text-[#5D6B73] tracking-wide">
          Apollo District Hospital Kiosk #04
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Care Mode Segmented Toggle: Allopathy | AYUSH */}
        <div className="flex items-center gap-1.5 p-1 bg-[#D5EEF5]/60 rounded-full border border-[#A8D9E8]/50 shadow-inner">
          <button
            onClick={() => setCareMode('allopathy')}
            className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
              careMode === 'allopathy'
                ? 'bg-white text-[#086A9D] shadow-sm'
                : 'text-[#5D6B73] hover:text-[#172B3A]'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5 text-[#1685B8]" />
            {t('allopathy')}
          </button>
          <button
            onClick={() => setCareMode('ayush')}
            className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
              careMode === 'ayush'
                ? 'bg-[#1685B8] text-white shadow-sm'
                : 'text-[#5D6B73] hover:text-[#172B3A]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            {t('ayush')}
          </button>
        </div>

        {/* Language Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setLangDropdownOpen(!langDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#A8D9E8]/70 hover:border-[#1685B8] rounded-full text-xs font-bold text-[#172B3A] shadow-sm transition-all cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#1685B8]" />
            <span>{currentLang.nativeLabel}</span>
            <span className="text-[10px] text-[#5D6B73]">▾</span>
          </button>

          {langDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setLangDropdownOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-44 bg-white rounded-2xl shadow-xl border border-[#A8D9E8]/60 p-1.5 z-40 space-y-1">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code as LanguageCode);
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      language === lang.code
                        ? 'bg-[#D5EEF5] text-[#086A9D] font-bold'
                        : 'hover:bg-[#E8F7FA] text-[#172B3A]'
                    }`}
                  >
                    <span>{lang.nativeLabel}</span>
                    <span className="text-[10px] text-[#5D6B73]">{lang.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Accessibility Button */}
        <button
          onClick={onOpenAccessibility}
          title={t('accessibility')}
          className="w-9 h-9 rounded-full bg-white border border-[#A8D9E8]/70 hover:border-[#1685B8] flex items-center justify-center text-[#1685B8] shadow-sm hover:shadow-md transition-all cursor-pointer active:scale-95"
        >
          <Accessibility className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};
