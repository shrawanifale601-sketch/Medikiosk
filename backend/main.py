import re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime
try:
    from backend.fhir_converter import create_abdm_fhir_bundle
except ModuleNotFoundError:
    from fhir_converter import create_abdm_fhir_bundle

app = FastAPI(
    title="MediKiosk AI Healthcare Backend",
    description="FastAPI backend for ABHA verification, Voice-AI triage, OCR scanning, and ABDM FHIR Bundle generation.",
    version="1.0.0"
)

# Enable CORS for React Frontend (localhost:5173 / localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Shared In-Memory Storage for Demo
FHIR_BUNDLES: Dict[str, Dict[str, Any]] = {}

# --- Pydantic Data Models ---
class AbhaVerifyRequest(BaseModel):
    abha_id: Optional[str] = None
    mobile_number: Optional[str] = None
    identification_type: str = "abha"

class VoiceIntakeRequest(BaseModel):
    transcript: str
    care_mode: str = "allopathy"
    language: str = "en"
    existing_symptoms: List[str] = []
    active_tree: Optional[str] = "general"
    turn: int = 1
    duration: Optional[str] = None
    severity: Optional[str] = None
    associated_symptoms: List[str] = []
    triggers: Optional[str] = None

class OcrScanRequest(BaseModel):
    document_type: str = "prescription"
    file_name: Optional[str] = None

class PatientInfo(BaseModel):
    name: str = "Rajesh Kumar"
    abha_id: str = "91-8823-4412-9011"
    mobile: str = "+91 98765 43210"
    age: int = 42
    gender: str = "Male"

class SymptomInfo(BaseModel):
    id: str
    nameEn: str
    nameHi: str
    selected: bool = True

class DocumentInfo(BaseModel):
    id: str
    title: str
    date: str
    type: str
    summary: str

class InterviewHistoryInfo(BaseModel):
    activeTree: Optional[str] = "general"
    duration: Optional[str] = ""
    severity: Optional[str] = ""
    associatedSymptoms: List[str] = []
    triggers: Optional[str] = ""

class GenerateSummaryRequest(BaseModel):
    patient: PatientInfo
    symptoms: List[SymptomInfo]
    documents: List[DocumentInfo]
    interview_history: Optional[InterviewHistoryInfo] = None
    care_mode: str = "allopathy"
    language: str = "en"

# Static File Serving for React Frontend (dist/ directory)
import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST_DIR = os.path.join(BASE_DIR, "dist")

if os.path.exists(DIST_DIR):
    app.mount("/assets", StaticFiles(directory=os.path.join(DIST_DIR, "assets")), name="assets")

    @app.get("/")
    def read_root():
        index_path = os.path.join(DIST_DIR, "index.html")
        if os.path.exists(index_path):
            return FileResponse(index_path)
        return {"status": "online", "message": "dist/index.html not found"}

    @app.get("/api/health")
    def api_health():
        return {
            "status": "online",
            "service": "MediKiosk AI Backend",
            "abdm_compliant": True,
            "timestamp": datetime.now().isoformat()
        }
else:
    @app.get("/")
    def read_root():
        return {
            "status": "online",
            "service": "MediKiosk AI Backend",
            "abdm_compliant": True,
            "message": "Frontend build directory 'dist' not found. Run 'npm run build' or run.py to serve the full kiosk UI.",
            "timestamp": datetime.now().isoformat()
        }

@app.post("/api/verify-abha")
def verify_abha(req: AbhaVerifyRequest):
    """
    Verifies patient ABHA ID or Mobile Number with ABDM registry simulation.
    """
    if req.identification_type == "abha" and req.abha_id:
        return {
            "status": "verified",
            "abdm_verified": True,
            "patient": {
                "abhaId": req.abha_id,
                "name": "Rajesh Kumar",
                "age": 42,
                "gender": "Male",
                "mobileNumber": "+91 98765 43210",
                "address": "Block B, Sector 62, Noida, UP",
                "identificationType": "abha",
                "consentGiven": True
            },
            "message": "ABHA ID verified via ABDM central directory."
        }
    else:
        mobile = req.mobile_number or "+91 98765 43210"
        return {
            "status": "verified",
            "abdm_verified": True,
            "patient": {
                "abhaId": "91-8823-4412-9011",
                "mobileNumber": mobile,
                "name": "Rajesh Kumar",
                "age": 42,
                "gender": "Male",
                "identificationType": "mobile",
                "consentGiven": True
            },
            "message": "Mobile OTP verified. Linked to ABHA #91-8823-4412-9011."
        }

