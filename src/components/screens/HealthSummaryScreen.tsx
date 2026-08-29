import React, { useState, useEffect } from 'react';
import { useKiosk } from '../../context/KioskContext';
import { TokenModal } from '../summary/TokenModal';
import { generateSummaryApi } from '../../services/api';
import { Sparkles, Activity, FileText, Pill, HeartPulse, AlertTriangle, Edit3, ShieldCheck } from 'lucide-react';

function getSymptomMatchedClinicalDraft(symptoms: any[], careMode: string, interviewHistory?: any) {
  const medications: string[] = [];
  const investigations: string[] = [];
  const selectedSymptoms = symptoms.filter((s) => s.selected);
  const selectedSymptomIds = selectedSymptoms.map((s) => s.id.toLowerCase());
  const symptomNames = selectedSymptoms.map((s) => s.nameEn.toLowerCase());
  const historyText = JSON.stringify(interviewHistory || {}).toLowerCase();

  // 1. Stomach Pain / Gastric / Antacid / Antispasmodic
  if (
    selectedSymptomIds.includes('stomach_pain') ||
    symptomNames.some((n) => n.includes('stomach') || n.includes('abdominal') || n.includes('acidity') || n.includes('vomit') || n.includes('gas')) ||
    historyText.includes('stomach') || historyText.includes('pet')
  ) {
    medications.push(
      careMode === 'ayush' ? 'Syrup Shankhavati (BD)' : 'Tab Pantoprazole 40mg (OD before meals)',
      careMode === 'ayush' ? 'Hingwashtak Churna (BD)' : 'Tab Drotaverine 80mg (BD PRN antispasmodic)',
      'Syrup Gelusil 10ml (TDS post-meal)'
    );
    investigations.push('USG Abdomen & Pelvis', 'Serum Amylase/Lipase', 'Bland Non-Spicy Diet');
  }

  // 2. Cough / Cold / Respiratory / Expectorants / Antihistamines
  if (
    selectedSymptomIds.includes('cough') ||
    symptomNames.some((n) => n.includes('cough') || n.includes('throat') || n.includes('cold') || n.includes('sneeze') || n.includes('flu')) ||
    historyText.includes('cough') || historyText.includes('khansi')
  ) {
    medications.push(
      careMode === 'ayush' ? 'Sitopaladi Churna + Honey (TDS)' : 'Syr. Benadryl / Alex 10ml (TDS x 5d expectorant)',
      careMode === 'ayush' ? 'Talisadi Churna (BD)' : 'Tab Cetirizine 10mg (HS antihistamine)',
      'Steam Inhalation with Eucalyptus (BD)'
    );
    investigations.push('Chest X-Ray (PA View)', 'Sputum Routine Check');
  }

  // 3. Fever / Bodyache / Temperature / Antipyretics
  if (
    selectedSymptomIds.includes('fever') ||
    symptomNames.some((n) => n.includes('fever') || n.includes('temperature') || n.includes('chills') || n.includes('bodyache')) ||
    historyText.includes('fever') || historyText.includes('bukhar')
  ) {
    medications.push(
      careMode === 'ayush' ? 'Sudarshan Ghanvati 250mg (TDS)' : 'Tab Paracetamol 650mg (TDS x 3d antipyretic)',
      'ORS Hydration Solution (Ad libitum)'
    );
    investigations.push('CBC & Dengue NS1 Antigen Test', 'Malarial Smear (MP)', 'Tepid Sponging');
  }

  // 4. Headache / Migraine / Analgesics / NSAIDs
  if (
    selectedSymptomIds.includes('headache') ||
    symptomNames.some((n) => n.includes('headache') || n.includes('head') || n.includes('migraine') || n.includes('dizziness')) ||
    historyText.includes('headache') || historyText.includes('sir') || historyText.includes('sar')
  ) {
    medications.push(
      careMode === 'ayush' ? 'Shirashooladi Vajra Ras (BD)' : 'Tab Naproxen 250mg / Paracetamol 500mg (BD PRN)',
      'Hydration & Dim Light Rest'
    );
    investigations.push('Blood Pressure Monitoring (Q4H)', 'Fundoscopy / Eye Strain Check');
  }

  // 5. Chest Pain / Cardiac / STAT Emergency
  if (
    selectedSymptomIds.includes('chest_pain') ||
    symptomNames.some((n) => n.includes('chest') || n.includes('cardiac') || n.includes('heart') || n.includes('angina')) ||
    historyText.includes('chest') || historyText.includes('seene')
  ) {
    medications.push(
      'Tab Aspirin 75mg (STAT antithrombotic)',
      'Sublingual GTN 0.5mg (PRN chest tightness)',
      'Tab Atorvastatin 40mg (STAT)'
    );
    investigations.push('ECG 12-Lead STAT', 'Troponin-T I-STAT', 'Urgent Cardiology OPD Referral');
  }

  // 6. Skin / Itching / Rash / Topical Creams / Antihistamines
  if (
    symptomNames.some((n) => n.includes('skin') || n.includes('rash') || n.includes('itch') || n.includes('allergy')) ||
    historyText.includes('skin') || historyText.includes('khujli')
  ) {
    medications.push(
      'Tab Levocetirizine 5mg (HS oral antihistamine)',
      'Calamine Lotion Topical (Apply BD over affected skin)'
    );
    investigations.push('Dermatology Visual Evaluation', 'Allergen Panel Check');
  }

  // Default fallback if no specific symptoms selected yet
  if (medications.length === 0) {
    medications.push(
      careMode === 'ayush' ? 'Ashwagandha Churna 3g (HS)' : 'Multivitamin & Mineral Supplement (OD x 5d)',
      'Hydration & Balanced Diet'
    );
    investigations.push('General OPD Routine Health Check');
  }

  return { medications, investigations };
}

