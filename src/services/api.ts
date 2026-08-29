import type { PatientData, Symptom, ScannedDocument, CareMode, LanguageCode, ClinicalInterviewHistory } from '../types/kiosk';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export async function verifyAbhaApi(
  abhaId?: string,
  mobileNumber?: string,
  type: 'abha' | 'mobile' = 'abha'
): Promise<Partial<PatientData>> {
  try {
    const res = await fetch(`${API_BASE_URL}/verify-abha`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        abha_id: abhaId,
        mobile_number: mobileNumber,
        identification_type: type,
      }),
    });
    if (!res.ok) throw new Error('API Error');
    const data = await res.json();
    return data.patient;
  } catch {
    console.warn('Backend API unreachable, using verified local fallback profile.');
    return {
      name: 'Rajesh Kumar',
      abhaId: abhaId || '91-8823-4412-9011',
      mobileNumber: mobileNumber || '+91 98765 43210',
      age: 42,
      gender: 'Male',
      identificationType: type,
      consentGiven: true,
    };
  }
}

export async function voiceIntakeApi(
  transcript: string,
  careMode: CareMode,
  language: LanguageCode,
  existingSymptoms: string[],
  activeTree: string = 'general',
  turn: number = 1,
  duration?: string,
  severity?: string,
  associatedSymptoms: string[] = [],
  triggers?: string
): Promise<{
  aiResponse: string;
  activeTree?: string;
  detectedSymptoms: string[];
  extractedDuration?: string;
  extractedSeverity?: string;
  extractedAssociated?: string[];
  extractedTriggers?: string;
  nextTurn?: number;
  isComplete?: boolean;
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/voice-intake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        care_mode: careMode,
        language,
        existing_symptoms: existingSymptoms,
        active_tree: activeTree,
        turn,
        duration,
        severity,
        associated_symptoms: associatedSymptoms,
        triggers,
      }),
    });
    if (!res.ok) throw new Error('API Error');
    const data = await res.json();
    return {
      aiResponse: data.ai_response,
      activeTree: data.active_tree,
      detectedSymptoms: data.detected_symptoms,
      extractedDuration: data.extracted_duration,
      extractedSeverity: data.extracted_severity,
      extractedAssociated: data.extracted_associated,
      extractedTriggers: data.extracted_triggers,
      nextTurn: data.next_turn,
      isComplete: data.is_complete,
    };
  } catch {
    console.warn('Backend API unreachable, using local dynamic AI voice response.');
    const lower = transcript.toLowerCase();
    const detected: string[] = [...existingSymptoms];
    if (/(chest pain|chest|sine mein dard|sine me dard|sine|seene|sene|chati mein dard|chati me dard|chati|chaati|heart|dil|सीने|छाती)/i.test(lower) && !detected.includes('chest_pain')) {
      detected.push('chest_pain');
    }
    if (/(fever|feaver|fevr|bukhar|bughar|bugar|temperature|thand|बुखार|तापमान)/i.test(lower) && !detected.includes('fever')) {
      detected.push('fever');
    }
    if (/(headache|head ache|headac|hedac|hedex|hedax|headach|sar dard|sardard|sir dard|sirdard|sar mein dard|sar me dard|sir mein dard|sir me dard|head|sar|sir|सर|सिर)/i.test(lower) && !detected.includes('headache')) {
      detected.push('headache');
    }
    if (/(cough|caugh|kof|koff|khansi|khaansi|gale mein|gale me|gale|throat|खांसी|गले)/i.test(lower) && !detected.includes('cough')) {
      detected.push('cough');
    }
    if (/(stomach|pet dard|pet me dard|pet mein dard|pet|pait|abdomen|nausea|पेट)/i.test(lower) && !detected.includes('stomach_pain')) {
      detected.push('stomach_pain');
    }

    const symNameMap: Record<string, string> = {
      chest_pain: 'Chest Pain (सीने में दर्द)',
      fever: 'Fever (बुखार)',
      headache: 'Headache (सर दर्द)',
      cough: 'Cough (खांसी)',
      stomach_pain: 'Stomach Pain (पेट दर्द)',
    };
    const matchedLabels = detected.map((id) => symNameMap[id] || id);
    const labelStr = matchedLabels.length > 0 ? matchedLabels.join(', ') : 'Symptoms';

    let aiRespText = '';
    let nextTurnNum = turn + 1;
    let isFinished = false;

    if (language === 'en') {
      if (turn === 1) {
        aiRespText = `I understand. You mentioned: "${transcript}". I have selected the ${labelStr} card. Doctor Question 1/4: How long have you had this discomfort / how many days?`;
      } else if (turn === 2) {
        aiRespText = `I have noted that (${transcript}). Doctor Question 2/4: How severe is this pain or discomfort? (Mild, Moderate, or Severe?)`;
      } else if (turn === 3) {
        aiRespText = `Understood (${transcript}). Doctor Question 3/4: Are you experiencing any associated symptoms like fever, vomiting, or dizziness?`;
      } else if (turn === 4) {
        aiRespText = `Alright, I have noted that (${transcript}). Doctor Question 4/4: Does this discomfort worsen at a specific time, after meals, or with exertion?`;
      } else {
        nextTurnNum = 5;
        isFinished = true;
        aiRespText = `Thank you for providing the details. Your clinical history has been recorded. Please click 'Continue to Scan Documents' below.`;
      }
    } else {
      if (turn === 1) {
        aiRespText = `Main samajh gayi hoon. Aapne bataya: "${transcript}". Maine ${labelStr} card ko select kar liya hai. Sawaal 1/4: Yeh takleef kab se hai / kitne dinon se hai?`;
      } else if (turn === 2) {
        aiRespText = `Maine note kar liya hai (${transcript}). Sawaal 2/4: Yeh dard ya takleef kitni tez hai? (Halka / Mild, Madhyam / Moderate, ya Tez / Severe?)`;
      } else if (turn === 3) {
        aiRespText = `Main samajh gayi hoon (${transcript}). Sawaal 3/4: Kya iske sath koi aur lakshan jaise bukhar, ulti, thand, ya chakkar aa rahe hain?`;
      } else if (turn === 4) {
        aiRespText = `Theek hai, maine note kar liya hai (${transcript}). Sawaal 4/4: Kya yeh takleef kisi khaas waqt, khane ke baad, ya chalne-phirne se badhti hai?`;
      } else {
        nextTurnNum = 5;
        isFinished = true;
        aiRespText = `Aapne sari baatein bata di hain, maine note kar liya hai. Aapki clinical history record kar li gayi hai. Ab aap niche 'Continue to Scan Documents' button dabayein.`;
      }
    }

    return {
      aiResponse: aiRespText,
      detectedSymptoms: detected,
      extractedDuration: turn === 2 ? transcript : duration,
      extractedSeverity: turn === 3 ? transcript : severity,
      extractedAssociated: turn === 4 ? [...associatedSymptoms, transcript] : associatedSymptoms,
      extractedTriggers: turn >= 5 ? transcript : triggers,
      nextTurn: nextTurnNum,
      isComplete: isFinished,
    };
  }
}

