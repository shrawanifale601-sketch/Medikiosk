import React from 'react';
import { useKiosk } from '../../context/KioskContext';
import { X, Volume2, Eye, Type, Zap } from 'lucide-react';

interface AccessibilityOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AccessibilityOverlay: React.FC<AccessibilityOverlayProps> = ({ isOpen, onClose }) => {
  const { accessibility, updateAccessibility, speakText } = useKiosk();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-2xl border border-[#A8D9E8] w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#E8F7FA] border-b border-[#D5EEF5] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1685B8] text-white flex items-center justify-center font-bold">
              <Eye className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#172B3A]">Accessibility Mode</h2>
              <p className="text-xs text-[#5D6B73]">Customize kiosk layout for senior citizens & ease of use</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center text-[#5D6B73] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings List */}
        <div className="p-6 space-y-5">
          {/* Text Size Options */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div className="flex items-center gap-3">
              <Type className="w-6 h-6 text-[#1685B8]" />
              <div>
                <div className="font-bold text-[#172B3A] text-sm">Text Size</div>
                <div className="text-xs text-[#5D6B73]">Increase text scaling</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
              {(['normal', 'large', 'xlarge'] as const).map((size) => (
                <button
                  key={size}
                  onClick={() => updateAccessibility({ textSize: size })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                    accessibility.textSize === size
                      ? 'bg-[#1685B8] text-white shadow-sm'
                      : 'text-[#5D6B73] hover:text-[#172B3A]'
                  }`}
                >
                  {size === 'normal' ? '100%' : size === 'large' ? '125%' : '150%'}
                </button>
              ))}
            </div>
          </div>

          {/* High Contrast Toggle */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div className="flex items-center gap-3">
              <Eye className="w-6 h-6 text-[#1685B8]" />
              <div>
                <div className="font-bold text-[#172B3A] text-sm">High Contrast</div>
                <div className="text-xs text-[#5D6B73]">Enhance color visibility & sharpness</div>
              </div>
            </div>
            <button
              onClick={() => updateAccessibility({ highContrast: !accessibility.highContrast })}
              className={`w-14 h-8 rounded-full p-1 transition-all cursor-pointer ${
                accessibility.highContrast ? 'bg-[#1685B8]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${
                  accessibility.highContrast ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Voice Guidance */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div className="flex items-center gap-3">
              <Volume2 className="w-6 h-6 text-[#1685B8]" />
              <div>
                <div className="font-bold text-[#172B3A] text-sm">Voice Guidance</div>
                <div className="text-xs text-[#5D6B73]">Read screen elements & AI responses aloud</div>
              </div>
            </div>
            <button
              onClick={() => {
                const nextVal = !accessibility.voiceGuidance;
                updateAccessibility({ voiceGuidance: nextVal });
                if (nextVal) speakText('Voice guidance activated.');
              }}
              className={`w-14 h-8 rounded-full p-1 transition-all cursor-pointer ${
                accessibility.voiceGuidance ? 'bg-[#1685B8]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${
                  accessibility.voiceGuidance ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Reduce Motion */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div className="flex items-center gap-3">
              <Zap className="w-6 h-6 text-[#1685B8]" />
              <div>
                <div className="font-bold text-[#172B3A] text-sm">Reduce Motion</div>
                <div className="text-xs text-[#5D6B73]">Disable dynamic background orb pulses</div>
              </div>
            </div>
            <button
              onClick={() => updateAccessibility({ reduceMotion: !accessibility.reduceMotion })}
              className={`w-14 h-8 rounded-full p-1 transition-all cursor-pointer ${
                accessibility.reduceMotion ? 'bg-[#1685B8]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${
                  accessibility.reduceMotion ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Done Action */}
        <div className="px-6 py-4 bg-slate-100/80 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-[#1685B8] hover:bg-[#086A9D] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
          >
            Apply & Close
          </button>
        </div>
      </div>
    </div>
  );
};