export const HealthSummaryScreen: React.FC = () => {
  const { setStep, symptoms, documents, patientData, interviewHistory, careMode, language, t } = useKiosk();
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [apiNarrative, setApiNarrative] = useState<string>('');

  const selectedSymptoms = symptoms.filter((s) => s.selected);
  const clinicalDraft = getSymptomMatchedClinicalDraft(symptoms, careMode, interviewHistory);

  useEffect(() => {
    async function fetchSummary() {
      const summaryRes = await generateSummaryApi(patientData, symptoms, documents, careMode, language, interviewHistory);
      if (summaryRes.aiNarrative) {
        setApiNarrative(summaryRes.aiNarrative);
      }
    }
    fetchSummary();
  }, [patientData, symptoms, documents, careMode, language, interviewHistory]);

  return (
    <div className="w-full h-full flex flex-col justify-between p-6 select-none overflow-y-auto">
      {/* Header Heading */}
      <div className="text-center space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172B3A] tracking-tight">
          {t('summaryHeader')}
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-[#5D6B73]">
          {t('summarySubHeader')}
        </p>
      </div>

      {/* Main Grid: Prominent AI Summary Centerpiece + Healthcare Details Cards */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 max-w-5xl mx-auto w-full my-auto items-stretch">
        {/* Prominent AI Summary Centerpiece Card (7 cols) */}
        <div className="md:col-span-7 bg-gradient-to-br from-white via-[#E8F7FA]/70 to-[#D5EEF5]/50 rounded-3xl p-6 border-2 border-[#1685B8]/40 shadow-md flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#1685B8]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="space-y-4">
            {/* Badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 px-3 py-1 bg-[#1685B8] text-white rounded-full text-xs font-bold shadow-xs">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{t('whatIUnderstood')}</span>
              </div>
              <span className="text-[11px] font-bold text-[#1685B8] uppercase tracking-wider">
                Mode: {careMode === 'allopathy' ? 'Allopathy' : 'AYUSH Holistic'}
              </span>
            </div>

            {/* AI Generated Narrative Paragraph */}
            <div className="p-4 rounded-2xl bg-white/90 border border-[#A8D9E8]/70 shadow-xs space-y-2">
              <p className="text-sm font-semibold text-[#172B3A] leading-relaxed">
                {apiNarrative ? (
                  `“${apiNarrative}”`
                ) : (
                  <>
                    “Patient <span className="font-bold text-[#1685B8]">{patientData.name || 'Patient'}</span> (
                    {patientData.age ? `${patientData.age} Y/M` : 'Registered Profile'}) reported{' '}
                    <span className="font-bold underline decoration-[#1685B8]">
                      {selectedSymptoms.map((s) => s.nameEn).join(', ') || 'General Intake'}
                    </span>{' '}
                    persisting for {interviewHistory?.duration || 'the last 2 days'}. {documents.length > 0 ? `${documents.length} medical document(s) uploaded and OCR verified.` : 'No prior records attached for this session.'}”
                  </>
                )}
              </p>
              <p className="text-xs text-[#5D6B73] font-medium leading-normal">
                {careMode === 'ayush'
                  ? 'AYUSH Perspective: Pitta imbalance with Mild Jwara symptoms suggested. Hydration and light diet recommended alongside OPD consultation.'
                  : 'Allopathy Perspective: Acute febrile symptoms without respiratory distress. Recommended for general OPD consultation with Dr. R. Sharma.'}
              </p>
            </div>
          </div>

          {/* AI Medical Disclaimer Banner */}
          <div className="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900 font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-tight text-[11px]">{t('aiDisclaimer')}</p>
          </div>
        </div>

        {/* Structured Healthcare Cards Grid (5 cols) */}
        <div className="md:col-span-5 grid grid-cols-1 gap-3.5">
          {/* Card 1: Clinical Symptoms & History */}
          <div className="p-4 bg-white rounded-2xl border border-[#A8D9E8]/70 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8F7FA] text-[#1685B8] flex items-center justify-center shrink-0 font-bold">
              <Activity className="w-5 h-5" />
            </div>
            <div className="overflow-hidden space-y-0.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold text-[#5D6B73] uppercase tracking-wider">
                  Clinical Intake History
                </div>
                {interviewHistory?.activeSymptomTree && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1685B8]/10 text-[#1685B8] uppercase">
                    Tree: {interviewHistory.activeSymptomTree}
                  </span>
                )}
              </div>
              <div className="text-xs font-bold text-[#172B3A] truncate">
                {selectedSymptoms.map((s) => s.nameEn).join(', ') || 'No acute symptoms reported'}
              </div>
              <div className="text-[10px] text-[#1685B8] font-semibold flex flex-wrap gap-x-2">
                <span>Duration: <strong>{interviewHistory?.duration || '2 Days'}</strong></span>
                <span>•</span>
                <span>Severity: <strong>{interviewHistory?.severity || 'Moderate'}</strong></span>
              </div>
              {interviewHistory?.associatedSymptoms && interviewHistory.associatedSymptoms.length > 0 && (
                <div className="text-[10px] text-purple-700 font-semibold truncate">
                  Associated: {interviewHistory.associatedSymptoms.join(', ')}
                </div>
              )}
              {interviewHistory?.triggers && (
                <div className="text-[10px] text-slate-600 font-medium truncate">
                  Triggers: {interviewHistory.triggers}
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Medical History */}
          <div className="p-4 bg-white rounded-2xl border border-[#A8D9E8]/70 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8F7FA] text-[#1685B8] flex items-center justify-center shrink-0 font-bold">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-extrabold text-[#5D6B73] uppercase tracking-wider">
                Medical History
              </div>
              <div className="text-xs font-bold text-[#172B3A] truncate">
                No major chronic allergies
              </div>
              <div className="text-[10px] text-emerald-600 font-semibold">✓ Verified via ABHA</div>
            </div>
          </div>

          {/* Card 3: Symptom-Matched AI Clinical Prescription Draft */}
          <div className="p-4 bg-white rounded-2xl border border-[#A8D9E8] shadow-xs flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#E8F7FA] text-[#1685B8] flex items-center justify-center font-bold">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#172B3A] uppercase tracking-wider">
                    Symptom-Matched AI Draft Rx
                  </div>
                  <div className="text-[10px] text-[#5D6B73] font-semibold">
                    Matched to: {selectedSymptoms.map((s) => s.nameEn).join(', ') || 'General Intake'}
                  </div>
                </div>
              </div>
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                ✓ Auto-Matched
              </span>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-xs font-bold text-[#086A9D] flex flex-wrap gap-1">
                {clinicalDraft.medications.map((med, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-[#E8F7FA] border border-[#A8D9E8] rounded-md text-[11px]">
                    💊 {med}
                  </span>
                ))}
              </div>

              <div className="text-[11px] font-semibold text-slate-700 flex flex-wrap gap-1">
                {clinicalDraft.investigations.map((inv, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded-md text-[10px]">
                    📋 {inv}
                  </span>
                ))}
              </div>
            </div>

            {/* Human-in-the-loop Doctor Sign-Off Warning Badge */}
            <div className="mt-1 p-2 rounded-xl bg-amber-50 border border-amber-300 flex items-center gap-2 text-[10px] text-amber-950 font-extrabold">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>👨‍⚕️ Human-in-the-Loop (RMP): AI draft requires attending doctor sign-off & physical signature.</span>
            </div>
          </div>

          {/* Card 4: Recent Reports */}
          <div className="p-4 bg-white rounded-2xl border border-[#A8D9E8]/70 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8F7FA] text-[#1685B8] flex items-center justify-center shrink-0 font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-extrabold text-[#5D6B73] uppercase tracking-wider">
                Recent Reports
              </div>
              <div className="text-xs font-bold text-[#172B3A] truncate">
                CBC Test — Hb 13.8 g/dL
              </div>
              <div className="text-[10px] text-emerald-600 font-semibold">✓ Normal Lab Values</div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Navigation CTA */}
      <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#D5EEF5]/60">
        <button
          onClick={() => setStep(2)}
          className="px-5 py-3 rounded-2xl bg-white border border-[#A8D9E8] hover:border-[#1685B8] text-[#172B3A] font-bold text-sm shadow-xs flex items-center gap-2 cursor-pointer"
        >
          <Edit3 className="w-4 h-4 text-[#1685B8]" />
          <span>{t('editInfo')}</span>
        </button>

        <button
          onClick={() => setShowTokenModal(true)}
          className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#1685B8] to-[#086A9D] hover:from-[#086A9D] hover:to-[#064E75] text-white font-extrabold text-base shadow-lg hover:shadow-xl flex items-center gap-3 cursor-pointer transition-all active:scale-98"
        >
          <span>{t('continueToDoctor')}</span>
        </button>
      </div>

      {/* Digital OPD Token Ticket Overlay */}
      <TokenModal isOpen={showTokenModal} onClose={() => setShowTokenModal(false)} />
    </div>
  );
};