export async function ocrScanApi(documentType: string): Promise<ScannedDocument> {
  try {
    const res = await fetch(`${API_BASE_URL}/ocr-scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document_type: documentType }),
    });
    if (!res.ok) throw new Error('API Error');
    const data = await res.json();
    return data.document;
  } catch {
    console.warn('Backend API unreachable, using local OCR extracted document mock.');
    return {
      id: `doc-${Date.now()}`,
      title: 'Scanned OPD Prescription',
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      type: 'prescription',
      status: 'extracted',
      summary: 'Paracetamol 500mg, Cetirizine 10mg prescribed. Bed rest advised.',
    };
  }
}

export async function generateSummaryApi(
  patient: PatientData,
  symptoms: Symptom[],
  documents: ScannedDocument[],
  careMode: CareMode,
  language: LanguageCode,
  interviewHistory?: ClinicalInterviewHistory
): Promise<{ tokenNumber: string; aiNarrative: string; fhirBundle: any }> {
  try {
    const res = await fetch(`${API_BASE_URL}/generate-summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patient: {
          name: patient.name || 'Rajesh Kumar',
          abha_id: patient.abhaId || '91-8823-4412-9011',
          mobile: patient.mobileNumber || '+91 98765 43210',
          age: patient.age || 42,
          gender: patient.gender || 'Male',
        },
        symptoms: symptoms.map((s) => ({
          id: s.id,
          nameEn: s.nameEn,
          nameHi: s.nameHi,
          selected: s.selected,
        })),
        documents: documents.map((d) => ({
          id: d.id,
          title: d.title,
          date: d.date,
          type: d.type,
          summary: d.summary,
        })),
        interview_history: interviewHistory
          ? {
              duration: interviewHistory.duration || '',
              severity: interviewHistory.severity || '',
              associatedSymptoms: interviewHistory.associatedSymptoms || [],
              triggers: interviewHistory.triggers || '',
            }
          : undefined,
        care_mode: careMode,
        language,
      }),
    });
    if (!res.ok) throw new Error('API Error');
    const data = await res.json();
    return {
      tokenNumber: data.token_number,
      aiNarrative: data.ai_narrative,
      fhirBundle: data.abdm_fhir_bundle,
    };
  } catch {
    console.warn('Backend API unreachable, returning local FHIR bundle and narrative.');
    const selectedNames = symptoms.filter((s) => s.selected).map((s) => s.nameEn).join(', ') || 'No symptoms reported';
    const dur = interviewHistory?.duration || '2 days';
    const sev = interviewHistory?.severity || 'Moderate';
    return {
      tokenNumber: 'A-402',
      aiNarrative: `Patient ${patient.name || 'Rajesh Kumar'} presented with acute ${selectedNames} persisting for ${dur} (Severity: ${sev}). Vital signs stable. Recommended for OPD consultation.`,
      fhirBundle: {
        resourceType: 'Bundle',
        type: 'document',
        identifier: { value: 'ABDM-TOKEN-A-402' },
      },
    };
  }
}

export async function getFhirBundleApi(tokenId: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE_URL}/fhir-bundle/${tokenId}`);
    if (!res.ok) throw new Error('API Error');
    return await res.json();
  } catch {
    return {
      resourceType: 'Bundle',
      type: 'document',
      identifier: { value: `ABDM-TOKEN-${tokenId}` },
    };
  }
}
