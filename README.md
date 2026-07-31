# 🧬 DigiTwin-XR: Patient Digital Twin System

> **A Digital Twin-based clinical decision support system (CDSS) that uses real-time biomarkers to enable personalized and safer medication recommendations.**

![DigiTwin-XR Banner](https://img.shields.io/badge/Status-Prototype_Complete-success?style=for-the-badge) ![Python](https://img.shields.io/badge/Backend-Flask_REST_API-3776AB?style=for-the-badge&logo=python&logoColor=white) ![Three.js](https://img.shields.io/badge/VR_Room-Three.js-black?style=for-the-badge&logo=three.js&logoColor=white)

Current medication prescribing often relies on limited patient information and episodic clinical consultations. **DigiTwin-XR** bridges this gap by continuously monitoring patient-specific health data via a wearable simulator, building a historical baseline, and comparing live metrics against a clinical knowledge base (based on Harrison's Principles of Internal Medicine) to output personalized, safer drug recommendations inside a 3D Virtual Clinical Room.

---

## 🏗️ System Architecture

The ecosystem consists of three decoupled components that communicate via REST APIs:

```mermaid
graph TD
    %% Define Styles
    classDef wearable fill:#1e293b,stroke:#3b82f6,stroke-width:2px,color:#fff
    classDef backend fill:#0f172a,stroke:#10b981,stroke-width:2px,color:#fff
    classDef vr fill:#f8fafc,stroke:#3b82f6,stroke-width:2px,color:#0f172a
    classDef db fill:#334155,stroke:#94a3b8,stroke-width:2px,color:#fff
    classDef kb fill:#475569,stroke:#eab308,stroke-width:2px,color:#fff

    subgraph Site 1: Patient Side
        W[⌚ Wearable Simulator<br/>HTML/JS/CSS]:::wearable
    end

    subgraph Site 2: Server Side
        API(Flask REST API):::backend
        DT{Digital Twin Engine<br/>& CDSS Logic}:::backend
        DB[(SQLite Database<br/>Patient Histories)]:::db
        KB[[Harrison's Knowledge Base<br/>10 Diseases]]:::kb
    end

    subgraph Site 3: Clinical Side
        VR[🏥 VR Clinical Room<br/>Three.js + HTML/JS]:::vr
    end

    %% Data Flow
    W -- "POST /api/biomarkers<br/>(Live Vitals Data)" --> API
    API <--> DB
    API <--> DT
    DT <--> KB
    API -- "GET /api/twin/{id}<br/>(Health Score, CDSS Recs)" --> VR
```

### 🗂️ Component Breakdown

#### 1. Site 1: Wearable Simulator (Smartwatch UI)
- Simulates continuous biometric data collection (Heart Rate, Blood Pressure, SpO₂, Glucose, Temp, Sleep, Activity, Stress).
- Contains 6 pre-built clinical scenarios (e.g., Hypertensive Crisis, Hypoglycemic Event, Asthma Exacerbation) for testing.
- Manual entry mode for custom data injection.

#### 2. Site 2: Backend API & CDSS Engine (Flask + Python)
- **Database (`database.py`)**: Stores patient registry and historical biometric readings.
- **Twin Engine (`digital_twin.py`)**: Computes statistical baselines (mean, standard deviation, trends) from 48-hour trailing data.
- **CDSS**: Analyzes real-time deviations from the baseline against threshold rules.
- **Pharmacotherapy KB (`pharmacotherapy.py`)**: Encodes treatment protocols for 10 major conditions (T1DM, T2DM, Hypertension, IDA, CAD, Hypothyroidism, Asthma, OA, COPD, TB) complete with dosages, contraindications, and ADRs.

#### 3. Site 3: VR Clinical Room (Three.js Web App)
- **3D Environment**: A fully rendered clinical room with volumetric lighting, medical equipment, and an animated human body mesh.
- **Biomarker Overlays**: Floating UI cards anchored to the anatomical model mapping metrics to physiological systems (e.g., Brain, Heart, Abdomen).
- **Clinical Dashboard**: Real-time panels displaying Digital Twin Health Scores, Disease Confidence Metrics (%), and detailed Harrison's Drug References.

---

## ⚙️ Data Flow & CDSS Logic Workflow

```mermaid
sequenceDiagram
    autonumber
    participant W as Wearable Simulator
    participant API as Flask API
    participant DB as SQLite DB
    participant DT as Twin Engine
    participant VR as VR Clinical Room

    W->>API: POST Live Biomarkers (HR, BP, SpO2, etc.)
    API->>DB: Store Reading
    VR->>API: GET Twin State for Patient X
    API->>DB: Fetch last 48 hrs of data
    API->>DT: Process data payload
    Note over DT: 1. Calculate Baselines & Trends
    Note over DT: 2. Run Threshold Rules (e.g. Glucose > 126)
    Note over DT: 3. Cross-reference with Known Conditions
    Note over DT: 4. Generate Disease Confidence Scores
    Note over DT: 5. Fetch Drugs from Knowledge Base
    Note over DT: 6. Apply Safety/Allergy Filters
    DT-->>API: Return JSON (Scores, Recs, Alerts)
    API-->>VR: JSON Payload
    VR->>VR: Update 3D Model, Annotations, UI Panels
```

---

## 🚀 How to Run Locally

You can launch the entire stack automatically using the included batch script on Windows:

1. **Launch the Stack**
   Double-click the `START_ALL.bat` file in the root directory.
   *(This opens 3 background terminal windows for the servers and automatically launches the web interfaces in your default browser).*

2. **Manual Startup**
   If you prefer to run them individually:
   ```bash
   # Terminal 1: Backend API (Port 5000)
   cd site-2-backend
   pip install -r requirements.txt
   python app.py

   # Terminal 2: Wearable Simulator (Port 3001)
   cd site-1-wearable
   python -m http.server 3001

   # Terminal 3: VR Clinical Room (Port 3003)
   cd site-3-vr-room
   python -m http.server 3003
   ```

3. **Access the Interfaces:**
   - **Backend API**: `http://localhost:5000`
   - **Wearable Simulator**: `http://localhost:3001`
   - **VR Clinical Room**: `http://localhost:3003`

---

## 🎨 Customizing the 3D Model
The VR room dynamically loads a custom base mesh. To update the patient model:
1. Replace the files in `site-3-vr-room/man_base_mesh/` with your own `.gltf` or `.glb` model.
2. The `app.js` script inside the VR room will automatically apply the clinical holographic shader and attach breathing/heartbeat animations to it.