@app.post("/api/voice-intake")
def voice_intake(req: VoiceIntakeRequest):
    """
    Processes spoken or typed symptom text dynamically and returns clinical triage advice responding directly to patient input.
    """
    text = req.transcript.strip()
    text_lower = text.lower()
    
    detected_symptoms = list(req.existing_symptoms)

    # Dynamic Symptom Keyword Extractor with Expanded Bilingual Matching
    if re.search(r"(chest pain|chest|sine mein dard|sine me dard|sine|seene|sene|chati mein dard|chati me dard|chati|chaati|heart|dil|सीने|छाती)", text_lower):
        if "chest_pain" not in detected_symptoms:
            detected_symptoms.append("chest_pain")

    if re.search(r"(fever|feaver|fevr|bukhar|bughar|bugar|temperature|thand|बुखार|तापमान)", text_lower):
        if "fever" not in detected_symptoms:
            detected_symptoms.append("fever")

    if re.search(r"(headache|head ache|headac|hedac|hedex|hedax|headach|sar dard|sardard|sir dard|sirdard|sar mein dard|sar me dard|sir mein dard|sir me dard|head|sar|sir|सर|सिर)", text_lower):
        if "headache" not in detected_symptoms:
            detected_symptoms.append("headache")

    if re.search(r"(cough|caugh|kof|koff|khansi|khaansi|gale mein|gale me|gale|throat|खांसी|खाँसी|गले)", text_lower):
        if "cough" not in detected_symptoms:
            detected_symptoms.append("cough")

    if re.search(r"(stomach|pet dard|pet me dard|pet mein dard|pet|pait|abdomen|nausea|पेट)", text_lower):
        if "stomach_pain" not in detected_symptoms:
            detected_symptoms.append("stomach_pain")

    sym_label_map = {
        "chest_pain": "Chest Pain (सीने में दर्द)",
        "fever": "Fever (बुखार)",
        "headache": "Headache (सर दर्द)",
        "cough": "Cough (खांसी)",
        "stomach_pain": "Stomach Pain (पेट दर्द)"
    }
    matched_labels = [sym_label_map[s] for s in detected_symptoms if s in sym_label_map]
    label_str = ", ".join(matched_labels) if matched_labels else "lakshan"

    # Clinical Questionnaire State Machine Parameter Extractors
    extracted_duration = req.duration or ""
    dur_match = re.search(r"(\d+\s*(?:day|days|din|hafte|week|weeks|ghante|hours|maintes|months))", text_lower)
    if dur_match:
        extracted_duration = dur_match.group(1)
    elif "aaj" in text_lower or "today" in text_lower:
        extracted_duration = "1 day (Today)"
    elif "do din" in text_lower or "2 days" in text_lower:
        extracted_duration = "2 days"

    extracted_severity = req.severity or ""
    if any(k in text_lower for k in ["tez", "severe", "bahut", "high", "bohot", "तेज़"]):
        extracted_severity = "Severe"
    elif any(k in text_lower for k in ["halka", "mild", "thoda", "kam", "हल्का"]):
        extracted_severity = "Mild"
    elif any(k in text_lower for k in ["moderate", "medium", "beech"]):
        extracted_severity = "Moderate"

    extracted_associated = list(req.associated_symptoms)
    if any(k in text_lower for k in ["bukhar", "fever", "temperature"]) and "Fever / Bukhar" not in extracted_associated:
        extracted_associated.append("Fever / Bukhar")
    if any(k in text_lower for k in ["ulti", "vomit", "nausea"]) and "Vomiting / Ulti" not in extracted_associated:
        extracted_associated.append("Vomiting / Ulti")
    if any(k in text_lower for k in ["chakkar", "dizzy"]) and "Dizziness / Chakkar" not in extracted_associated:
        extracted_associated.append("Dizziness / Chakkar")

    extracted_triggers = req.triggers or ""
    if any(k in text_lower for k in ["khana", "meal", "food"]):
        extracted_triggers = "After meals (Khana khane ke baad)"
    elif any(k in text_lower for k in ["chalne", "walk", "exertion"]):
        extracted_triggers = "With exertion / walking"
    elif any(k in text_lower for k in ["raat", "night"]):
        extracted_triggers = "At night"

    # Determine Active Symptom Tree based on detected symptoms
    active_tree = req.active_tree
    if not active_tree or active_tree == "general":
        if "chest_pain" in detected_symptoms:
            active_tree = "chest_pain"
        elif "stomach_pain" in detected_symptoms:
            active_tree = "stomach_pain"
        elif "headache" in detected_symptoms:
            active_tree = "headache"
        elif "fever" in detected_symptoms:
            active_tree = "fever"
        elif "cough" in detected_symptoms:
            active_tree = "cough"
        else:
            active_tree = "general"

    lang_code = req.language.lower() if req.language else "en"

    SYMPTOM_TREES = {
        "en": {
            "headache": {
                1: "How many days have you had this headache?",
                2: "Where and what type of pain is it? (Migraine/One-sided, forehead strain, or throbbing pain all over?)",
                3: "Do you also experience light sensitivity, nausea/vomiting, or dizziness?",
                4: "Does the pain get worse with stress, lack of sleep, or screen time?"
            },
            "stomach_pain": {
                1: "How many days have you had this stomach pain?",
                2: "Where is the pain located? (Upper abdomen, lower abdomen, or heartburn/acidity?)",
                3: "Does the pain worsen after eating, and do you have gas or vomiting?",
                4: "Do you have loose motions, constipation, or fever?"
            },
            "chest_pain": {
                1: "Alert: When did this chest pain start?",
                2: "How does the pain feel? (Heavy pressure, tightness, sharp stabbing, or radiating to left arm?)",
                3: "Are you experiencing shortness of breath or cold sweating?",
                4: "Does the pain worsen with walking, climbing stairs, or exertion?"
            },
            "fever": {
                1: "How many days have you had a fever and how high is it?",
                2: "Are you experiencing severe chills or shivering with the fever?",
                3: "Do you have severe body ache, joint pain, or headache?",
                4: "Do you have cough, sore throat, or skin rashes with the fever?"
            },
            "cough": {
                1: "How many days have you been coughing?",
                2: "What type of cough is it? (Dry cough or productive with phlegm?)",
                3: "Do you have sore throat, breathlessness, or chest wheezing?",
                4: "Does the cough get worse at night or with cold air/dust?"
            },
            "general": {
                1: "How long have you had this discomfort / how many days?",
                2: "How severe is this pain or discomfort? (Mild, Moderate, or Severe?)",
                3: "Are you experiencing any associated symptoms like fever, vomiting, chills, or dizziness?",
                4: "Does this discomfort worsen at a specific time, after meals, or with movement?"
            }
        },
        "hi": {
            "headache": {
                1: "Yeh sar dard kab se ho raha hai / kitne dinon se hai?",
                2: "Dard kis jagah aur kaisa hai? (Aadhe sar me/Migraine, aankhon ke upar, ya poore sar me?)",
                3: "Kya dard ke sath roshni chubhna (light sensitivity), ulti aana, ya chakkar aa rahe hain?",
                4: "Kya yeh dard stress/tension, neend na hone, ya screen dekhne se badhta hai?"
            },
            "stomach_pain": {
                1: "Yeh pet dard kitne dinon se ho raha hai?",
                2: "Pet me dard kis jagah ho raha hai? (Upari pet, nichle pet, ya seene ke niche/acidity?)",
                3: "Kya khana khane ke baad dard badhta hai, aur kya ulti ya gas ban rahi hai?",
                4: "Kya dasto (loose motion), kabz (constipation), ya bukhar ki bhi shikayat hai?"
            },
            "chest_pain": {
                1: "Alert: Yeh seene me dard kab se shuru hua hai?",
                2: "Dard kaisa mehsoos ho raha hai? (Bhaari-pan/dabaav, chubhan, ya baayein haath me fail raha hai?)",
                3: "Kya saas lene me takleef (shortness of breath) ya thanda pasina aa raha hai?",
                4: "Kya yeh dard chalne-phirne ya seedhi chadhne se badhta hai?"
            },
            "fever": {
                1: "Bukhar kitne dinon se hai aur kitna tez hai?",
                2: "Kya bukhar ke sath tez thand (chills) lag rahi hai ya kapkapi aati hai?",
                3: "Kya sharir me tez dard (body ache), jodo me dard, ya sar dard hai?",
                4: "Kya bukhar ke sath khansi, gale me kharash, ya rash (chhakatte) hain?"
            },
            "cough": {
                1: "Khansi kitne dinon se ho rahi hai?",
                2: "Khansi kaisi hai? (Sookhi khansi hai ya balgam aa raha hai?)",
                3: "Kya gale me kharash, saas phoolna, ya seene me sarsarahat hai?",
                4: "Kya khansi raat me ya thandi hawa/dhool se badhti hai?"
            },
            "general": {
                1: "Yeh takleef kab se hai / kitne dinon se hai?",
                2: "Yeh dard ya takleef kitni tez hai? (Halka / Mild, Madhyam / Moderate, ya Tez / Severe?)",
                3: "Kya iske sath koi aur lakshan jaise bukhar, ulti, thand, ya chakkar aa rahe hain?",
                4: "Kya yeh takleef kisi khaas waqt, khane ke baad, ya chalne-phirne se badhti hai?"
            }
        }
    }

    tree_lang = "en" if lang_code == "en" else "hi"
    q_map = SYMPTOM_TREES[tree_lang].get(active_tree, SYMPTOM_TREES[tree_lang]["general"])

    turn = req.turn
    is_complete = False
    next_turn = turn + 1

    if tree_lang == "en":
        if turn == 1:
            q1 = q_map[1]
            ai_response = f"I understand. You mentioned: '{text}'. I have selected the {label_str} card.\n\n❓ Doctor Question 1/4: {q1}"
        elif turn == 2:
            if not extracted_duration:
                extracted_duration = text
            q2 = q_map[2]
            ai_response = f"I have noted that ({extracted_duration}).\n\n❓ Doctor Question 2/4: {q2}"
        elif turn == 3:
            if not extracted_severity:
                extracted_severity = "Severe" if "severe" in text_lower else "Mild" if "mild" in text_lower else "Moderate"
            q3 = q_map[3]
            ai_response = f"Understood.\n\n❓ Doctor Question 3/4: {q3}"
        elif turn == 4:
            if text and not any(k in text_lower for k in ["no", "none", "nothing"]):
                if text not in extracted_associated:
                    extracted_associated.append(text)
            q4 = q_map[4]
            ai_response = f"Alright, I have noted that.\n\n❓ Doctor Question 4/4: {q4}"
        else:
            if not extracted_triggers:
                extracted_triggers = text
            is_complete = True
            next_turn = 5
            assoc_str = ", ".join(extracted_associated) if extracted_associated else "None"
            ai_response = (
                f"Thank you for providing the details. "
                f"Your {active_tree.upper()} clinical history has been recorded: "
                f"Duration ({extracted_duration or '2 days'}), Severity/Pattern ({extracted_severity or 'Moderate'}), "
                f"Associated ({assoc_str}), Triggers ({extracted_triggers or 'None'}). "
                f"Please click 'Continue to Scan Documents' below."
            )
    else:
        if turn == 1:
            q1 = q_map[1]
            ai_response = f"Main samajh gayi hoon. Aapne bataya: '{text}'. Maine {label_str} card ko select kar liya hai.\n\n❓ Doctor Sawaal 1/4: {q1}"
        elif turn == 2:
            if not extracted_duration:
                extracted_duration = text
            q2 = q_map[2]
            ai_response = f"Maine note kar liya hai ({extracted_duration}).\n\n❓ Doctor Sawaal 2/4: {q2}"
        elif turn == 3:
            if not extracted_severity:
                extracted_severity = "Severe" if "tez" in text_lower else "Mild" if "halka" in text_lower else "Moderate"
            q3 = q_map[3]
            ai_response = f"Main samajh gayi hoon.\n\n❓ Doctor Sawaal 3/4: {q3}"
        elif turn == 4:
            if text and not any(k in text_lower for k in ["no", "nahi", "kuch nahi"]):
                if text not in extracted_associated:
                    extracted_associated.append(text)
            q4 = q_map[4]
            ai_response = f"Theek hai, maine note kar liya hai.\n\n❓ Doctor Sawaal 4/4: {q4}"
        else:
            if not extracted_triggers:
                extracted_triggers = text
            is_complete = True
            next_turn = 5
            assoc_str = ", ".join(extracted_associated) if extracted_associated else "None"
            ai_response = (
                f"Aapne sari baatein bata di hain, maine note kar liya hai. "
                f"Aapki {active_tree.upper()} clinical history record kar li gayi hai: "
                f"Duration ({extracted_duration or '2 days'}), Severity/Pattern ({extracted_severity or 'Moderate'}), "
                f"Associated ({assoc_str}), Triggers ({extracted_triggers or 'None'}). "
                f"Ab aap niche 'Continue to Scan Documents' button dabayein."
            )

    return {
        "status": "success",
        "ai_response": ai_response,
        "active_tree": active_tree,
        "detected_symptoms": detected_symptoms,
        "extracted_duration": extracted_duration,
        "extracted_severity": extracted_severity,
        "extracted_associated": extracted_associated,
        "extracted_triggers": extracted_triggers,
        "next_turn": next_turn,
        "is_complete": is_complete,
        "care_mode_applied": req.care_mode,
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/ocr-scan")
def ocr_scan(req: OcrScanRequest):
    """
    Simulates optical OCR processing on uploaded/scanned medical documents.
    """
    doc_id = f"doc-{int(datetime.now().timestamp())}"
    
    if req.document_type == "lab_report":
        title = "Complete Blood Count (CBC) Report"
        summary = "Hb: 13.8 g/dL (Normal), WBC: 7,500/mcL, Platelets: 220,000/mcL. No severe infection markers."
    else:
        title = "OPD Prescription - Dr. R. Sharma"
        summary = "Paracetamol 500mg (TDS x 3 days), Cetirizine 10mg (HS). Advised bed rest and warm fluids."

    return {
        "status": "success",
        "document": {
            "id": doc_id,
            "title": title,
            "date": datetime.now().strftime("%d %b %Y"),
            "type": req.document_type,
            "status": "extracted",
            "summary": summary
        },
        "message": "OCR document processing completed."
    }

@app.post("/api/generate-summary")
def generate_summary(req: GenerateSummaryRequest):
    """
    Synthesizes consultation summary, allocates OPD Token, and generates ABDM FHIR Bundle.
    """
    token_number = "A-402"
    selected_syms = [s for s in req.symptoms if s.selected]
    sym_names = [s.nameEn for s in selected_syms] or ["No acute symptoms specified"]
    sym_str = ", ".join(sym_names)

    dur_str = req.interview_history.duration if (req.interview_history and req.interview_history.duration) else "2 days"
    sev_str = req.interview_history.severity if (req.interview_history and req.interview_history.severity) else "Moderate"
    assoc_list = req.interview_history.associatedSymptoms if req.interview_history else []
    assoc_str = ", ".join(assoc_list) if assoc_list else "None reported"
    trig_str = req.interview_history.triggers if (req.interview_history and req.interview_history.triggers) else "None specified"

    if req.care_mode == "ayush":
        narrative = (
            f"Patient {req.patient.name} ({req.patient.age} Y/M) presented with {sym_str} persisting for {dur_str} (Severity: {sev_str}). "
            f"Associated symptoms: {assoc_str}. Triggers/Aggravating factors: {trig_str}. AYUSH triage indicates Pitta Jwara imbalance. Recommended for AYUSH holistic OPD consultation."
        )
    else:
        narrative = (
            f"Patient {req.patient.name} ({req.patient.age} Y/M) presented with acute {sym_str} persisting for {dur_str} (Severity: {sev_str}). "
            f"Associated markers: {assoc_str}. Triggers: {trig_str}. Vital signs stable. Recommended for General OPD Consultation with Dr. R. Sharma."
        )

    # Convert to FHIR Bundle
    fhir_bundle = create_abdm_fhir_bundle(
        patient_name=req.patient.name,
        abha_id=req.patient.abha_id,
        age=req.patient.age,
        gender=req.patient.gender,
        mobile=req.patient.mobile,
        symptoms=[s.model_dump() for s in selected_syms],
        documents=[d.model_dump() for d in req.documents],
        care_mode=req.care_mode,
        ai_summary=narrative,
        token_number=token_number
    )

    # Store Bundle
    FHIR_BUNDLES[token_number] = fhir_bundle

    return {
        "status": "success",
        "token_number": token_number,
        "room_number": "104",
        "doctor_name": "Dr. R. Sharma",
        "ai_narrative": narrative,
        "care_mode": req.care_mode,
        "abdm_fhir_bundle": fhir_bundle
    }

@app.get("/api/fhir-bundle/{token_id}")
def get_fhir_bundle(token_id: str):
    """
    Export ABDM FHIR R4 JSON Bundle.
    """
    bundle = FHIR_BUNDLES.get(token_id)
    if not bundle:
        bundle = create_abdm_fhir_bundle(
            patient_name="Rajesh Kumar",
            abha_id="91-8823-4412-9011",
            age=42,
            gender="Male",
            mobile="+91 98765 43210",
            symptoms=[{"nameEn": "Fever", "nameHi": "बुखार"}],
            documents=[],
            care_mode="allopathy",
            ai_summary="Acute febrile symptoms. OPD consultation token A-402.",
            token_number=token_id
        )
    return bundle
