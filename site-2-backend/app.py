# app.py
# Flask REST API for DigiTwin-XR Backend

from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import json
import random
from datetime import datetime, timedelta
from database import init_db, get_db, DB_PATH
from digital_twin import (
    build_twin_state, compute_baseline, score_diseases,
    generate_recommendations, get_biomarker_status, BIOMARKER_NORMAL_RANGES
)
from pharmacotherapy import DISEASE_KB

app = Flask(__name__)
CORS(app, origins="*")

# ─── Initialize DB ──────────────────────────────────────────────────────────
init_db()


# ─── Helper ──────────────────────────────────────────────────────────────────
def row_to_dict(row):
    if row is None:
        return None
    return dict(row)

def rows_to_list(rows):
    return [dict(r) for r in rows]


# ─── Patient Endpoints ───────────────────────────────────────────────────────
@app.route("/api/patients", methods=["GET"])
def get_patients():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT p.*, 
               (SELECT COUNT(*) FROM biomarker_readings WHERE patient_id = p.patient_id) as reading_count,
               (SELECT timestamp FROM biomarker_readings WHERE patient_id = p.patient_id ORDER BY timestamp DESC LIMIT 1) as last_reading_time
        FROM patients p
        ORDER BY p.name
    """)
    patients = rows_to_list(cursor.fetchall())
    conn.close()
    return jsonify({"patients": patients, "count": len(patients)})


@app.route("/api/patients/<patient_id>", methods=["GET"])
def get_patient(patient_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM patients WHERE patient_id = ?", (patient_id,))
    patient = row_to_dict(cursor.fetchone())
    conn.close()
    if not patient:
        return jsonify({"error": "Patient not found"}), 404
    return jsonify(patient)


@app.route("/api/patients", methods=["POST"])
def create_patient():
    data = request.get_json()
    required = ["patient_id", "name", "age", "gender"]
    for field in required:
        if not data.get(field):
            return jsonify({"error": f"Missing required field: {field}"}), 400

    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO patients (patient_id, name, age, gender, weight_kg, height_cm,
                blood_group, allergies, existing_conditions, existing_medications)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data["patient_id"], data["name"], data["age"], data["gender"],
            data.get("weight_kg"), data.get("height_cm"),
            data.get("blood_group"),
            json.dumps(data.get("allergies", [])),
            json.dumps(data.get("existing_conditions", [])),
            json.dumps(data.get("existing_medications", [])),
        ))
        conn.commit()
        conn.close()
        return jsonify({"message": "Patient created", "patient_id": data["patient_id"]}), 201
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Patient ID already exists"}), 409


# ─── Biomarker Endpoints ─────────────────────────────────────────────────────
@app.route("/api/biomarkers", methods=["POST"])
def submit_biomarkers():
    data = request.get_json()
    patient_id = data.get("patient_id")
    if not patient_id:
        return jsonify({"error": "patient_id required"}), 400

    conn = get_db()
    cursor = conn.cursor()

    # Verify patient exists
    cursor.execute("SELECT patient_id FROM patients WHERE patient_id = ?", (patient_id,))
    if not cursor.fetchone():
        conn.close()
        return jsonify({"error": "Patient not found"}), 404

    cursor.execute("""
        INSERT INTO biomarker_readings (
            patient_id, heart_rate, blood_pressure_systolic, blood_pressure_diastolic,
            spo2, blood_glucose, body_temperature, sleep_quality, activity_level,
            stress_index, source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        patient_id,
        data.get("heart_rate"),
        data.get("blood_pressure_systolic"),
        data.get("blood_pressure_diastolic"),
        data.get("spo2"),
        data.get("blood_glucose"),
        data.get("body_temperature"),
        data.get("sleep_quality"),
        data.get("activity_level"),
        data.get("stress_index"),
        data.get("source", "wearable")
    ))
    conn.commit()
    conn.close()

    return jsonify({
        "message": "Biomarker reading recorded",
        "patient_id": patient_id,
        "timestamp": datetime.now().isoformat()
    }), 201


