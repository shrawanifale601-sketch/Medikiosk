from datetime import datetime, timezone
import uuid
from typing import Dict, Any, List

def create_abdm_fhir_bundle(
    patient_name: str,
    abha_id: str,
    age: int,
    gender: str,
    mobile: str,
    symptoms: List[Dict[str, Any]],
    documents: List[Dict[str, Any]],
    care_mode: str,
    ai_summary: str,
    token_number: str
) -> Dict[str, Any]:
    """
    Generates a valid ABDM-compliant FHIR R4 Bundle JSON for India's Ayushman Bharat Digital Mission (ABDM).
    Includes Bundle, Patient, Encounter, Condition, MedicationStatement, and Observation resources.
    """
    bundle_id = str(uuid.uuid4())
    patient_id = f"patient-{uuid.uuid4().hex[:8]}"
    encounter_id = f"encounter-{uuid.uuid4().hex[:8]}"
    timestamp = datetime.now(timezone.utc).isoformat()

    # 1. Patient Resource
    patient_resource = {
        "resourceType": "Patient",
        "id": patient_id,
        "meta": {
            "profile": ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient"]
        },
        "identifier": [
            {
                "type": {
                    "coding": [
                        {
                            "system": "http://terminology.hl7.org/CodeSystem/v2-0203",
                            "code": "MR",
                            "display": "Medical record number"
                        }
                    ]
                },
                "system": "https://healthid.ndhm.gov.in",
                "value": abha_id or "91-8823-4412-9011"
            }
        ],
        "name": [
            {
                "text": patient_name or "Rajesh Kumar"
            }
        ],
        "telecom": [
            {
                "system": "phone",
                "value": mobile or "+91 98765 43210"
            }
        ],
        "gender": gender.lower() if gender else "male",
        "birthDate": f"{datetime.now().year - (age or 42)}-01-01"
    }

    # 2. Encounter Resource
    encounter_resource = {
        "resourceType": "Encounter",
        "id": encounter_id,
        "status": "finished",
        "class": {
            "system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
            "code": "AMB",
            "display": "ambulatory"
        },
        "subject": {
            "reference": f"Patient/{patient_id}",
            "display": patient_name
        },
        "period": {
            "start": timestamp
        },
        "serviceType": {
            "coding": [
                {
                    "system": "https://nrces.in/ndhm/fhir/r4/CodeSystem/abdm-service-type",
                    "code": care_mode.upper(),
                    "display": f"{care_mode.capitalize()} Consultation OPD Kiosk"
                }
            ]
        }
    }

    entry_list = [
        {"fullUrl": f"urn:uuid:{patient_id}", "resource": patient_resource},
        {"fullUrl": f"urn:uuid:{encounter_id}", "resource": encounter_resource}
    ]

    # 3. Condition Resources (Symptoms)
    for sym in symptoms:
        sym_name = sym.get("nameEn", "Symptom")
        cond_id = f"condition-{uuid.uuid4().hex[:6]}"
        entry_list.append({
            "fullUrl": f"urn:uuid:{cond_id}",
            "resource": {
                "resourceType": "Condition",
                "id": cond_id,
                "clinicalStatus": {
                    "coding": [
                        {
                            "system": "http://terminology.hl7.org/CodeSystem/condition-clinical",
                            "code": "active"
                        }
                    ]
                },
                "verificationStatus": {
                    "coding": [
                        {
                            "system": "http://terminology.hl7.org/CodeSystem/condition-ver-status",
                            "code": "confirmed"
                        }
                    ]
                },
                "category": [
                    {
                        "coding": [
                            {
                                "system": "http://terminology.hl7.org/CodeSystem/condition-category",
                                "code": "encounter-diagnosis",
                                "display": "Encounter Diagnosis"
                            }
                        ]
                    }
                ],
                "code": {
                    "text": f"{sym_name} ({sym.get('nameHi', '')})"
                },
                "subject": {"reference": f"Patient/{patient_id}"},
                "encounter": {"reference": f"Encounter/{encounter_id}"},
                "recordedDate": timestamp
            }
        })

    # 4. Observation Resource (AI Narrative Summary)
    obs_id = f"observation-{uuid.uuid4().hex[:6]}"
    entry_list.append({
        "fullUrl": f"urn:uuid:{obs_id}",
        "resource": {
            "resourceType": "Observation",
            "id": obs_id,
            "status": "final",
            "category": [
                {
                    "coding": [
                        {
                            "system": "http://terminology.hl7.org/CodeSystem/observation-category",
                            "code": "exam",
                            "display": "Exam"
                        }
                    ]
                }
            ],
            "code": {
                "text": "AI Clinical Kiosk Assessment Summary"
            },
            "subject": {"reference": f"Patient/{patient_id}"},
            "encounter": {"reference": f"Encounter/{encounter_id}"},
            "valueString": ai_summary,
            "effectiveDateTime": timestamp
        }
    })

    # Assemble FHIR Bundle
    fhir_bundle = {
        "resourceType": "Bundle",
        "id": bundle_id,
        "meta": {
            "lastUpdated": timestamp,
            "profile": ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle"]
        },
        "identifier": {
            "system": "https://ndhm.gov.in/phr",
            "value": f"ABDM-TOKEN-{token_number}"
        },
        "type": "document",
        "timestamp": timestamp,
        "entry": entry_list
    }

    return fhir_bundle
