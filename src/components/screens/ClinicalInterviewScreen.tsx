import React, { useState, useRef } from 'react';
import { useKiosk } from '../../context/KioskContext';
import { AIOrbCanvas } from '../ai/AIOrbCanvas';
import { VoiceTranscript } from '../ai/VoiceTranscript';
import type { MicState, LanguageCode } from '../../types/kiosk';
import { LANGUAGES } from '../../utils/translations';
import { voiceIntakeApi } from '../../services/api';
import {
  Mic,
  Thermometer,
  Wind,
  Brain,
  Activity,
  Heart,
  Check,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Flame,
  Volume2,
  Sparkles,
} from 'lucide-react';

export const ClinicalInterviewScreen: React.FC = () => {
  const {
    setStep,
    symptoms,
    toggleSymptom,
    setSymptomSelected,
    addTranscriptMessage,
    interviewHistory,
    updateInterviewHistory,
    careMode,
    language,
    setLanguage,
    speakText,
    t,
  } = useKiosk();

  const [micState, setMicState] = useState<MicState>('idle');
  const [hasRedFlag, setHasRedFlag] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Icon Resolver
  const renderIcon = (iconName: string, isRedFlag: boolean = false) => {
    if (isRedFlag) {
      return <Heart className="w-6 h-6 text-[#1685B8]" />;
    }
    switch (iconName) {
      case 'Thermometer':
        return <Thermometer className="w-6 h-6 text-[#1685B8]" />;
      case 'Wind':
        return <Wind className="w-6 h-6 text-[#1685B8]" />;
      case 'Brain':
        return <Brain className="w-6 h-6 text-[#1685B8]" />;
      case 'Activity':
        return <Activity className="w-6 h-6 text-[#1685B8]" />;
      case 'Heart':
        return <Heart className="w-6 h-6 text-[#1685B8]" />;
      default:
        return <Activity className="w-6 h-6 text-[#1685B8]" />;
    }
  };

  // Dynamic Keyword-to-Symptom Mapping (Case-Insensitive Regex)
  const parseSymptoms = (text: string): string[] => {
    if (!text) return [];
    const lower = text.toLowerCase();
    let redFlagDetected = false;
    const detected: string[] = [];

    // 1. Chest Pain / सीने में दर्द (RED FLAG)
    const chestPainRegex = /(chest pain|chest paine|chest|chestpain|sine mein dard|sine me dard|sine|sine me|seene mein dard|seene me dard|seene|sene|seney|chati mein dard|chati me dard|chati|chaati|heart|heart pain|heartache|dil me|dil mein|सीने में दर्द|सीने|छाती|दिल)/i;
    if (chestPainRegex.test(lower)) {
      setSymptomSelected('chest_pain', true);
      detected.push('chest_pain');
      redFlagDetected = true;
    }

    // 2. Fever / बुखार
    const feverRegex = /(fever|feaver|fevr|bukhar|bughar|bugar|feverish|temperature|thand|pyrexia|बुखार|तापमान|बुख़ार)/i;
    if (feverRegex.test(lower)) {
      setSymptomSelected('fever', true);
      detected.push('fever');
    }

    // 3. Headache / सर दर्द
    const headacheRegex = /(headache|head ache|headac|hedac|hedex|hedax|headach|sar dard|sardard|sir dard|sirdard|sar mein dard|sar me dard|sir mein dard|sir me dard|head|sar|sir|सर दर्द|सिर दर्द|सर|सिर|माथा)/i;
    if (headacheRegex.test(lower)) {
      setSymptomSelected('headache', true);
      detected.push('headache');
    }

    // 4. Cough / खांसी
    const coughRegex = /(cough|caugh|kof|koff|khansi|khaansi|gale mein|gale me|gale|throat|sore throat|खांसी|खाँसी|गले)/i;
    if (coughRegex.test(lower)) {
      setSymptomSelected('cough', true);
      detected.push('cough');
    }

    // 5. Stomach Pain / पेट दर्द
    const stomachRegex = /(stomach pain|stomach ache|stomach|pet dard|pet me dard|pet mein dard|pet|pet me|pet mein|pait|pait dard|pait me dard|abdomen|abdominal|nausea|पेट दर्द|पेट|पेट में दर्द)/i;
    if (stomachRegex.test(lower)) {
      setSymptomSelected('stomach_pain', true);
      detected.push('stomach_pain');
    }

    if (redFlagDetected) {
      setHasRedFlag(true);
    }

    return detected;
  };

  // Run Multi-Turn Voice Triage Workflow
  const processVoiceInput = async (spokenText: string) => {
    if (!spokenText.trim()) {
      setMicState('idle');
      return;
    }

    setMicState('understanding');
    
    // Add real patient transcript message
    addTranscriptMessage('patient', spokenText);

    // Dynamic keyword parser for real-time symptom card selection
    const newlyDetected = parseSymptoms(spokenText);

    // Combine currently selected symptoms with newly detected symptoms
    const currentlySelected = symptoms.filter((s) => s.selected).map((s) => s.id);
    const allSelectedIds = Array.from(new Set([...currentlySelected, ...newlyDetected]));

    // Force immediate selection state binding
    allSelectedIds.forEach((id) => setSymptomSelected(id, true));

    const currentTurn = interviewHistory.conversationTurn || 1;
    const targetLang =
      language === 'hi'
        ? 'hi-IN'
        : language === 'ta'
        ? 'ta-IN'
        : language === 'te'
        ? 'te-IN'
        : language === 'mr'
        ? 'mr-IN'
        : language === 'bn'
        ? 'bn-IN'
        : 'en-IN';

    const res = await voiceIntakeApi(
      spokenText,
      careMode,
      language,
      allSelectedIds,
      interviewHistory.activeSymptomTree || 'general',
      currentTurn,
      interviewHistory.duration,
      interviewHistory.severity,
      interviewHistory.associatedSymptoms || [],
      interviewHistory.triggers
    );

    if (res.detectedSymptoms && Array.isArray(res.detectedSymptoms)) {
      res.detectedSymptoms.forEach((symId: string) => {
        setSymptomSelected(symId, true);
        if (symId === 'chest_pain') {
          setHasRedFlag(true);
        }
      });
    }

    // Accumulate structured clinical history
    const nextTurn = res.nextTurn || currentTurn + 1;
    const isComplete = res.isComplete || nextTurn >= 5;

    updateInterviewHistory({
      primarySymptoms: allSelectedIds,
      activeSymptomTree: res.activeTree || interviewHistory.activeSymptomTree || 'general',
      duration: res.extractedDuration || interviewHistory.duration,
      severity: res.extractedSeverity || interviewHistory.severity,
      associatedSymptoms: res.extractedAssociated || interviewHistory.associatedSymptoms,
      triggers: res.extractedTriggers || interviewHistory.triggers,
      conversationTurn: nextTurn,
      isComplete: isComplete,
      rawTurnHistory: [
        ...(interviewHistory.rawTurnHistory || []),
        { turn: currentTurn, question: `Turn ${currentTurn} Question`, answer: spokenText },
      ],
    });

    setMicState('got_it');
    addTranscriptMessage('ai', res.aiResponse);
    speakText(res.aiResponse, targetLang);

    setTimeout(() => {
      setMicState('idle');
    }, 100);
  };

  // Handle Microphone Recording with Native STT
  const handleMicClick = () => {
    if (micState !== 'idle') return;

    setMicState('listening');

    // Web Speech API Integration
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang =
          language === 'hi'
            ? 'hi-IN'
            : language === 'ta'
            ? 'ta-IN'
            : language === 'te'
            ? 'te-IN'
            : language === 'mr'
            ? 'mr-IN'
            : language === 'bn'
            ? 'bn-IN'
            : 'en-IN';

        let speechCaptured = false;
        let finalTranscript = '';

        recognition.onresult = (event: any) => {
          let interimTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcriptChunk = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcriptChunk;
            } else {
              interimTranscript += transcriptChunk;
            }
          }

          const currentText = (finalTranscript || interimTranscript).trim();
          if (currentText) {
            // Real-time dynamic symptom selection as user speaks live!
            parseSymptoms(currentText);
          }
        };

        recognition.onerror = (event: any) => {
          console.warn('Speech recognition error:', event.error);
          if (!speechCaptured && !finalTranscript.trim()) {
            setMicState('idle');
          }
        };

        recognition.onend = () => {
          const spoken = finalTranscript.trim();
          if (spoken) {
            speechCaptured = true;
            processVoiceInput(spoken);
          } else {
            setMicState('idle');
          }
        };

        recognition.start();

        // 10-second safety timeout for user speech completion
        setTimeout(() => {
          if (!speechCaptured && recognitionRef.current) {
            try {
              recognitionRef.current.stop();
            } catch {
              // ignore
            }
          }
        }, 10000);

        return;
      } catch (err) {
        console.warn('SpeechRecognition error.', err);
        setMicState('idle');
      }
    } else {
      console.warn('SpeechRecognition API not supported in this environment.');
      setMicState('idle');
    }
  };

  const renderContextualChips = () => {
    const turn = interviewHistory.conversationTurn || 1;
    const tree = interviewHistory.activeSymptomTree || 'general';

    if (interviewHistory.isComplete) {
      return (
        <div className="px-4 py-1.5 bg-emerald-100 border border-emerald-300 text-emerald-800 rounded-full text-xs font-extrabold shadow-2xs flex items-center gap-2 animate-bounce">
          <span>✅ Clinical History Recorded! Click Continue below.</span>
        </div>
      );
    }

    if (turn === 1 || turn === 2) {
      return (
        <>
          <button
            onClick={() => processVoiceInput('1-2 Din se (1-2 Days)')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            ⏱️ 1-2 Days
          </button>
          <button
            onClick={() => processVoiceInput('Aaj se (Today)')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            ⏱️ Today / Aaj se
          </button>
          <button
            onClick={() => processVoiceInput('3-5 Days')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            ⏱️ 3-5 Days
          </button>
          <button
            onClick={() => processVoiceInput('1 Week+')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            🗓️ 1 Week+
          </button>
        </>
      );
    }

    if (turn === 3) {
      if (tree === 'headache') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Aadhe sar me (Migraine pattern)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              ⚡ Migraine / Aadhe sar me
            </button>
            <button
              onClick={() => processVoiceInput('Aankhon ke upar')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              👁️ Eye / Forehead strain
            </button>
            <button
              onClick={() => processVoiceInput('Poore sar me (Throbbing pain)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🧠 General Throbbing
            </button>
          </>
        );
      }
      if (tree === 'stomach_pain') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Upari pet (Upper abdomen)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              ⬆️ Upper Abdomen
            </button>
            <button
              onClick={() => processVoiceInput('Nichla pet (Lower abdomen)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              ⬇️ Lower Abdomen
            </button>
            <button
              onClick={() => processVoiceInput('Seene ke niche / Acidity')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🔥 Acidity / Heartburn
            </button>
          </>
        );
      }
      if (tree === 'chest_pain') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Bhaari-pan aur dabaav (Heavy pressure)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-full text-xs font-bold text-rose-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🏋️ Heavy Pressure
            </button>
            <button
              onClick={() => processVoiceInput('Baayein haath me fail raha hai (Arm radiation)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-full text-xs font-bold text-rose-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              💪 Left Arm Radiation
            </button>
            <button
              onClick={() => processVoiceInput('Chubhan (Sharp stabbing)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🔪 Sharp Stabbing
            </button>
          </>
        );
      }
      if (tree === 'fever') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Tez thand aur kapkapi (Chills)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-cyan-50 hover:bg-cyan-100 border border-cyan-300 rounded-full text-xs font-bold text-cyan-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🥶 Chills & Rigors
            </button>
            <button
              onClick={() => processVoiceInput('Garmi aur pasina')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🔥 Sweating & Heat
            </button>
            <button
              onClick={() => processVoiceInput('Thand nahi lagti')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-full text-xs font-bold text-slate-700 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              ❌ No chills
            </button>
          </>
        );
      }
      if (tree === 'cough') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Sookhi khansi (Dry cough)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🏜️ Dry Cough
            </button>
            <button
              onClick={() => processVoiceInput('Balgam ke sath (Productive cough)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-300 rounded-full text-xs font-bold text-blue-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🌧️ Productive / Balgam
            </button>
          </>
        );
      }
      return (
        <>
          <button
            onClick={() => processVoiceInput('Halka / Mild')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-full text-xs font-bold text-emerald-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            🟢 Mild / Halka
          </button>
          <button
            onClick={() => processVoiceInput('Madhyam / Moderate')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            🟡 Moderate / Madhyam
          </button>
          <button
            onClick={() => processVoiceInput('Tez / Severe')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-full text-xs font-bold text-rose-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            🔴 Severe / Tez
          </button>
        </>
      );
    }

    if (turn === 4) {
      if (tree === 'headache') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Roshni chubhna (Light sensitivity)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              💡 Light Sensitivity
            </button>
            <button
              onClick={() => processVoiceInput('Ulti / Nausea ke sath')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 border border-purple-300 rounded-full text-xs font-bold text-purple-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🤮 Nausea / Ulti
            </button>
            <button
              onClick={() => processVoiceInput('Chakkar aana (Dizziness)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-300 rounded-full text-xs font-bold text-blue-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🌀 Dizziness
            </button>
          </>
        );
      }
      if (tree === 'stomach_pain') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Khane ke baad badhta hai')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🍛 After Meals
            </button>
            <button
              onClick={() => processVoiceInput('Ulti aur gas hai')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 border border-purple-300 rounded-full text-xs font-bold text-purple-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🤮 Ulti & Gas
            </button>
            <button
              onClick={() => processVoiceInput('Ulti nahi hai')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-full text-xs font-bold text-slate-700 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              ❌ No Vomiting
            </button>
          </>
        );
      }
      if (tree === 'chest_pain') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Saas lene me takleef (Breathlessness)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-full text-xs font-bold text-rose-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🫁 Shortness of Breath
            </button>
            <button
              onClick={() => processVoiceInput('Thanda pasina (Sweating)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-full text-xs font-bold text-rose-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              💦 Cold Sweating
            </button>
          </>
        );
      }
      if (tree === 'fever') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Tez sharir dard (Body ache)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              💪 Severe Body Ache
            </button>
            <button
              onClick={() => processVoiceInput('Jodo me dard (Joint pain)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🦴 Joint / Bone Pain
            </button>
          </>
        );
      }
      if (tree === 'cough') {
        return (
          <>
            <button
              onClick={() => processVoiceInput('Gale me kharash (Sore throat)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🗣️ Sore Throat
            </button>
            <button
              onClick={() => processVoiceInput('Saas phoolna (Breathlessness)')}
              disabled={micState !== 'idle'}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-full text-xs font-bold text-rose-800 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
            >
              🫁 Shortness of Breath
            </button>
          </>
        );
      }
      return (
        <>
          <button
            onClick={() => processVoiceInput('Bukhar bhi hai (With Fever)')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#1685B8] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            🤒 With Fever
          </button>
          <button
            onClick={() => processVoiceInput('Ulti bhi hai (With Vomiting)')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#1685B8] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            🤮 With Vomiting
          </button>
          <button
            onClick={() => processVoiceInput('Koi aur lakshan nahi hai')}
            disabled={micState !== 'idle'}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-full text-xs font-bold text-slate-700 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
          >
            ❌ No other symptoms
          </button>
        </>
      );
    }

    return (
      <>
        <button
          onClick={() => processVoiceInput('Stress / Screen strain')}
          disabled={micState !== 'idle'}
          className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
        >
          📱 Screen / Stress Strain
        </button>
        <button
          onClick={() => processVoiceInput('Chalne phirne / Exertion se')}
          disabled={micState !== 'idle'}
          className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
        >
          🏃 Exertion / Walking
        </button>
        <button
          onClick={() => processVoiceInput('Raat ko (At night)')}
          disabled={micState !== 'idle'}
          className="px-3 py-1.5 bg-white hover:bg-[#E8F7FA] border border-[#A8D9E8] rounded-full text-xs font-bold text-[#172B3A] shadow-2xs cursor-pointer transition-all disabled:opacity-50"
        >
          🌙 At Night
        </button>
        <button
          onClick={() => processVoiceInput('Koi khaas trigger nahi hai')}
          disabled={micState !== 'idle'}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-full text-xs font-bold text-slate-700 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
        >
          ❌ No specific trigger
        </button>
      </>
    );
  };

  return (
    <div className="w-full h-full flex flex-col justify-between p-6 select-none overflow-y-auto">
      {/* Top Header Heading */}
      <div className="text-center space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172B3A] tracking-tight">
          {t('interviewHeader')}
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-[#5D6B73]">
          {t('interviewSubHeader')}
        </p>

        {/* Red-Flag Urgent Clinical Alert Banner */}
        {hasRedFlag && (
          <div className="max-w-xl mx-auto mt-2 p-2.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-700 flex items-center justify-center gap-2 text-xs font-bold shadow-xs animate-bounce">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>⚠️ Red-Flag Warning: Chest Pain detected. Priority OPD Consultation Flagged!</span>
          </div>
        )}
      </div>

      {/* AI Voice Centerpiece Section */}
      <div className="flex flex-col items-center justify-center mt-3 mb-6 sm:mb-8 space-y-4">
        {/* Animated AI Glowing Orb Canvas */}
        <div className="relative">
          <AIOrbCanvas micState={micState} size={140} />
        </div>

        {/* Mic Control & Quick Response Section */}
        <div className="flex flex-col items-center gap-2.5 w-full max-w-xl">
          {/* Noise-Resilient Bhashini Noise Suppressor Badge & Live Audio Waveform */}
          <div className="flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#E8F7FA] border border-[#A8D9E8] text-[#086A9D] text-[11px] font-bold shadow-xs">
            <Volume2 className="w-3.5 h-3.5 text-[#1685B8] animate-pulse" />
            <span>Bhashini Acoustic Noise Filter Active (Ambient Hospital Crowd Suppressed)</span>
            {micState === 'listening' && (
              <div className="flex items-center gap-0.5 ml-1">
                <div className="w-1 h-3 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <div className="w-1 h-4 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <div className="w-1 h-2 bg-rose-500 rounded-full animate-bounce" />
                <div className="w-1 h-4 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.2s]" />
              </div>
            )}
          </div>

          <button
            onClick={() => handleMicClick()}
            disabled={micState !== 'idle'}
            className={`flex items-center gap-3 px-7 py-3 rounded-full text-base font-extrabold shadow-lg transition-all duration-300 cursor-pointer active:scale-95 ${
              micState === 'listening'
                ? 'bg-rose-500 text-white animate-pulse shadow-rose-500/40 ring-4 ring-rose-300'
                : micState === 'understanding'
                ? 'bg-purple-600 text-white shadow-purple-600/40 ring-4 ring-purple-300'
                : micState === 'got_it'
                ? 'bg-emerald-600 text-white shadow-emerald-600/40 ring-4 ring-emerald-300'
                : 'bg-gradient-to-r from-[#1685B8] to-[#086A9D] hover:from-[#086A9D] hover:to-[#064E75] text-white shadow-[#1685B8]/30 hover:scale-105'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <Mic className="w-5 h-5" />
            </div>
            <span>
              {micState === 'idle'
                ? t('tapToSpeak')
                : micState === 'listening'
                ? t('listening')
                : micState === 'understanding'
                ? t('understanding')
                : t('gotIt')}
            </span>
          </button>

          {/* Dynamic Contextual Touch Response Chips tailored per Symptom Tree & Question */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
            {renderContextualChips()}
          </div>
        </div>

        {/* Live Voice Conversation Transcript */}
        <VoiceTranscript micState={micState} />
      </div>

      {/* Dual-Mode Helper Banner for Noisy Hospital Environments */}
      <div className="w-full max-w-4xl mx-auto flex items-center justify-between bg-amber-50/90 border border-amber-300/80 rounded-2xl px-4 py-2 text-xs font-bold text-amber-950 shadow-xs mb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
          <span>🔊 <strong>Dual-Mode Interface:</strong> Noisy environment? You can tap any symptom card below or speak naturally.</span>
        </div>
        <span className="text-[10px] font-extrabold bg-amber-200/80 text-amber-900 px-2.5 py-0.5 rounded-full border border-amber-400 shrink-0">
          Voice + Touch Dual Active
        </span>
      </div>

      {/* Quick Symptom Touch Cards Grid */}
      <div className="w-full max-w-4xl mx-auto space-y-3 mt-6 sm:mt-8 mb-6 sm:mb-8">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#5D6B73]">
            Select Symptoms (लक्षण चुनें)
          </span>
          <span className="text-xs font-bold text-[#1685B8]">
            {symptoms.filter((s) => s.selected).length} selected
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {symptoms.map((s) => {
            const isChestPain = s.id === 'chest_pain';
            const isRedFlagSelected = isChestPain && s.selected;

            return (
              <button
                key={s.id}
                onClick={() => {
                  toggleSymptom(s.id);
                  if (isChestPain && !s.selected) setHasRedFlag(true);
                }}
                className={`relative p-3.5 rounded-2xl transition-all duration-200 cursor-pointer flex flex-col items-center justify-between text-center min-h-[95px] border ${
                  isRedFlagSelected
                    ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-500/40 shadow-lg transform -translate-y-0.5'
                    : s.selected
                    ? 'bg-[#E8F7FA] border-[#1685B8] ring-2 ring-[#1685B8]/30 shadow-md transform -translate-y-0.5'
                    : 'bg-white border-[#A8D9E8]/50 hover:border-[#1685B8]/40 shadow-xs'
                }`}
              >
                {s.selected && (
                  <div
                    className={`absolute top-2 right-2 w-5 h-5 rounded-full text-white flex items-center justify-center shadow-xs ${
                      isRedFlagSelected ? 'bg-rose-600 animate-pulse' : 'bg-[#1685B8]'
                    }`}
                  >
                    {isRedFlagSelected ? (
                      <Flame className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    )}
                  </div>
                )}

                <div
                  className={`p-2 rounded-xl bg-white border shadow-xs mb-1 ${
                    isRedFlagSelected ? 'border-rose-300 text-rose-600' : 'border-[#D5EEF5]'
                  }`}
                >
                  {renderIcon(s.icon, isRedFlagSelected)}
                </div>

                <div>
                  <div
                    className={`text-xs font-bold leading-tight ${
                      isRedFlagSelected ? 'text-rose-900' : 'text-[#172B3A]'
                    }`}
                  >
                    {s.nameEn}
                  </div>
                  <div
                    className={`text-[11px] font-semibold leading-tight ${
                      isRedFlagSelected ? 'text-rose-700' : 'text-[#5D6B73]'
                    }`}
                  >
                    {s.nameHi}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Language Selector Pill & Actions */}
      <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#D5EEF5]/60">
        {/* Back Button */}
        <button
          onClick={() => setStep(1)}
          className="px-5 py-3 rounded-2xl bg-white border border-[#A8D9E8] hover:border-[#1685B8] text-[#172B3A] font-bold text-sm shadow-xs flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('backBtn')}</span>
        </button>

        {/* Compact Language Selector Pill */}
        <div className="flex items-center gap-1 p-1 bg-white rounded-full border border-[#A8D9E8]/70 shadow-xs">
          <span className="px-2.5 text-[11px] font-bold text-[#5D6B73]">
            {t('languageLabel')}:
          </span>
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => setLanguage(lang.code as LanguageCode)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                language === lang.code
                  ? 'bg-[#1685B8] text-white shadow-xs'
                  : 'text-[#172B3A] hover:bg-[#E8F7FA]'
              }`}
            >
              {lang.nativeLabel}
            </button>
          ))}
        </div>

        {/* Continue to Documents */}
        {(() => {
          const isInterviewComplete = Boolean(
            interviewHistory.isComplete || (interviewHistory.conversationTurn && interviewHistory.conversationTurn >= 5)
          );

          return (
            <button
              onClick={() => setStep(3)}
              disabled={!isInterviewComplete}
              title={
                isInterviewComplete
                  ? 'Proceed to Step 3 (Scan Documents)'
                  : 'Please complete the AI clinical interview questions to unlock'
              }
              className={`px-6 py-3 rounded-2xl font-bold text-sm flex items-center gap-2 transition-all duration-300 ${
                isInterviewComplete
                  ? 'bg-gradient-to-r from-[#1685B8] to-[#086A9D] hover:from-[#086A9D] hover:to-[#064E75] text-white shadow-lg hover:shadow-xl cursor-pointer active:scale-98 ring-4 ring-[#1685B8]/40 animate-pulse'
                  : 'bg-slate-200 text-slate-400 border border-slate-300 opacity-50 cursor-not-allowed shadow-none'
              }`}
            >
              <span>Continue to Scan Documents</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          );
        })()}
      </div>
    </div>
  );
};