@app.route("/api/biomarkers/<patient_id>", methods=["GET"])
def get_biomarkers(patient_id):
    limit = request.args.get("limit", 48, type=int)
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM biomarker_readings
        WHERE patient_id = ?
        ORDER BY timestamp DESC
        LIMIT ?
    """, (patient_id, limit))
    readings = rows_to_list(cursor.fetchall())
    conn.close()
    return jsonify({"patient_id": patient_id, "readings": readings, "count": len(readings)})


@app.route("/api/biomarkers/<patient_id>/latest", methods=["GET"])
def get_latest_biomarkers(patient_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM biomarker_readings
        WHERE patient_id = ?
        ORDER BY timestamp DESC
        LIMIT 1
    """, (patient_id,))
    reading = row_to_dict(cursor.fetchone())
    conn.close()
    if not reading:
        return jsonify({"error": "No readings found"}), 404
    return jsonify(reading)


# ─── Digital Twin Endpoints ───────────────────────────────────────────────────
@app.route("/api/twin/<patient_id>", methods=["GET"])
def get_twin(patient_id):
    conn = get_db()
    cursor = conn.cursor()

    # Get patient
    cursor.execute("SELECT * FROM patients WHERE patient_id = ?", (patient_id,))
    patient = row_to_dict(cursor.fetchone())
    if not patient:
        conn.close()
        return jsonify({"error": "Patient not found"}), 404

    # Get recent readings (last 48 readings)
    cursor.execute("""
        SELECT * FROM biomarker_readings
        WHERE patient_id = ?
        ORDER BY timestamp ASC
        LIMIT 48
    """, (patient_id,))
    readings = rows_to_list(cursor.fetchall())
    conn.close()

    twin_state = build_twin_state(patient, readings)
    return jsonify(twin_state)


@app.route("/api/recommend/<patient_id>", methods=["GET"])
def get_recommendations(patient_id):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM patients WHERE patient_id = ?", (patient_id,))
    patient = row_to_dict(cursor.fetchone())
    if not patient:
        conn.close()
        return jsonify({"error": "Patient not found"}), 404

    cursor.execute("""
        SELECT * FROM biomarker_readings
        WHERE patient_id = ? ORDER BY timestamp ASC LIMIT 48
    """, (patient_id,))
    readings = rows_to_list(cursor.fetchall())
    conn.close()

    baseline = compute_baseline(readings)
    disease_scores = score_diseases(baseline, patient)
    recommendations = generate_recommendations(disease_scores, patient, baseline)

    return jsonify({
        "patient_id": patient_id,
        "patient_name": patient["name"],
        "disease_scores": disease_scores,
        "recommendations": recommendations,
        "generated_at": datetime.now().isoformat()
    })


