# pharmacotherapy.py
# Complete 10-Disease Pharmacotherapy Knowledge Base
# Reference: Harrison's Principles of Internal Medicine, 21st Edition

DISEASE_KB = {
    "T1DM": {
        "name": "Type 1 Diabetes Mellitus",
        "code": "T1DM",
        "category": "Endocrine",
        "color": "#e74c3c",
        "icon": "🩸",
        "symptoms": [
            "Polyuria (excessive urination)",
            "Polydipsia (increased thirst)",
            "Polyphagia (increased hunger)",
            "Rapid unexplained weight loss",
            "Profound fatigue and weakness",
            "Blurred vision",
            "DKA: Nausea, vomiting, Kussmaul respiration",
            "Acetone/fruity breath odor"
        ],
        "biomarker_thresholds": {
            "blood_glucose": {"critical_high": 126, "high": 200, "unit": "mg/dL"},
            "heart_rate": {"elevated": 100, "unit": "BPM"},
            "spo2": {"low": 95, "unit": "%"}
        },
        "drugs": [
            {
                "class": "Rapid-Acting Insulin",
                "medications": ["Lispro", "Aspart", "Glulisine"],
                "mechanism": "Prandial replacement; administered immediately before meals to control postprandial glucose spikes.",
                "dosage": "0.1–0.2 units/kg body weight per meal; titrate to postprandial glucose <180 mg/dL",
                "route": "Subcutaneous injection",
                "frequency": "Before each meal",
                "adverse_effects": [
                    "Hypoglycemia",
                    "Lipodystrophy at injection site",
                    "Weight gain",
                    "Hypokalemia"
                ],
                "contraindications": ["Hypoglycemia unawareness", "Severe hepatic failure"],
                "monitoring": ["Blood glucose (pre/post meal)", "HbA1c every 3 months"]
            },
            {
                "class": "Short-Acting Insulin",
                "medications": ["Regular Insulin"],
                "mechanism": "Prandial cover (30 mins pre-meal); IV formulation used for DKA treatment.",
                "dosage": "0.1–0.2 units/kg; IV infusion 0.1 units/kg/hr in DKA",
                "route": "Subcutaneous / IV (DKA)",
                "frequency": "Before meals (30 min prior)",
                "adverse_effects": [
                    "Hypoglycemia",
                    "Local injection site reactions",
                    "Hypokalemia"
                ],
                "contraindications": ["Active hypoglycemia"],
                "monitoring": ["Serum potassium", "Blood glucose hourly (DKA)"]
            },
            {
                "class": "Intermediate-Acting Insulin",
                "medications": ["NPH Insulin"],
                "mechanism": "Basal replacement given once or twice daily to control fasting blood levels.",
                "dosage": "0.2–0.4 units/kg/day; split into 2 doses",
                "route": "Subcutaneous injection",
                "frequency": "Twice daily",
                "adverse_effects": [
                    "Hypoglycemia (higher nocturnal peak risk)",
                    "Lipohypertrophy"
                ],
                "contraindications": ["Nocturnal hypoglycemia episodes"],
                "monitoring": ["Fasting glucose", "2AM glucose check"]
            },
            {
                "class": "Long-Acting Insulin Analog",
                "medications": ["Glargine", "Detemir", "Degludec"],
                "mechanism": "Peakless basal background insulin provided once daily for basal metabolic requirements.",
                "dosage": "0.1–0.3 units/kg/day; starting dose 10 units/day",
                "route": "Subcutaneous injection",
                "frequency": "Once daily (same time each day)",
                "adverse_effects": [
                    "Hypoglycemia (lower risk than NPH)",
                    "Injection site discomfort",
                    "Weight gain"
                ],
                "contraindications": ["Allergy to drug excipients"],
                "monitoring": ["Fasting glucose", "HbA1c"]
            }
        ],
        "harrison_note": "Lifelong exogenous insulin is mandatory. Basal-bolus regimens or CSII are standard."
    },

    "T2DM": {
        "name": "Type 2 Diabetes Mellitus",
        "code": "T2DM",
        "category": "Endocrine",
        "color": "#e67e22",
        "icon": "🩸",
        "symptoms": [
            "Often asymptomatic for years",
            "Mild polyuria, polydipsia, nocturia",
            "Recurrent blurred vision",
            "Acanthosis nigricans",
            "Slow wound healing",
            "Recurrent candidal/fungal infections",
            "HHS: severe dehydration, confusion"
        ],
        "biomarker_thresholds": {
            "blood_glucose": {"high": 126, "very_high": 200, "unit": "mg/dL"},
            "bmi": {"overweight": 25, "obese": 30},
            "blood_pressure_systolic": {"high": 130, "unit": "mmHg"}
        },
        "drugs": [
            {
                "class": "Biguanide",
                "medications": ["Metformin"],
                "mechanism": "First-line standard therapy; decreases hepatic gluconeogenesis and increases peripheral insulin sensitivity.",
                "dosage": "500 mg twice daily initially; titrate to 2000–2550 mg/day",
                "route": "Oral",
                "frequency": "Twice to three times daily with meals",
                "adverse_effects": [
                    "GI distress (diarrhea, abdominal cramps, nausea)",
                    "Vitamin B12 deficiency",
                    "Lactic acidosis (rare, in renal impairment)"
                ],
                "contraindications": ["eGFR <30", "Active liver disease", "IV contrast pending"],
                "monitoring": ["eGFR annually", "Vitamin B12 levels", "HbA1c every 3 months"]
            },
            {
                "class": "SGLT2 Inhibitor",
                "medications": ["Empagliflozin", "Dapagliflozin"],
                "mechanism": "Blocks renal glucose reabsorption in PCT; provides renal and cardiovascular protection.",
                "dosage": "Empagliflozin 10–25 mg/day; Dapagliflozin 10 mg/day",
                "route": "Oral",
                "frequency": "Once daily (morning)",
                "adverse_effects": [
                    "Mycotic genital infections",
                    "UTIs",
                    "Volume depletion/hypotension",
                    "Euglycemic DKA"
                ],
                "contraindications": ["eGFR <20", "Recurrent UTI", "Type 1 DM"],
                "monitoring": ["Renal function", "Blood pressure", "Genital hygiene assessment"]
            },
            {
                "class": "GLP-1 Receptor Agonist",
                "medications": ["Liraglutide", "Semaglutide"],
                "mechanism": "Increases glucose-dependent insulin secretion, slows gastric emptying, promotes weight loss.",
                "dosage": "Liraglutide 0.6–1.8 mg/day SC; Semaglutide 0.5–1 mg/week SC",
                "route": "Subcutaneous injection",
                "frequency": "Daily or weekly",
                "adverse_effects": [
                    "Nausea, vomiting, diarrhea",
                    "Risk of pancreatitis",
                    "Gallbladder disease",
                    "Injection site reactions"
                ],
                "contraindications": ["Personal/family history of MTC", "MEN2", "Pancreatitis"],
                "monitoring": ["Pancreatic enzymes if symptoms", "Gallbladder ultrasound if pain"]
            },
            {
                "class": "DPP-4 Inhibitor",
                "medications": ["Sitagliptin", "Linagliptin"],
                "mechanism": "Inhibits degradation of endogenous incretin hormones; neutral on body weight.",
                "dosage": "Sitagliptin 100 mg/day (dose-adjust in renal impairment); Linagliptin 5 mg/day",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Nasopharyngitis",
                    "Headache",
                    "Pancreatitis (rare)",
                    "Joint pain"
                ],
                "contraindications": ["History of DPP-4 related angioedema"],
                "monitoring": ["HbA1c", "Renal function (Sitagliptin)"]
            },
            {
                "class": "Sulfonylurea",
                "medications": ["Glimepiride", "Gliclazide"],
                "mechanism": "Stimulates pancreatic beta-cell insulin secretion directly.",
                "dosage": "Glimepiride 1–8 mg/day; Gliclazide MR 30–120 mg/day",
                "route": "Oral",
                "frequency": "Once daily with breakfast",
                "adverse_effects": [
                    "Hypoglycemia",
                    "Weight gain",
                    "Dermatologic rash"
                ],
                "contraindications": ["Severe renal/hepatic impairment", "T1DM", "Pregnancy"],
                "monitoring": ["Blood glucose", "HbA1c", "Weight"]
            }
        ],
        "harrison_note": "Individualized HbA1c targets; consider CV/renal comorbidities when selecting agents."
    },

    "HYPERTENSION": {
        "name": "Essential Hypertension",
        "code": "HTN",
        "category": "Cardiovascular",
        "color": "#c0392b",
        "icon": "💔",
        "symptoms": [
            "Typically asymptomatic ('silent killer')",
            "Suboccipital morning headache",
            "Dizziness, tinnitus",
            "Epistaxis (nosebleeds)",
            "Hypertensive crisis: chest pain, dyspnea",
            "Acute visual alterations, papilledema"
        ],
        "biomarker_thresholds": {
            "blood_pressure_systolic": {"elevated": 120, "stage1": 130, "stage2": 140, "crisis": 180, "unit": "mmHg"},
            "blood_pressure_diastolic": {"elevated": 80, "stage2": 90, "unit": "mmHg"},
            "heart_rate": {"elevated": 100, "unit": "BPM"}
        },
        "drugs": [
            {
                "class": "ACE Inhibitor",
                "medications": ["Enalapril", "Lisinopril", "Perindopril"],
                "mechanism": "Inhibits Angiotensin Converting Enzyme; renal protective in diabetes/CKD.",
                "dosage": "Lisinopril 5–40 mg/day; Enalapril 5–40 mg/day",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Dry persistent cough (bradykinin accumulation)",
                    "Hyperkalemia",
                    "Angioedema",
                    "Acute renal dysfunction in bilateral renal artery stenosis"
                ],
                "contraindications": ["Pregnancy", "Bilateral renal artery stenosis", "History of ACEi angioedema", "Hyperkalemia"],
                "monitoring": ["Serum creatinine + potassium at 1–2 weeks", "eGFR"]
            },
            {
                "class": "Angiotensin Receptor Blocker (ARB)",
                "medications": ["Telmisartan", "Losartan", "Valsartan"],
                "mechanism": "Blocks AT1 receptor; alternative for patients intolerant to ACEi cough.",
                "dosage": "Losartan 50–100 mg/day; Telmisartan 40–80 mg/day",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Hyperkalemia",
                    "Dizziness",
                    "Acute kidney injury in hypovolemia",
                    "Hypotension"
                ],
                "contraindications": ["Pregnancy", "Bilateral renal artery stenosis", "Do NOT combine with ACEi"],
                "monitoring": ["Serum potassium", "Creatinine", "Blood pressure"]
            },
            {
                "class": "Calcium Channel Blocker (DHP)",
                "medications": ["Amlodipine", "Felodipine"],
                "mechanism": "Inhibits L-type calcium channels causing arterial vasodilation.",
                "dosage": "Amlodipine 2.5–10 mg/day",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Peripheral pedal edema",
                    "Flushing",
                    "Headache",
                    "Gingival hyperplasia",
                    "Reflex tachycardia"
                ],
                "contraindications": ["Severe aortic stenosis", "Cardiogenic shock"],
                "monitoring": ["Blood pressure", "Edema assessment"]
            },
            {
                "class": "Thiazide Diuretic",
                "medications": ["Chlorthalidone", "Hydrochlorothiazide"],
                "mechanism": "Inhibits Na+/Cl- cotransporter in distal convoluted tubule.",
                "dosage": "Chlorthalidone 12.5–25 mg/day; HCTZ 12.5–25 mg/day",
                "route": "Oral",
                "frequency": "Once daily (morning)",
                "adverse_effects": [
                    "Hypokalemia",
                    "Hyponatremia",
                    "Hyperuricemia (gout flare)",
                    "Hyperglycemia",
                    "Dyslipidemia"
                ],
                "contraindications": ["Gout", "Hypokalemia", "Severe renal failure (eGFR <30)"],
                "monitoring": ["Electrolytes", "Uric acid", "Blood glucose", "Lipids"]
            },
            {
                "class": "Beta-Blocker",
                "medications": ["Metoprolol", "Bisoprolol", "Atenolol"],
                "mechanism": "Reduces cardiac output and renin secretion; indicated in ischemic heart disease or heart failure.",
                "dosage": "Metoprolol succinate 25–200 mg/day; Bisoprolol 2.5–10 mg/day",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Bradycardia",
                    "Fatigue",
                    "Bronchospasm (in asthma/COPD)",
                    "Cold extremities",
                    "Masking of hypoglycemia symptoms"
                ],
                "contraindications": ["Asthma/COPD (relative)", "Bradycardia <50 BPM", "2nd/3rd degree AV block"],
                "monitoring": ["Heart rate", "Blood pressure", "Lung function in asthmatics"]
            }
        ],
        "harrison_note": "Target BP <130/80 mmHg for most patients. Combination therapy often required."
    },

    "IDA": {
        "name": "Iron Deficiency Anemia",
        "code": "IDA",
        "category": "Hematology",
        "color": "#8e44ad",
        "icon": "🔴",
        "symptoms": [
            "Fatigue, general weakness",
            "Exertional dyspnea",
            "Dizziness, pallor (conjunctival, palmar)",
            "Glossitis (smooth, painful tongue)",
            "Angular cheilitis",
            "Koilonychia (spoon-shaped nails)",
            "Pica (ice/pagophagia, dirt cravings)",
            "Restless legs syndrome"
        ],
        "biomarker_thresholds": {
            "heart_rate": {"elevated": 100, "unit": "BPM"},
            "spo2": {"low": 95, "unit": "%"},
            "hemoglobin": {"low_female": 12, "low_male": 13, "unit": "g/dL"}
        },
        "drugs": [
            {
                "class": "Oral Iron Salt",
                "medications": ["Ferrous Sulfate", "Ferrous Fumarate", "Ferrous Gluconate"],
                "mechanism": "First-line replenishment of iron stores; best co-administered with Ascorbic Acid (Vitamin C).",
                "dosage": "Ferrous Sulfate 325 mg (65 mg elemental iron) 2–3x/day; 100–200 mg elemental iron/day total",
                "route": "Oral",
                "frequency": "2–3 times daily on empty stomach",
                "adverse_effects": [
                    "Epigastric pain",
                    "Nausea",
                    "Dark/black stools",
                    "Constipation",
                    "Diarrhea",
                    "Metallic taste"
                ],
                "contraindications": ["Hemochromatosis", "Hemosiderosis", "Active peptic ulcer"],
                "monitoring": ["Hemoglobin at 4 weeks", "Reticulocyte count", "Ferritin at 3 months"]
            },
            {
                "class": "Parenteral IV Iron",
                "medications": ["Ferric Carboxymaltose", "Iron Sucrose"],
                "mechanism": "Indicated in severe intolerance, malabsorption syndromes (IBD, celiac), or rapid severe deficit.",
                "dosage": "Ferric Carboxymaltose: up to 1000 mg IV over 15 min; Iron Sucrose: 200 mg IV 3x/week",
                "route": "Intravenous",
                "frequency": "Per protocol (calculated iron deficit dose)",
                "adverse_effects": [
                    "Hypersensitivity/anaphylactoid reactions",
                    "Transient hypotension",
                    "Arthralgia, myalgia",
                    "Dysgeusia",
                    "Hypophosphatemia"
                ],
                "contraindications": ["Iron overload states", "Active acute infection", "1st trimester pregnancy"],
                "monitoring": ["Anaphylaxis monitoring during infusion", "Serum phosphate", "Ferritin"]
            }
        ],
        "harrison_note": "Identify and eliminate the underlying source of blood loss (occult GI bleeding, heavy menstrual bleeding) alongside supplementation."
    },

    "CAD": {
        "name": "Coronary Artery Disease",
        "code": "CAD",
        "category": "Cardiovascular",
        "color": "#e74c3c",
        "icon": "❤️",
        "symptoms": [
            "Squeezing/crushing retrosternal chest pain",
            "Radiation to left shoulder, arm, neck, jaw",
            "Triggered by exertion or emotional stress",
            "Exertional dyspnea",
            "Diaphoresis (profuse sweating)",
            "Nausea, lightheadedness",
            "Atypical: silent ischemia in elderly/diabetic patients"
        ],
        "biomarker_thresholds": {
            "heart_rate": {"elevated": 100, "unit": "BPM"},
            "blood_pressure_systolic": {"high": 140, "unit": "mmHg"},
            "spo2": {"low": 94, "unit": "%"}
        },
        "drugs": [
            {
                "class": "Antiplatelet Therapy",
                "medications": ["Aspirin (ASA)", "Clopidogrel"],
                "mechanism": "Inhibits platelet aggregation (TXA2 synthesis / P2Y12 blockade) to prevent coronary thrombosis.",
                "dosage": "Aspirin 75–100 mg/day; Clopidogrel 75 mg/day",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "GI ulceration and bleeding",
                    "Dyspepsia",
                    "Systemic bleeding risk",
                    "Bruising"
                ],
                "contraindications": ["Active GI bleeding", "Allergy to salicylates", "Severe thrombocytopenia"],
                "monitoring": ["Signs of bleeding", "Renal function", "CBC"]
            },
            {
                "class": "HMG-CoA Reductase Inhibitor (Statin)",
                "medications": ["Atorvastatin", "Rosuvastatin"],
                "mechanism": "High-intensity statin therapy to lower LDL-C and stabilize atherosclerotic plaques.",
                "dosage": "Atorvastatin 40–80 mg/day; Rosuvastatin 20–40 mg/day",
                "route": "Oral",
                "frequency": "Once daily (evening)",
                "adverse_effects": [
                    "Myalgia",
                    "Elevated hepatic transaminases",
                    "Rhabdomyolysis (rare)",
                    "Subtle elevation in blood glucose"
                ],
                "contraindications": ["Active liver disease", "Pregnancy", "CK >10x ULN"],
                "monitoring": ["LFTs at baseline", "CK if myalgia", "LDL-C at 4–12 weeks"]
            },
            {
                "class": "Beta-Blocker",
                "medications": ["Metoprolol Succinate", "Bisoprolol"],
                "mechanism": "Reduces myocardial oxygen demand by lowering heart rate and contractility.",
                "dosage": "Metoprolol succinate 25–200 mg/day; Bisoprolol 2.5–10 mg/day",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Bradycardia",
                    "Fatigue",
                    "Exercise intolerance",
                    "Cold extremities",
                    "Bronchospasm in susceptible patients"
                ],
                "contraindications": ["Cardiogenic shock", "Decompensated HF", "Severe bradycardia"],
                "monitoring": ["Heart rate", "Blood pressure", "LV function"]
            },
            {
                "class": "Organic Nitrate",
                "medications": ["Nitroglycerin (SL)", "Isosorbide Mononitrate"],
                "mechanism": "Venodilation reduces cardiac preload and oxygen demand; coronary artery dilation.",
                "dosage": "NTG SL 0.4 mg PRN angina (repeat q5 min x3); ISMN 30–240 mg/day",
                "route": "Sublingual / Oral",
                "frequency": "PRN (SL) / Once daily (ISMN)",
                "adverse_effects": [
                    "Throbbing headache",
                    "Flushing",
                    "Orthostatic hypotension",
                    "Reflex tachycardia",
                    "Nitrate tolerance"
                ],
                "contraindications": ["Concurrent PDE5 inhibitor use (sildenafil)", "Severe hypotension", "HOCM"],
                "monitoring": ["Blood pressure", "Headache symptom assessment"]
            }
        ],
        "harrison_note": "All CAD patients require antiplatelet + statin + beta-blocker + nitrate (symptom control)."
    },

    "HYPOTHYROIDISM": {
        "name": "Hypothyroidism",
        "code": "HYPO",
        "category": "Endocrine",
        "color": "#1abc9c",
        "icon": "🦋",
        "symptoms": [
            "Fatigue, weight gain despite reduced appetite",
            "Cold intolerance, lethargy",
            "Dry coarse skin, thinning hair",
            "Loss of outer third of eyebrows (Madarosis)",
            "Non-pitting periorbital edema (Myxedema)",
            "Constipation",
            "Bradycardia",
            "Memory impairment ('brain fog')",
            "Menorrhagia, subfertility"
        ],
        "biomarker_thresholds": {
            "heart_rate": {"low": 60, "bradycardia": 50, "unit": "BPM"},
            "body_temperature": {"low": 36.0, "hypothermic": 35.5, "unit": "°C"}
        },
        "drugs": [
            {
                "class": "Synthetic Thyroid Hormone",
                "medications": ["Levothyroxine (L-T4)"],
                "mechanism": "Standard replacement therapy dosed by body weight ~1.6 mcg/kg daily; taken fasting 30–60 min before breakfast.",
                "dosage": "1.6 mcg/kg/day for healthy adults; start 12.5–25 mcg/day in elderly/cardiac patients",
                "route": "Oral",
                "frequency": "Once daily on empty stomach",
                "adverse_effects": [
                    "Over-replacement — Iatrogenic Thyrotoxicosis:",
                    "Palpitations, tachycardia",
                    "Atrial fibrillation",
                    "Tremors, insomnia",
                    "Heat intolerance, weight loss",
                    "Anxiety",
                    "Accelerated bone mineral loss / osteoporosis"
                ],
                "contraindications": ["Uncorrected adrenal insufficiency", "Untreated thyrotoxicosis"],
                "monitoring": ["TSH at 6–8 weeks post initiation/dose change", "Free T4", "Heart rate"]
            }
        ],
        "harrison_note": "Monitor TSH every 6–8 weeks after dose changes. Start low in elderly/cardiac patients."
    },

    "ASTHMA": {
        "name": "Bronchial Asthma",
        "code": "ASTHMA",
        "category": "Respiratory",
        "color": "#3498db",
        "icon": "🫁",
        "symptoms": [
            "Episodic expiratory wheezing",
            "Shortness of breath",
            "Chest tightness",
            "Nocturnal/early morning cough",
            "Triggered by allergens, exercise, cold air, viral infections",
            "Severe: tachypnea, accessory muscle use",
            "Critical: 'silent chest' (airway closure)"
        ],
        "biomarker_thresholds": {
            "spo2": {"low": 95, "critical": 90, "unit": "%"},
            "heart_rate": {"elevated": 100, "unit": "BPM"},
            "respiratory_rate": {"elevated": 20, "unit": "breaths/min"}
        },
        "drugs": [
            {
                "class": "Inhaled Corticosteroid (ICS)",
                "medications": ["Budesonide", "Fluticasone"],
                "mechanism": "Mainstay maintenance anti-inflammatory control therapy; suppresses airway inflammation.",
                "dosage": "Budesonide 200–800 mcg/day; Fluticasone 100–500 mcg/day (inhaled)",
                "route": "Inhaled",
                "frequency": "Twice daily",
                "adverse_effects": [
                    "Oropharyngeal candidiasis (thrush)",
                    "Dysphonia (hoarseness)",
                    "Cough",
                    "Minimal systemic effects at standard doses"
                ],
                "contraindications": ["Active pulmonary TB (use cautiously)"],
                "monitoring": ["Symptom control", "Growth in children", "Rinse mouth after use"]
            },
            {
                "class": "Short-Acting Beta-Agonist (SABA)",
                "medications": ["Salbutamol (Albuterol)"],
                "mechanism": "Rescue bronchodilator for acute symptom relief and exercise-induced bronchospasm.",
                "dosage": "100–200 mcg (1–2 puffs) PRN; max 8 puffs/day",
                "route": "Inhaled",
                "frequency": "As needed (rescue)",
                "adverse_effects": [
                    "Skeletal muscle tremor",
                    "Tachycardia",
                    "Palpitations",
                    "Hypokalemia (at high doses)"
                ],
                "contraindications": ["Tachyarrhythmia"],
                "monitoring": ["Frequency of rescue use (>2x/week = poor control)", "Heart rate"]
            },
            {
                "class": "Long-Acting Beta-Agonist (LABA)",
                "medications": ["Formoterol", "Salmeterol"],
                "mechanism": "Combined always with ICS for maintenance bronchodilation (Formoterol also used as MART).",
                "dosage": "Formoterol 6–12 mcg twice daily; Salmeterol 50 mcg twice daily",
                "route": "Inhaled",
                "frequency": "Twice daily",
                "adverse_effects": [
                    "Tremors",
                    "Palpitations",
                    "Headache",
                    "Hypokalemia",
                    "⚠️ NEVER use as monotherapy without ICS (Black Box Warning)"
                ],
                "contraindications": ["Monotherapy without ICS", "Status asthmaticus"],
                "monitoring": ["Asthma control", "Heart rate", "Potassium"]
            },
            {
                "class": "Leukotriene Receptor Antagonist",
                "medications": ["Montelukast"],
                "mechanism": "Oral anti-inflammatory targeting CysLT1 receptor; effective in allergic asthma/rhinitis.",
                "dosage": "10 mg once daily",
                "route": "Oral",
                "frequency": "Once daily (evening)",
                "adverse_effects": [
                    "Neuropsychiatric events (agitation, depression, nightmares)",
                    "Headache",
                    "GI upset"
                ],
                "contraindications": ["History of neuropsychiatric events with Montelukast"],
                "monitoring": ["Mood/behavioral changes", "Symptom response at 4 weeks"]
            }
        ],
        "harrison_note": "GINA stepwise approach. ICS is cornerstone; SABA for rescue. LABA only with ICS."
    },

    "OA": {
        "name": "Osteoarthritis",
        "code": "OA",
        "category": "Musculoskeletal",
        "color": "#f39c12",
        "icon": "🦴",
        "symptoms": [
            "Mechanical pain aggravated by use/weight-bearing",
            "Pain relieved by rest",
            "Morning stiffness <30 minutes",
            "Crepitus (grating sensation)",
            "Joint enlargement (osteophytes)",
            "Reduced range of motion",
            "Heberden's nodes (DIP), Bouchard's nodes (PIP)"
        ],
        "biomarker_thresholds": {
            "body_temperature": {"elevated": 37.5, "unit": "°C"},
            "heart_rate": {"elevated": 100, "unit": "BPM"}
        },
        "drugs": [
            {
                "class": "Topical NSAID",
                "medications": ["Diclofenac Gel / Patch"],
                "mechanism": "First-line for knee/hand OA; reduces local PGE2 synthesis with low systemic absorption.",
                "dosage": "Diclofenac 1% gel: 2–4 g applied 3–4x/day to affected joint",
                "route": "Topical",
                "frequency": "3–4 times daily",
                "adverse_effects": [
                    "Local skin irritation",
                    "Pruritus",
                    "Mild erythema",
                    "Rare systemic GI/renal effects"
                ],
                "contraindications": ["Open wounds/broken skin", "Sun-damaged skin"],
                "monitoring": ["Local skin reaction assessment"]
            },
            {
                "class": "Oral Analgesic",
                "medications": ["Acetaminophen (Paracetamol)"],
                "mechanism": "Mild-to-moderate symptomatic pain relief; non-inflammatory pain management.",
                "dosage": "325–650 mg every 4–6 hours; max 3–4 g/day",
                "route": "Oral",
                "frequency": "Every 4–6 hours as needed",
                "adverse_effects": [
                    "Hepatotoxicity (doses >3–4 g/day or with alcohol use)"
                ],
                "contraindications": ["Severe hepatic disease", "Chronic alcohol use disorder"],
                "monitoring": ["LFTs in high-risk patients", "Total daily dose tracking"]
            },
            {
                "class": "Oral NSAID",
                "medications": ["Ibuprofen", "Naproxen", "Celecoxib"],
                "mechanism": "Inhibits cyclooxygenase; indicated for persistent moderate-to-severe symptoms.",
                "dosage": "Ibuprofen 400–800 mg TID; Naproxen 500 mg BID; Celecoxib 200 mg BID",
                "route": "Oral",
                "frequency": "2–3 times daily with food",
                "adverse_effects": [
                    "Gastric ulceration",
                    "GI bleeding",
                    "Fluid retention",
                    "Hypertension",
                    "Acute kidney injury",
                    "Increased cardiovascular thrombotic risk (COX-2)"
                ],
                "contraindications": ["Active PUD", "eGFR <30", "Recent MI", "Concurrent anticoagulation"],
                "monitoring": ["Renal function", "Blood pressure", "GI symptoms", "CBC"]
            },
            {
                "class": "Intra-Articular Corticosteroid",
                "medications": ["Triamcinolone Acetonide"],
                "mechanism": "Direct intra-articular injection for acute severe knee OA pain spikes.",
                "dosage": "Triamcinolone acetonide 40 mg/mL injection",
                "route": "Intra-articular injection",
                "frequency": "Max 3–4 times/year per joint",
                "adverse_effects": [
                    "Post-injection flare",
                    "Localized articular cartilage damage (if overused)",
                    "Risk of septic arthritis",
                    "Transient hyperglycemia"
                ],
                "contraindications": ["Joint infection", "Bacteremia", "Uncontrolled diabetes (relative)"],
                "monitoring": ["Blood glucose in diabetics post-injection", "Joint infection signs"]
            }
        ],
        "harrison_note": "Non-pharmacological measures (exercise, weight loss) are essential alongside pharmacotherapy."
    },

    "COPD": {
        "name": "COPD",
        "code": "COPD",
        "category": "Respiratory",
        "color": "#2980b9",
        "icon": "💨",
        "symptoms": [
            "Chronic progressive dyspnea (worse with exertion)",
            "Chronic cough, chronic sputum production",
            "Hyperinflated chest ('barrel chest')",
            "Prolonged expiratory phase",
            "Wheezing, reduced breath sounds",
            "Pursed-lip breathing",
            "Peripheral cyanosis",
            "Muscle wasting, pulmonary cachexia"
        ],
        "biomarker_thresholds": {
            "spo2": {"low": 95, "critical": 88, "unit": "%"},
            "heart_rate": {"elevated": 100, "unit": "BPM"},
            "respiratory_rate": {"elevated": 20, "unit": "breaths/min"}
        },
        "drugs": [
            {
                "class": "Long-Acting Antimuscarinic (LAMA)",
                "medications": ["Tiotropium", "Umeclidinium"],
                "mechanism": "First-line long-acting bronchodilator; blocks M3 receptors, reducing bronchoconstriction and mucus secretion.",
                "dosage": "Tiotropium 18 mcg/day (DPI) or 5 mcg/day (SMI); Umeclidinium 62.5 mcg/day",
                "route": "Inhaled",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Dry mouth (xerostomia)",
                    "Urinary retention",
                    "Narrow-angle glaucoma exacerbation",
                    "Metallic taste"
                ],
                "contraindications": ["Narrow-angle glaucoma", "Benign prostatic hyperplasia with urinary retention"],
                "monitoring": ["Symptom improvement (dyspnea, exacerbation frequency)", "Urinary symptoms"]
            },
            {
                "class": "Long-Acting Beta-Agonist (LABA)",
                "medications": ["Indacaterol", "Formoterol"],
                "mechanism": "Relaxes airway smooth muscle to improve FEV1 and reduce breathlessness.",
                "dosage": "Indacaterol 75–150 mcg/day; Formoterol 12 mcg twice daily",
                "route": "Inhaled",
                "frequency": "Once or twice daily",
                "adverse_effects": [
                    "Tachycardia",
                    "Cardiac dysrhythmias",
                    "Muscle tremors",
                    "Hypokalemia"
                ],
                "contraindications": ["Tachyarrhythmia"],
                "monitoring": ["Heart rate", "Potassium", "FEV1"]
            },
            {
                "class": "Inhaled Corticosteroid (ICS)",
                "medications": ["Fluticasone", "Budesonide"],
                "mechanism": "Added to LAMA/LABA in patients with frequent exacerbations or eosinophils ≥300/µL.",
                "dosage": "Fluticasone 500 mcg BID; Budesonide 400 mcg BID",
                "route": "Inhaled",
                "frequency": "Twice daily",
                "adverse_effects": [
                    "Increased risk of pneumonia",
                    "Oral candidiasis",
                    "Dysphonia",
                    "Skin bruising"
                ],
                "contraindications": ["Active pulmonary TB"],
                "monitoring": ["Annual CXR (pneumonia)", "Symptoms of oral candidiasis"]
            },
            {
                "class": "PDE4 Inhibitor",
                "medications": ["Roflumilast"],
                "mechanism": "Oral anti-inflammatory for severe COPD with chronic bronchitis and history of exacerbations.",
                "dosage": "500 mcg once daily",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Diarrhea",
                    "Nausea",
                    "Weight loss",
                    "Insomnia",
                    "Psychiatric symptoms (anxiety, depression)"
                ],
                "contraindications": ["Moderate-to-severe liver impairment", "History of depression/suicidal ideation"],
                "monitoring": ["Weight", "Mood assessment", "LFTs"]
            }
        ],
        "harrison_note": "GOLD guidelines: Stepwise management. LAMA ± LABA first; add ICS only in high exacerbation risk."
    },

    "TB": {
        "name": "Pulmonary Tuberculosis",
        "code": "TB",
        "category": "Infectious",
        "color": "#27ae60",
        "icon": "🦠",
        "symptoms": [
            "Persistent cough >2–3 weeks",
            "Sputum production, hemoptysis",
            "Pleuritic chest pain",
            "Low-grade fever with evening temperature spikes",
            "Drenching night sweats",
            "Unexplained weight loss",
            "Anorexia",
            "Profound malaise/fatigue"
        ],
        "biomarker_thresholds": {
            "body_temperature": {"elevated": 37.5, "fever": 38.0, "unit": "°C"},
            "spo2": {"low": 95, "critical": 90, "unit": "%"},
            "heart_rate": {"elevated": 100, "unit": "BPM"}
        },
        "drugs": [
            {
                "class": "Isoniazid (INH/H)",
                "medications": ["Isoniazid"],
                "mechanism": "Bactericidal; inhibits mycolic acid cell wall synthesis. Used in both intensive and continuation phases.",
                "dosage": "5 mg/kg/day (max 300 mg/day); co-prescribe Pyridoxine 10–25 mg/day",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Peripheral neuropathy (prevented by Pyridoxine/Vit B6)",
                    "Hepatotoxicity",
                    "Drug-induced lupus erythematosus"
                ],
                "contraindications": ["Active hepatic disease (ALT >3x ULN)", "Prior INH hepatitis"],
                "monitoring": ["LFTs monthly", "Peripheral neuropathy symptoms", "Pyridoxine co-administration"]
            },
            {
                "class": "Rifampicin (RIF/R)",
                "medications": ["Rifampicin"],
                "mechanism": "Bactericidal; inhibits bacterial DNA-dependent RNA polymerase. Crucial throughout 6 months.",
                "dosage": "10 mg/kg/day (max 600 mg/day)",
                "route": "Oral",
                "frequency": "Once daily (fasting)",
                "adverse_effects": [
                    "Benign orange-red discoloration of body fluids (urine, tears, sweat)",
                    "Hepatotoxicity",
                    "GI distress",
                    "Potent CYP450 inducer (multiple drug interactions)"
                ],
                "contraindications": ["Severe hepatic disease", "Concurrent use of HIV PIs/NNRTIs (consult ID)"],
                "monitoring": ["LFTs", "Drug interactions review", "Orange fluid coloration counselling"]
            },
            {
                "class": "Pyrazinamide (PZA/Z)",
                "medications": ["Pyrazinamide"],
                "mechanism": "Sterilizing agent active in acidic intracellular environments; used during 2-month intensive phase.",
                "dosage": "15–30 mg/kg/day (max 2 g/day); use for first 2 months only",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Hyperuricemia (gout/arthralgia)",
                    "Severe hepatotoxicity",
                    "GI intolerance",
                    "Photosensitivity"
                ],
                "contraindications": ["Gout", "Severe hepatic disease"],
                "monitoring": ["Uric acid", "LFTs", "Arthralgias"]
            },
            {
                "class": "Ethambutol (EMB/E)",
                "medications": ["Ethambutol"],
                "mechanism": "Bacteriostatic; inhibits arabinosyl transferase; prevents resistant strains in intensive phase.",
                "dosage": "15–20 mg/kg/day (max 1.6 g/day); use for first 2 months",
                "route": "Oral",
                "frequency": "Once daily",
                "adverse_effects": [
                    "Optic neuritis (decreased visual acuity)",
                    "Loss of red-green color discrimination"
                ],
                "contraindications": ["Pre-existing optic neuritis", "Inability to monitor visual acuity"],
                "monitoring": ["Baseline + monthly visual acuity testing", "Red-green color discrimination", "Renal function"]
            }
        ],
        "harrison_note": "Standard regimen: 2HRZE / 4HR (6 months total). Baseline LFTs essential before initiation. DOT recommended."
    }
}

