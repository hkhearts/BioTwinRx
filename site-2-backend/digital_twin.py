# digital_twin.py
# Digital Twin Engine + Clinical Decision Support System (CDSS)

import json
import statistics
from datetime import datetime
from pharmacotherapy import DISEASE_KB, BIOMARKER_DISEASE_RULES

BIOMARKER_NORMAL_RANGES = {
    "heart_rate":                {"min": 60,   "max": 100,  "unit": "BPM",         "label": "Heart Rate"},
    "blood_pressure_systolic":   {"min": 90,   "max": 120,  "unit": "mmHg",        "label": "Systolic BP"},
    "blood_pressure_diastolic":  {"min": 60,   "max": 80,   "unit": "mmHg",        "label": "Diastolic BP"},
    "spo2":                      {"min": 95,   "max": 100,  "unit": "%",           "label": "SpO₂"},
    "blood_glucose":             {"min": 70,   "max": 100,  "unit": "mg/dL",       "label": "Blood Glucose"},
    "body_temperature":          {"min": 36.1, "max": 37.2, "unit": "°C",          "label": "Body Temperature"},
    "sleep_quality":             {"min": 60,   "max": 100,  "unit": "score",       "label": "Sleep Quality"},
    "activity_level":            {"min": 5000, "max": 15000,"unit": "steps/day",   "label": "Activity Level"},
    "stress_index":              {"min": 0,    "max": 40,   "unit": "score",       "label": "Stress Index"},
}

def compute_baseline(readings: list) -> dict:
    """Compute personalized baseline from historical readings"""
    if not readings:
        return {}

    fields = [
        "heart_rate", "blood_pressure_systolic", "blood_pressure_diastolic",
        "spo2", "blood_glucose", "body_temperature", "sleep_quality",
        "activity_level", "stress_index"
    ]

    baseline = {}
    for field in fields:
        values = [r[field] for r in readings if r[field] is not None]
        if values:
            baseline[field] = {
                "mean": round(statistics.mean(values), 2),
                "std": round(statistics.stdev(values), 2) if len(values) > 1 else 0,
                "min": round(min(values), 2),
                "max": round(max(values), 2),
                "latest": round(values[-1], 2),
                "trend": _compute_trend(values[-12:] if len(values) >= 12 else values)
            }
    return baseline

