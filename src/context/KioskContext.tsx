import React, { createContext, useContext, useState, useEffect } from 'react';
import type {
  KioskStep,
  CareMode,
  LanguageCode,
  PatientData,
  Symptom,
  ScannedDocument,
  AccessibilitySettings,
  ClinicalInterviewHistory,
} from '../types/kiosk';
import { TRANSLATIONS } from '../utils/translations';

interface TranscriptItem {
  id: string;
  sender: 'ai' | 'patient';
  text: string;
  time: string;
}

interface KioskContextType {
  step: KioskStep;
  setStep: (step: KioskStep) => void;
  careMode: CareMode;
  setCareMode: (mode: CareMode) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  patientData: PatientData;
  setPatientData: React.Dispatch<React.SetStateAction<PatientData>>;
  symptoms: Symptom[];
  toggleSymptom: (id: string) => void;
  setSymptomSelected: (id: string, isSelected: boolean) => void;
  addCustomSymptom: (name: string) => void;
  documents: ScannedDocument[];
  addDocument: (doc: ScannedDocument) => void;
  removeDocument: (id: string) => void;
  transcript: TranscriptItem[];
  addTranscriptMessage: (sender: 'ai' | 'patient', text: string) => void;
  clearTranscript: () => void;
  interviewHistory: ClinicalInterviewHistory;
  updateInterviewHistory: (updates: Partial<ClinicalInterviewHistory>) => void;
  resetInterviewHistory: () => void;
  accessibility: AccessibilitySettings;
  updateAccessibility: (settings: Partial<AccessibilitySettings>) => void;
  speakText: (text: string, langOverride?: string) => void;
  t: (key: string) => string;
}

const DEFAULT_SYMPTOMS: Symptom[] = [
  { id: 'fever', nameEn: 'Fever', nameHi: 'बुखार', icon: 'Thermometer', selected: false },
  { id: 'cough', nameEn: 'Cough', nameHi: 'खांसी', icon: 'Wind', selected: false },
  { id: 'headache', nameEn: 'Headache', nameHi: 'सर दर्द', icon: 'Brain', selected: false },
  { id: 'stomach_pain', nameEn: 'Stomach Pain', nameHi: 'पेट दर्द', icon: 'Activity', selected: false },
  { id: 'chest_pain', nameEn: 'Chest Pain', nameHi: 'सीने में दर्द', icon: 'Heart', selected: false },
];

const DEFAULT_DOCUMENTS: ScannedDocument[] = [];

const KioskContext = createContext<KioskContextType | undefined>(undefined);

const DEFAULT_INTERVIEW_HISTORY: ClinicalInterviewHistory = {
  primarySymptoms: [],
  activeSymptomTree: 'general',
  duration: '',
  severity: '',
  associatedSymptoms: [],
  triggers: '',
  tailoredDetails: {},
  conversationTurn: 1,
  isComplete: false,
  rawTurnHistory: [],
};

