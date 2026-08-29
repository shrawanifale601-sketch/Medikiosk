import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { useKiosk } from '../../context/KioskContext';
import { getFhirBundleApi } from '../../services/api';
import { CheckCircle, Printer, X, QrCode, Stethoscope, FileCode, Download } from 'lucide-react';

interface TokenModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TokenModal: React.FC<TokenModalProps> = ({ isOpen, onClose }) => {
  const { patientData, careMode, symptoms, t } = useKiosk();
  const [showFhirModal, setShowFhirModal] = useState(false);
  const [fhirData, setFhirData] = useState<any>(null);

  React.useEffect(() => {
    if (isOpen) {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#1685B8', '#78BDD7', '#A8D9E8', '#10B981'],
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const tokenNumber = 'A-402';

  const handleOpenFhir = async () => {
    const bundle = await getFhirBundleApi(tokenNumber);
    setFhirData(bundle);
    setShowFhirModal(true);
  };

  const handleDownloadFhir = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fhirData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `ABDM_FHIR_BUNDLE_${tokenNumber}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-[#A8D9E8] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
            <CheckCircle className="w-5 h-5" />
            <span>{t('opdTokenGenerated')}</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Token Ticket Content */}
        <div className="my-5 p-5 rounded-2xl bg-gradient-to-b from-[#E8F7FA] to-[#D5EEF5]/40 border border-[#A8D9E8] text-center space-y-3">
          <div className="text-xs uppercase font-extrabold text-[#5D6B73] tracking-widest">
            Apollo OPD Consultation Token
          </div>

          {/* Large Token Badge */}
          <div className="text-5xl font-extrabold text-[#086A9D] tracking-tight font-mono py-1">
            {tokenNumber}
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white rounded-full text-xs font-bold text-[#1685B8] border border-[#A8D9E8] shadow-xs">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>
              Room #104 — Dr. R. Sharma ({careMode === 'allopathy' ? 'Allopathy' : 'AYUSH'})
            </span>
          </div>

          <div className="pt-3 border-t border-[#A8D9E8]/60 text-left space-y-1.5 text-xs text-[#172B3A]">
            <div className="flex justify-between">
              <span className="text-[#5D6B73] font-medium">Patient Name:</span>
              <span className="font-bold">{patientData.name || 'Registered Patient'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5D6B73] font-medium">ABHA ID / Mobile:</span>
              <span className="font-mono font-bold text-[#1685B8]">
                {patientData.abhaId || patientData.mobileNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5D6B73] font-medium">Recorded Symptoms:</span>
              <span className="font-bold truncate max-w-[180px]">
                {symptoms.filter((s) => s.selected).map((s) => s.nameEn).join(', ')}
              </span>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <div className="p-2 bg-white rounded-xl border border-slate-200">
              <QrCode className="w-16 h-16 text-[#172B3A]" />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          <div className="flex gap-2">
            <button
              onClick={() => window.print()}
              className="flex-1 py-3 rounded-2xl bg-[#1685B8] hover:bg-[#086A9D] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98"
            >
              <Printer className="w-4 h-4" />
              <span>{t('printToken')}</span>
            </button>

            <button
              onClick={handleOpenFhir}
              className="py-3 px-4 rounded-2xl bg-[#E8F7FA] hover:bg-[#D5EEF5] text-[#086A9D] font-bold text-xs border border-[#A8D9E8] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <FileCode className="w-4 h-4 text-[#1685B8]" />
              <span>ABDM FHIR JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* ABDM FHIR JSON Viewer Modal */}
      {showFhirModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-60 flex items-center justify-center p-4">
          <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 w-full max-w-2xl max-h-[85vh] shadow-2xl border border-slate-700 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                <FileCode className="w-5 h-5" />
                <span>ABDM FHIR R4 JSON Bundle (India Health Stack)</span>
              </div>
              <button
                onClick={() => setShowFhirModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="my-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs overflow-y-auto max-h-[50vh] text-cyan-300">
              <pre>{JSON.stringify(fhirData, null, 2)}</pre>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <span className="text-xs text-slate-400 font-semibold">
                Compliant with NRCES & ABDM FHIR R4 standard.
              </span>
              <button
                onClick={handleDownloadFhir}
                className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON File</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
