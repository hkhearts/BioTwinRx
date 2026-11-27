# database.py
# SQLite database setup with seed data for DigiTwin-XR

import sqlite3
import json
import random
import os
import shutil
from datetime import datetime, timedelta

IS_VERCEL = bool(os.environ.get("VERCEL") or os.environ.get("VERCEL_ENV"))
BUNDLED_DB_PATH = os.path.join(os.path.dirname(__file__), "digitwin.db")
DB_PATH = "/tmp/digitwin.db" if IS_VERCEL else BUNDLED_DB_PATH

if IS_VERCEL and not os.path.exists(DB_PATH) and os.path.exists(BUNDLED_DB_PATH):
    shutil.copy2(BUNDLED_DB_PATH, DB_PATH)

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # Patients table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS patients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            age INTEGER,
            gender TEXT,
            weight_kg REAL,
            height_cm REAL,
            blood_group TEXT,
            allergies TEXT,
            existing_conditions TEXT,
            existing_medications TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Biomarker readings table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS biomarker_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT NOT NULL,
            heart_rate REAL,
            blood_pressure_systolic REAL,
            blood_pressure_diastolic REAL,
            spo2 REAL,
            blood_glucose REAL,
            body_temperature REAL,
            sleep_quality REAL,
            activity_level REAL,
            stress_index REAL,
            source TEXT DEFAULT 'wearable',
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
        )
    """)

    # Digital twin state table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS twin_state (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT UNIQUE NOT NULL,
            baseline_profile TEXT,
            current_profile TEXT,
            disease_scores TEXT,
            last_recommendations TEXT,
            last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
        )
    """)

    # Prescriptions table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS prescriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT NOT NULL,
            disease TEXT NOT NULL,
            drug_class TEXT,
            medication TEXT,
            dosage TEXT,
            prescribed_by TEXT DEFAULT 'CDSS',
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
        )
    """)

    conn.commit()
    _seed_patients(conn)
    conn.close()
    print(f"[DB] Database initialized at {DB_PATH}")

def _seed_patients(conn):
    cursor = conn.cursor()

    # Check if already seeded
    cursor.execute("SELECT COUNT(*) FROM patients")
    if cursor.fetchone()[0] > 0:
        return

    seed_patients = [
        {
            "patient_id": "PT-001",
            "name": "Arjun Mehta",
            "age": 52,
            "gender": "Male",
            "weight_kg": 82.0,
            "height_cm": 172.0,
            "blood_group": "B+",
            "allergies": json.dumps(["Penicillin", "Sulfa drugs"]),
            "existing_conditions": json.dumps(["Type 2 Diabetes Mellitus", "Essential Hypertension"]),
            "existing_medications": json.dumps(["Metformin 500mg BD", "Amlodipine 5mg OD"]),
        },
        {
            "patient_id": "PT-002",
            "name": "Priya Sharma",
            "age": 38,
            "gender": "Female",
            "weight_kg": 61.0,
            "height_cm": 158.0,
            "blood_group": "O+",
            "allergies": json.dumps(["Aspirin"]),
            "existing_conditions": json.dumps(["Bronchial Asthma", "Iron Deficiency Anemia"]),
            "existing_medications": json.dumps(["Salbutamol inhaler PRN", "Ferrous Sulfate 325mg OD"]),
        },
        {
            "patient_id": "PT-003",
            "name": "Rajesh Kumar",
            "age": 65,
            "gender": "Male",
            "weight_kg": 74.0,
            "height_cm": 168.0,
            "blood_group": "A+",
            "allergies": json.dumps(["Codeine"]),
            "existing_conditions": json.dumps(["Coronary Artery Disease", "COPD"]),
            "existing_medications": json.dumps(["Aspirin 75mg OD", "Atorvastatin 40mg OD", "Tiotropium inhaler OD"]),
        },
        {
            "patient_id": "PT-004",
            "name": "Meera Nair",
            "age": 45,
            "gender": "Female",
            "weight_kg": 68.0,
            "height_cm": 162.0,
            "blood_group": "AB+",
            "allergies": json.dumps([]),
            "existing_conditions": json.dumps(["Hypothyroidism", "Osteoarthritis"]),
            "existing_medications": json.dumps(["Levothyroxine 75mcg OD", "Diclofenac Gel PRN"]),
        },
        {
            "patient_id": "PT-005",
            "name": "Vikram Singh",
            "age": 29,
            "gender": "Male",
            "weight_kg": 68.0,
            "height_cm": 178.0,
            "blood_group": "O-",
            "allergies": json.dumps(["Rifampicin (intolerant)"]),
            "existing_conditions": json.dumps(["Pulmonary Tuberculosis", "Type 1 Diabetes Mellitus"]),
            "existing_medications": json.dumps(["2HRZE regimen", "Insulin Glargine 20U OD", "Insulin Aspart TDS"]),
        },
    ]

    for p in seed_patients:
        cursor.execute("""
            INSERT INTO patients (patient_id, name, age, gender, weight_kg, height_cm,
                blood_group, allergies, existing_conditions, existing_medications)
            VALUES (:patient_id, :name, :age, :gender, :weight_kg, :height_cm,
                :blood_group, :allergies, :existing_conditions, :existing_medications)
        """, p)

    conn.commit()
    print("[DB] Seeded 5 demo patients")

    # Seed biomarker readings for each patient
    _seed_biomarkers(conn)

def _seed_biomarkers(conn):
    """Seed realistic historical biomarker readings for each patient"""
    cursor = conn.cursor()

    patient_profiles = {
        "PT-001": {  # T2DM + HTN
            "heart_rate": (80, 95, 8),
            "bp_sys": (145, 165, 10),
            "bp_dia": (90, 100, 8),
            "spo2": (96, 99, 1),
            "glucose": (140, 200, 25),
            "temp": (36.6, 37.2, 0.2),
            "sleep": (55, 70, 10),
            "activity": (3000, 6000, 1000),
            "stress": (55, 75, 10),
        },
        "PT-002": {  # Asthma + IDA
            "heart_rate": (88, 108, 10),
            "bp_sys": (110, 125, 8),
            "bp_dia": (70, 82, 6),
            "spo2": (92, 96, 2),
            "glucose": (85, 100, 8),
            "temp": (36.8, 37.5, 0.3),
            "sleep": (40, 62, 12),
            "activity": (2000, 5000, 1200),
            "stress": (50, 70, 12),
        },
        "PT-003": {  # CAD + COPD
            "heart_rate": (72, 88, 8),
            "bp_sys": (138, 158, 12),
            "bp_dia": (84, 95, 8),
            "spo2": (88, 93, 3),
            "glucose": (95, 120, 10),
            "temp": (36.5, 37.0, 0.2),
            "sleep": (45, 62, 10),
            "activity": (1500, 3500, 800),
            "stress": (55, 75, 12),
        },
        "PT-004": {  # Hypothyroidism + OA
            "heart_rate": (52, 62, 5),
            "bp_sys": (118, 132, 8),
            "bp_dia": (72, 82, 6),
            "spo2": (97, 99, 1),
            "glucose": (88, 102, 8),
            "temp": (35.8, 36.4, 0.3),
            "sleep": (52, 68, 10),
            "activity": (1000, 3000, 800),
            "stress": (35, 55, 10),
        },
        "PT-005": {  # TB + T1DM
            "heart_rate": (92, 115, 12),
            "bp_sys": (108, 122, 8),
            "bp_dia": (68, 80, 6),
            "spo2": (89, 94, 3),
            "glucose": (60, 280, 50),
            "temp": (37.8, 38.9, 0.5),
            "sleep": (35, 55, 12),
            "activity": (1000, 3000, 800),
            "stress": (65, 85, 12),
        },
    }

    now = datetime.now()
    for pid, profile in patient_profiles.items():
        # Generate 48 readings over last 24 hours (every 30 min)
        for i in range(48):
            ts = now - timedelta(minutes=30 * (48 - i))
            hr = round(random.gauss(
                (profile["heart_rate"][0] + profile["heart_rate"][1]) / 2,
                profile["heart_rate"][2]
            ), 1)
            bp_sys = round(random.gauss(
                (profile["bp_sys"][0] + profile["bp_sys"][1]) / 2,
                profile["bp_sys"][2]
            ), 1)
            bp_dia = round(random.gauss(
                (profile["bp_dia"][0] + profile["bp_dia"][1]) / 2,
                profile["bp_dia"][2]
            ), 1)
            spo2 = round(min(100, max(80, random.gauss(
                (profile["spo2"][0] + profile["spo2"][1]) / 2,
                profile["spo2"][2]
            ))), 1)
            glucose = round(max(40, random.gauss(
                (profile["glucose"][0] + profile["glucose"][1]) / 2,
                profile["glucose"][2]
            )), 1)
            temp = round(random.gauss(
                (profile["temp"][0] + profile["temp"][1]) / 2,
                profile["temp"][2]
            ), 1)
            sleep = round(random.gauss(
                (profile["sleep"][0] + profile["sleep"][1]) / 2,
                profile["sleep"][2]
            ), 1)
            activity = round(max(0, random.gauss(
                (profile["activity"][0] + profile["activity"][1]) / 2,
                profile["activity"][2]
            )))
            stress = round(min(100, max(0, random.gauss(
                (profile["stress"][0] + profile["stress"][1]) / 2,
                profile["stress"][2]
            ))), 1)

            cursor.execute("""
                INSERT INTO biomarker_readings (
                    patient_id, heart_rate, blood_pressure_systolic, blood_pressure_diastolic,
                    spo2, blood_glucose, body_temperature, sleep_quality, activity_level,
                    stress_index, source, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'wearable', ?)
            """, (pid, hr, bp_sys, bp_dia, spo2, glucose, temp, sleep, activity, stress,
                  ts.strftime('%Y-%m-%d %H:%M:%S')))

    conn.commit()
    print("[DB] Seeded biomarker readings for all 5 patients")