export const KioskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [step, setStep] = useState<KioskStep>(1);
  const [careMode, setCareMode] = useState<CareMode>('allopathy');
  const [language, setLanguage] = useState<LanguageCode>('hi');
  
  const [patientData, setPatientData] = useState<PatientData>({
    abhaId: '',
    mobileNumber: '',
    name: '',
    age: undefined,
    gender: 'Male',
    identificationType: 'mobile',
    consentGiven: false,
  });

  const [symptoms, setSymptoms] = useState<Symptom[]>(DEFAULT_SYMPTOMS);
  const [documents, setDocuments] = useState<ScannedDocument[]>(DEFAULT_DOCUMENTS);
  const [interviewHistory, setInterviewHistory] = useState<ClinicalInterviewHistory>(DEFAULT_INTERVIEW_HISTORY);

  const [transcript, setTranscript] = useState<TranscriptItem[]>([
    {
      id: '1',
      sender: 'ai',
      text: 'Namaste! Main aapki MediKiosk AI assistant hoon. Aapko kya takleef hai? Kripya bolkar ya select karke batayein.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [accessibility, setAccessibility] = useState<AccessibilitySettings>({
    textSize: 'normal',
    highContrast: false,
    voiceGuidance: false,
    reduceMotion: false,
  });

  // Apply Accessibility to Document Body
  useEffect(() => {
    if (accessibility.highContrast) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }

    if (accessibility.reduceMotion) {
      document.body.classList.add('reduce-motion');
    } else {
      document.body.classList.remove('reduce-motion');
    }
  }, [accessibility]);

  const toggleSymptom = (id: string) => {
    setSymptoms((prev) =>
      prev.map((s) => (s.id === id ? { ...s, selected: !s.selected } : s))
    );
  };

  const setSymptomSelected = (id: string, isSelected: boolean) => {
    setSymptoms((prev) =>
      prev.map((s) => (s.id === id ? { ...s, selected: isSelected } : s))
    );
  };

  const addCustomSymptom = (name: string) => {
    const newSym: Symptom = {
      id: `custom-${Date.now()}`,
      nameEn: name,
      nameHi: name,
      icon: 'PlusCircle',
      selected: true,
    };
    setSymptoms((prev) => [...prev, newSym]);
  };

  const addDocument = (doc: ScannedDocument) => {
    setDocuments((prev) => [doc, ...prev]);
  };

  const removeDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const addTranscriptMessage = (sender: 'ai' | 'patient', text: string) => {
    const newItem: TranscriptItem = {
      id: String(Date.now()),
      sender,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setTranscript((prev) => [...prev, newItem]);
    
    if (sender === 'ai' && accessibility.voiceGuidance) {
      speakText(text);
    }
  };

  const clearTranscript = () => {
    setTranscript([]);
  };

  const updateInterviewHistory = (updates: Partial<ClinicalInterviewHistory>) => {
    setInterviewHistory((prev) => ({
      ...prev,
      ...updates,
      rawTurnHistory: updates.rawTurnHistory ? updates.rawTurnHistory : prev.rawTurnHistory,
    }));
  };

  const resetInterviewHistory = () => {
    setInterviewHistory(DEFAULT_INTERVIEW_HISTORY);
  };

  const updateAccessibility = (settings: Partial<AccessibilitySettings>) => {
    setAccessibility((prev) => ({ ...prev, ...settings }));
  };

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const updateVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
      };

      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  const speakText = (text: string, langOverride?: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);

      const targetLang =
        langOverride ||
        (language === 'hi'
          ? 'hi-IN'
          : language === 'ta'
          ? 'ta-IN'
          : language === 'te'
          ? 'te-IN'
          : language === 'mr'
          ? 'mr-IN'
          : language === 'bn'
          ? 'bn-IN'
          : 'en-IN');

      utterance.lang = targetLang;
      const availableVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const langPrefix = targetLang.split('-')[0].toLowerCase();

      // Tier 1: Exact match for target language locale (e.g. 'en-IN', 'hi-IN')
      let selectedVoice = availableVoices.find((v) => {
        const vLang = v.lang.replace('_', '-').toLowerCase();
        return vLang === targetLang.toLowerCase();
      });

      // Tier 2: Match language prefix (e.g. 'en' for English, 'hi' for Hindi)
      if (!selectedVoice) {
        selectedVoice = availableVoices.find((v) => {
          const vLang = v.lang.replace('_', '-').toLowerCase();
          return vLang.startsWith(langPrefix);
        });
      }

      // Tier 3: Match voice name with target locale or prefix
      if (!selectedVoice) {
        selectedVoice = availableVoices.find((v) => {
          const name = v.name.toLowerCase();
          return name.includes(targetLang.toLowerCase()) || name.includes(langPrefix);
        });
      }

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const t = (key: string): string => {
    const langDict = TRANSLATIONS[language] || TRANSLATIONS['en'];
    return langDict[key] || TRANSLATIONS['en'][key] || key;
  };

  return (
    <KioskContext.Provider
      value={{
        step,
        setStep,
        careMode,
        setCareMode,
        language,
        setLanguage,
        patientData,
        setPatientData,
        symptoms,
        toggleSymptom,
        setSymptomSelected,
        addCustomSymptom,
        documents,
        addDocument,
        removeDocument,
        transcript,
        addTranscriptMessage,
        clearTranscript,
        interviewHistory,
        updateInterviewHistory,
        resetInterviewHistory,
        accessibility,
        updateAccessibility,
        speakText,
        t,
      }}
    >
      {children}
    </KioskContext.Provider>
  );
};

export const useKiosk = () => {
  const context = useContext(KioskContext);
  if (!context) {
    throw new Error('useKiosk must be used within a KioskProvider');
  }
  return context;
};
