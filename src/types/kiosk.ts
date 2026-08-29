export type KioskStep = 1 | 2 | 3 | 4;

export type CareMode = 'allopathy' | 'ayush';

export type LanguageCode = 'en' | 'hi' | 'mr' | 'bn' | 'ta' | 'te';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
}

export interface PatientData {
  abhaId?: string;
  mobileNumber?: string;
  name?: string;
  age?: number;
  gender?: string;
  identificationType: 'abha' | 'mobile' | 'guest';
  consentGiven: boolean;
}

export interface Symptom {
  id: string;
  nameEn: string;
  nameHi: string;
  icon: string;
  selected: boolean;
  category?: string;
}

export interface ScannedDocument {
  id: string;
  title: string;
  date: string;
  type: 'prescription' | 'lab_report' | 'consultation';
  status: 'scanning' | 'reading' | 'extracted';
  summary: string;
  filePreviewUrl?: string;
}

export interface AccessibilitySettings {
  textSize: 'normal' | 'large' | 'xlarge';
  highContrast: boolean;
  voiceGuidance: boolean;
  reduceMotion: boolean;
}

export type MicState = 'idle' | 'listening' | 'understanding' | 'got_it';

export interface TurnHistoryItem {
  turn: number;
  question: string;
  answer: string;
}

export interface ClinicalInterviewHistory {
  primarySymptoms: string[];
  activeSymptomTree?: 'headache' | 'stomach_pain' | 'chest_pain' | 'fever' | 'cough' | 'general' | string;
  duration?: string;
  severity?: 'Mild' | 'Moderate' | 'Severe' | string;
  associatedSymptoms?: string[];
  triggers?: string;
  tailoredDetails?: Record<string, string>;
  conversationTurn: number;
  isComplete?: boolean;
  rawTurnHistory: TurnHistoryItem[];
}