def _compute_trend(values: list) -> str:
    """Compute trend direction from recent values"""
    if len(values) < 2:
        return "stable"
    first_half = values[:len(values)//2]
    second_half = values[len(values)//2:]
    diff = statistics.mean(second_half) - statistics.mean(first_half)
    if abs(diff) < 0.5:
        return "stable"
    return "rising" if diff > 0 else "falling"

def score_diseases(baseline: dict, patient: dict) -> dict:
    """Score disease likelihood based on biomarker profile"""
    disease_scores = {d: 0.0 for d in DISEASE_KB.keys()}

    for biomarker, rules in BIOMARKER_DISEASE_RULES.items():
        if biomarker not in baseline:
            continue
        value = baseline[biomarker]["mean"]

        for rule in rules:
            cond = rule["condition"].strip()
            triggered = False

            if cond.startswith(">="):
                threshold = float(cond[2:].strip())
                triggered = value >= threshold
            elif cond.startswith("<="):
                threshold = float(cond[2:].strip())
                triggered = value <= threshold
            elif cond.startswith(">"):
                threshold = float(cond[1:].strip())
                triggered = value > threshold
            elif cond.startswith("<"):
                threshold = float(cond[1:].strip())
                triggered = value < threshold

            if triggered:
                for disease in rule["diseases"]:
                    if disease in disease_scores:
                        disease_scores[disease] += rule["weight"]

    # Normalize scores to 0-1
    max_score = max(disease_scores.values()) if any(disease_scores.values()) else 1
    if max_score > 0:
        disease_scores = {d: round(min(s / max_score, 1.0), 3) for d, s in disease_scores.items()}

    # Boost scores if existing conditions match
    existing_conditions = json.loads(patient.get("existing_conditions") or "[]")
    condition_map = {
        "Type 1 Diabetes": "T1DM",
        "Type 2 Diabetes": "T2DM",
        "Hypertension": "HYPERTENSION",
        "Iron Deficiency": "IDA",
        "Coronary Artery": "CAD",
        "Hypothyroidism": "HYPOTHYROIDISM",
        "Asthma": "ASTHMA",
        "Osteoarthritis": "OA",
        "COPD": "COPD",
        "Tuberculosis": "TB",
    }
    for cond in existing_conditions:
        for key, code in condition_map.items():
            if key.lower() in cond.lower():
                disease_scores[code] = min(1.0, disease_scores.get(code, 0) + 0.3)

    return dict(sorted(disease_scores.items(), key=lambda x: x[1], reverse=True))

def generate_recommendations(disease_scores: dict, patient: dict, baseline: dict) -> list:
    """Generate CDSS drug recommendations based on disease scores"""
    recommendations = []

    patient_allergies = json.loads(patient.get("allergies") or "[]")
    existing_meds = json.loads(patient.get("existing_medications") or "[]")

    top_diseases = [(d, s) for d, s in disease_scores.items() if s > 0.2][:4]

    for disease_code, score in top_diseases:
        if disease_code not in DISEASE_KB:
            continue

        disease = DISEASE_KB[disease_code]
        drug_recs = []

        for drug in disease["drugs"]:
            # Check contraindications against patient profile
            contraindication_flags = []
            age = patient.get("age", 40)

            # Allergy check
            for allergy in patient_allergies:
                for med in drug["medications"]:
                    if allergy.lower() in med.lower():
                        contraindication_flags.append(f"⚠️ Patient allergic to {allergy}")

            # Age-based adjustments
            dosage_note = drug["dosage"]
            if age >= 65:
                dosage_note += " [Elderly: Start at lower end of dosing range]"

            # Renal/organ considerations
            weight = patient.get("weight_kg", 70)

            drug_rec = {
                "class": drug["class"],
                "medications": drug["medications"],
                "mechanism": drug["mechanism"],
                "dosage": dosage_note,
                "route": drug["route"],
                "frequency": drug["frequency"],
                "adverse_effects": drug["adverse_effects"],
                "contraindications": drug["contraindications"],
                "contraindication_flags": contraindication_flags,
                "monitoring": drug["monitoring"],
                "risk_level": "HIGH" if contraindication_flags else ("MEDIUM" if score < 0.5 else "LOW"),
            }
            drug_recs.append(drug_rec)

        # Compute biomarker alerts for this disease
        alerts = _generate_biomarker_alerts(baseline, disease_code)

        recommendations.append({
            "disease_code": disease_code,
            "disease_name": disease["name"],
            "disease_category": disease["category"],
            "disease_color": disease["color"],
            "disease_icon": disease.get("icon", "💊"),
            "confidence_score": score,
            "confidence_pct": round(score * 100, 1),
            "drugs": drug_recs,
            "harrison_note": disease.get("harrison_note", ""),
            "biomarker_alerts": alerts,
            "generated_at": datetime.now().isoformat()
        })

    return recommendations

def _generate_biomarker_alerts(baseline: dict, disease_code: str) -> list:
    """Generate specific biomarker alerts for a disease"""
    alerts = []
    thresholds = DISEASE_KB.get(disease_code, {}).get("biomarker_thresholds", {})

    for biomarker, thresh in thresholds.items():
        if biomarker not in baseline:
            continue
        value = baseline[biomarker]["mean"]
        normal = BIOMARKER_NORMAL_RANGES.get(biomarker, {})

        if "critical_high" in thresh and value >= thresh["critical_high"]:
            alerts.append({
                "severity": "CRITICAL",
                "biomarker": normal.get("label", biomarker),
                "value": f"{value} {thresh.get('unit', '')}",
                "message": f"CRITICALLY elevated — immediate attention required",
                "color": "#e74c3c"
            })
        elif "high" in thresh and value >= thresh["high"]:
            alerts.append({
                "severity": "HIGH",
                "biomarker": normal.get("label", biomarker),
                "value": f"{value} {thresh.get('unit', '')}",
                "message": f"Above threshold ({thresh['high']} {thresh.get('unit', '')})",
                "color": "#e67e22"
            })
        elif "low" in thresh and value <= thresh["low"]:
            alerts.append({
                "severity": "HIGH",
                "biomarker": normal.get("label", biomarker),
                "value": f"{value} {thresh.get('unit', '')}",
                "message": f"Below safe threshold ({thresh['low']} {thresh.get('unit', '')})",
                "color": "#9b59b6"
            })
        elif "critical" in thresh and value <= thresh["critical"]:
            alerts.append({
                "severity": "CRITICAL",
                "biomarker": normal.get("label", biomarker),
                "value": f"{value} {thresh.get('unit', '')}",
                "message": f"CRITICALLY low — immediate intervention needed",
                "color": "#e74c3c"
            })

    return alerts

def build_twin_state(patient: dict, readings: list) -> dict:
    """Build complete digital twin state for a patient"""
    baseline = compute_baseline(readings)
    disease_scores = score_diseases(baseline, patient)
    recommendations = generate_recommendations(disease_scores, patient, baseline)

    # Compute overall health score (0-100)
    deviation_score = 0
    checked = 0
    for biomarker, data in baseline.items():
        normal = BIOMARKER_NORMAL_RANGES.get(biomarker)
        if not normal:
            continue
        value = data["mean"]
        mid = (normal["min"] + normal["max"]) / 2
        spread = (normal["max"] - normal["min"]) / 2
        if spread > 0:
            dev = abs(value - mid) / spread
            deviation_score += min(dev, 3)
            checked += 1

    health_score = max(0, min(100, 100 - (deviation_score / max(checked, 1)) * 25))

    return {
        "patient_id": patient["patient_id"],
        "patient_name": patient["name"],
        "baseline": baseline,
        "disease_scores": disease_scores,
        "recommendations": recommendations,
        "health_score": round(health_score, 1),
        "health_status": _health_status(health_score),
        "reading_count": len(readings),
        "last_reading": readings[-1] if readings else None,
        "generated_at": datetime.now().isoformat()
    }

def _health_status(score: float) -> str:
    if score >= 80:
        return "Good"
    elif score >= 60:
        return "Moderate"
    elif score >= 40:
        return "Concerning"
    else:
        return "Critical"

def get_biomarker_status(value: float, biomarker: str) -> dict:
    """Determine if a biomarker value is normal, elevated, or low"""
    normal = BIOMARKER_NORMAL_RANGES.get(biomarker, {})
    if not normal:
        return {"status": "unknown", "color": "#95a5a6"}

    if value < normal["min"]:
        deviation = (normal["min"] - value) / (normal["min"] - normal.get("critical_low", normal["min"] * 0.7))
        if deviation >= 0.5:
            return {"status": "critically_low", "color": "#e74c3c", "label": "Critical Low"}
        return {"status": "low", "color": "#e67e22", "label": "Low"}
    elif value > normal["max"]:
        deviation = (value - normal["max"]) / (normal.get("critical_high", normal["max"] * 1.3) - normal["max"])
        if deviation >= 0.5:
            return {"status": "critically_high", "color": "#e74c3c", "label": "Critical High"}
        return {"status": "high", "color": "#f39c12", "label": "High"}
    else:
        return {"status": "normal", "color": "#27ae60", "label": "Normal"}
