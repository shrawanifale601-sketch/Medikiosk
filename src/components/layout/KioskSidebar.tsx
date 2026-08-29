import React from 'react';
import { useKiosk } from '../../context/KioskContext';
import type { KioskStep } from '../../types/kiosk';
import { Activity, Check, QrCode, MessageSquare, FileText, ClipboardList } from 'lucide-react';

interface StepInfo {
  number: KioskStep;
  idKey: string;
  descKey: string;
  icon: React.ElementType;
}

const STEPS: StepInfo[] = [
  { number: 1, idKey: 'step1Title', descKey: 'step1Desc', icon: QrCode },
  { number: 2, idKey: 'step2Title', descKey: 'step2Desc', icon: MessageSquare },
  { number: 3, idKey: 'step3Title', descKey: 'step3Desc', icon: FileText },
  { number: 4, idKey: 'step4Title', descKey: 'step4Desc', icon: ClipboardList },
];

export const KioskSidebar: React.FC = () => {
  const { step, setStep, t, patientData } = useKiosk();

  return (
    <aside className="w-[16%] min-w-[210px] max-w-[240px] h-full bg-white border-r border-[#D5EEF5]/60 flex flex-col justify-between p-4 shadow-sm z-10 select-none">
      {/* Top Branding Header */}
      <div>
        <div className="flex items-center gap-2.5 px-2 py-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1685B8] to-[#086A9D] flex items-center justify-center shadow-md shadow-[#1685B8]/20">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#172B3A]">
              Medi<span className="text-[#1685B8]">Kiosk</span>
            </h1>
            <p className="text-[10px] uppercase tracking-widest text-[#5D6B73] font-semibold">
              AI Health Kiosk
            </p>
          </div>
        </div>

        {/* Journey Step Items */}
        <nav className="space-y-2.5">
          {STEPS.map((s) => {
            const isActive = step === s.number;
            const isCompleted = step > s.number;
            const Icon = s.icon;

            return (
              <button
                key={s.number}
                onClick={() => isCompleted && setStep(s.number)}
                disabled={!isCompleted && !isActive}
                className={`w-full text-left relative flex items-center gap-3 p-3.5 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? 'bg-[#D5EEF5]/70 text-[#086A9D] shadow-sm font-semibold'
                    : isCompleted
                    ? 'bg-[#E8F7FA]/40 text-[#172B3A] hover:bg-[#D5EEF5]/30 cursor-pointer'
                    : 'bg-transparent text-[#5D6B73]/60 cursor-not-allowed opacity-75'
                }`}
              >
                {/* Active Indicator Bar */}
                {isActive && (
                  <div className="absolute left-0 top-2.5 bottom-2.5 w-1.5 bg-[#1685B8] rounded-r-full shadow-sm" />
                )}

                {/* Step Number / Icon Circle */}
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 transition-transform ${
                    isActive
                      ? 'bg-[#1685B8] text-white shadow-md shadow-[#1685B8]/30 scale-105'
                      : isCompleted
                      ? 'bg-[#78BDD7] text-white'
                      : 'bg-slate-100 text-[#5D6B73]'
                  }`}
                >
                  {isCompleted ? <Check className="w-5 h-5 stroke-[2.5]" /> : <Icon className="w-5 h-5" />}
                </div>

                {/* Label & Description */}
                <div className="overflow-hidden">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#78BDD7]">
                      0{s.number}
                    </span>
                  </div>
                  <div className="text-sm font-bold truncate tracking-tight leading-snug">
                    {t(s.idKey)}
                  </div>
                  <div className="text-[11px] text-[#5D6B73] truncate leading-tight font-medium">
                    {t(s.descKey)}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Patient Profile Badge */}
      {patientData.consentGiven && (
        <div className="p-3.5 rounded-2xl bg-[#E8F7FA] border border-[#A8D9E8]/40 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#1685B8]/15 border border-[#1685B8]/30 flex items-center justify-center font-bold text-[#086A9D] text-sm">
            {patientData.name ? patientData.name[0] : 'P'}
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-bold text-[#172B3A] truncate">
              {patientData.name || 'ABHA Verified'}
            </div>
            <div className="text-[10px] text-[#1685B8] font-mono truncate">
              {patientData.abhaId || patientData.mobileNumber}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