# Biomarker-to-Disease Scoring Rules
BIOMARKER_DISEASE_RULES = {
    "blood_glucose": [
        {"condition": ">= 200", "diseases": ["T1DM", "T2DM"], "weight": 0.9},
        {"condition": ">= 126", "diseases": ["T2DM"], "weight": 0.7},
        {"condition": ">= 100", "diseases": ["T2DM"], "weight": 0.3},
    ],
    "blood_pressure_systolic": [
        {"condition": ">= 180", "diseases": ["HYPERTENSION"], "weight": 1.0},
        {"condition": ">= 140", "diseases": ["HYPERTENSION", "CAD"], "weight": 0.8},
        {"condition": ">= 130", "diseases": ["HYPERTENSION"], "weight": 0.5},
    ],
    "heart_rate": [
        {"condition": "<= 50", "diseases": ["HYPOTHYROIDISM"], "weight": 0.7},
        {"condition": "<= 60", "diseases": ["HYPOTHYROIDISM", "CAD"], "weight": 0.4},
        {"condition": ">= 100", "diseases": ["ASTHMA", "COPD", "TB", "IDA", "CAD"], "weight": 0.5},
        {"condition": ">= 120", "diseases": ["ASTHMA", "COPD", "TB"], "weight": 0.7},
    ],
    "spo2": [
        {"condition": "<= 88", "diseases": ["COPD", "ASTHMA"], "weight": 0.9},
        {"condition": "<= 92", "diseases": ["COPD", "ASTHMA", "TB"], "weight": 0.7},
        {"condition": "<= 95", "diseases": ["ASTHMA", "COPD", "IDA", "TB"], "weight": 0.4},
    ],
    "body_temperature": [
        {"condition": ">= 38.5", "diseases": ["TB"], "weight": 0.8},
        {"condition": ">= 37.5", "diseases": ["TB", "ASTHMA"], "weight": 0.4},
        {"condition": "<= 35.5", "diseases": ["HYPOTHYROIDISM"], "weight": 0.8},
        {"condition": "<= 36.0", "diseases": ["HYPOTHYROIDISM"], "weight": 0.5},
    ],
    "activity_level": [
        {"condition": "<= 2000", "diseases": ["HYPOTHYROIDISM", "IDA", "OA", "COPD"], "weight": 0.4},
        {"condition": "<= 1000", "diseases": ["HYPOTHYROIDISM", "IDA", "COPD"], "weight": 0.6},
    ],
    "stress_index": [
        {"condition": ">= 80", "diseases": ["HYPERTENSION", "CAD"], "weight": 0.5},
        {"condition": ">= 60", "diseases": ["HYPERTENSION", "CAD", "ASTHMA"], "weight": 0.3},
    ]
}