# ─── Simulate Endpoint ────────────────────────────────────────────────────────
@app.route("/api/simulate/<patient_id>", methods=["POST"])
def simulate_readings(patient_id):
    """Generate and store a batch of simulated readings"""
    data = request.get_json() or {}
    count = data.get("count", 1)

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM patients WHERE patient_id = ?", (patient_id,))
    patient = row_to_dict(cursor.fetchone())
    if not patient:
        conn.close()
        return jsonify({"error": "Patient not found"}), 404

    # Get existing patient conditions to generate realistic data
    existing_conditions = json.loads(patient.get("existing_conditions") or "[]")
    conditions_str = " ".join(existing_conditions).lower()

    # Base generation ranges
    base = {
        "heart_rate": 75, "bp_sys": 120, "bp_dia": 80,
        "spo2": 98, "glucose": 90, "temp": 36.6,
        "sleep": 70, "activity": 7000, "stress": 30
    }

    # Adjust based on conditions
    if "diabetes" in conditions_str:
        base["glucose"] = random.uniform(130, 200)
    if "hypertension" in conditions_str:
        base["bp_sys"] = random.uniform(140, 170)
    if "asthma" in conditions_str or "copd" in conditions_str:
        base["spo2"] = random.uniform(91, 95)
    if "hypothyroid" in conditions_str:
        base["heart_rate"] = random.uniform(50, 62)
        base["temp"] = random.uniform(35.5, 36.2)
    if "tuberculosis" in conditions_str:
        base["temp"] = random.uniform(37.8, 39.0)

    inserted = []
    for _ in range(count):
        reading = {
            "heart_rate": round(random.gauss(base["heart_rate"], 6), 1),
            "blood_pressure_systolic": round(random.gauss(base["bp_sys"], 8), 1),
            "blood_pressure_diastolic": round(random.gauss(base["bp_dia"], 5), 1),
            "spo2": round(min(100, max(70, random.gauss(base["spo2"], 1.5))), 1),
            "blood_glucose": round(max(50, random.gauss(base["glucose"], 15)), 1),
            "body_temperature": round(random.gauss(base["temp"], 0.2), 1),
            "sleep_quality": round(min(100, max(0, random.gauss(base["sleep"], 8))), 1),
            "activity_level": round(max(0, random.gauss(base["activity"], 1500))),
            "stress_index": round(min(100, max(0, random.gauss(base["stress"], 12))), 1),
        }

        cursor.execute("""
            INSERT INTO biomarker_readings (
                patient_id, heart_rate, blood_pressure_systolic, blood_pressure_diastolic,
                spo2, blood_glucose, body_temperature, sleep_quality, activity_level,
                stress_index, source
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'simulated')
        """, (
            patient_id,
            reading["heart_rate"], reading["blood_pressure_systolic"],
            reading["blood_pressure_diastolic"], reading["spo2"],
            reading["blood_glucose"], reading["body_temperature"],
            reading["sleep_quality"], reading["activity_level"], reading["stress_index"]
        ))
        inserted.append(reading)

    conn.commit()
    conn.close()

    return jsonify({
        "message": f"Generated {count} simulated reading(s)",
        "patient_id": patient_id,
        "readings": inserted
    }), 201


# ─── Pharmacotherapy Reference ────────────────────────────────────────────────
@app.route("/api/pharmaco", methods=["GET"])
def get_pharmaco():
    summary = {}
    for code, disease in DISEASE_KB.items():
        summary[code] = {
            "name": disease["name"],
            "category": disease["category"],
            "color": disease["color"],
            "icon": disease.get("icon", "💊"),
            "drug_count": len(disease["drugs"]),
            "symptoms_count": len(disease["symptoms"])
        }
    return jsonify(summary)


@app.route("/api/pharmaco/<disease_code>", methods=["GET"])
def get_disease(disease_code):
    disease_code = disease_code.upper()
    if disease_code not in DISEASE_KB:
        return jsonify({"error": "Disease not found"}), 404
    return jsonify(DISEASE_KB[disease_code])


# ─── Biomarker Normal Ranges ──────────────────────────────────────────────────
@app.route("/api/normals", methods=["GET"])
def get_normals():
    return jsonify(BIOMARKER_NORMAL_RANGES)


# ─── Health Check ─────────────────────────────────────────────────────────────
@app.route("/api", methods=["GET"])
@app.route("/api/", methods=["GET"])
def api_root():
    return jsonify({
        "service": "DigiTwin-XR Backend API",
        "status": "online",
        "endpoints": [
            "/api/health",
            "/api/patients",
            "/api/biomarkers",
            "/api/twin/<patient_id>",
            "/api/recommend/<patient_id>",
            "/api/pharmaco",
            "/api/normals",
        ],
    })


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online",
        "service": "DigiTwin-XR Backend",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat()
    })


if __name__ == "__main__":
    print("=" * 60)
    print("  DigiTwin-XR Backend API")
    print("  Running at http://localhost:5000")
    print("=" * 60)
    app.run(debug=True, port=5000, host="0.0.0.0")
