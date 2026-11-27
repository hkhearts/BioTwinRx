// DigiTwin-XR — Wearable Simulator App Logic

const BACKEND_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ? (window.location.port === '5000' ? '' : 'http://localhost:5000')
  : '';

// ─── State ────────────────────────────────────────────────────────────────────
let state = {
  patients: [],
  selectedPatient: null,
  currentData: null,
  mode: 'auto',
  simRunning: false,
  simTimer: null,
  logEntries: [],
  readingCount: 0,
};

// ─── Simulation Scenarios ─────────────────────────────────────────────────────
const SCENARIOS = {
  normal: {
    heart_rate: [65, 85], bp_sys: [110, 125], bp_dia: [70, 82],
    spo2: [97, 100], blood_glucose: [80, 100], body_temperature: [36.4, 37.0],
    sleep_quality: [65, 80], activity_level: [5000, 10000], stress_index: [20, 40]
  },
  stress: {
    heart_rate: [95, 130], bp_sys: [145, 175], bp_dia: [90, 105],
    spo2: [96, 99], blood_glucose: [110, 150], body_temperature: [37.0, 37.5],
    sleep_quality: [35, 55], activity_level: [8000, 14000], stress_index: [70, 95]
  },
  hypo: {
    heart_rate: [90, 120], bp_sys: [95, 115], bp_dia: [60, 75],
    spo2: [96, 99], blood_glucose: [45, 70], body_temperature: [36.2, 36.8],
    sleep_quality: [40, 60], activity_level: [2000, 5000], stress_index: [50, 75]
  },
  hyper: {
    heart_rate: [75, 100], bp_sys: [170, 200], bp_dia: [105, 120],
    spo2: [95, 98], blood_glucose: [100, 140], body_temperature: [36.5, 37.2],
    sleep_quality: [40, 60], activity_level: [3000, 8000], stress_index: [60, 85]
  },
  asthma: {
    heart_rate: [100, 130], bp_sys: [115, 135], bp_dia: [70, 85],
    spo2: [88, 94], blood_glucose: [85, 110], body_temperature: [37.0, 38.0],
    sleep_quality: [30, 50], activity_level: [1000, 4000], stress_index: [65, 90]
  },
  fever: {
    heart_rate: [95, 125], bp_sys: [105, 125], bp_dia: [65, 80],
    spo2: [93, 97], blood_glucose: [90, 130], body_temperature: [38.2, 40.0],
    sleep_quality: [25, 45], activity_level: [500, 3000], stress_index: [55, 80]
  }
};

const NORMAL_RANGES = {
  heart_rate: { min: 60, max: 100, unit: 'BPM' },
  blood_pressure_systolic: { min: 90, max: 120, unit: 'mmHg' },
  blood_pressure_diastolic: { min: 60, max: 80, unit: 'mmHg' },
  spo2: { min: 95, max: 100, unit: '%' },
  blood_glucose: { min: 70, max: 100, unit: 'mg/dL' },
  body_temperature: { min: 36.1, max: 37.2, unit: '°C' },
  sleep_quality: { min: 60, max: 100, unit: 'score' },
  activity_level: { min: 5000, max: 15000, unit: 'steps' },
  stress_index: { min: 0, max: 40, unit: 'score' }
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function randBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function gauss(mean, std) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return mean + std * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function now() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function getBiomarkerStatus(value, key) {
  const range = NORMAL_RANGES[key];
  if (!range) return { label: 'N/A', cls: '', color: '#64748b' };

  const isSpO2 = key === 'spo2';
  const isStress = key === 'stress_index';
  const isSleep = key === 'sleep_quality';
  const isActivity = key === 'activity_level';

  // For metrics where lower is bad
  if (isSpO2 || isSleep || isActivity) {
    if (value >= range.min) return { label: 'Normal', cls: '', color: '#10b981' };
    if (value >= range.min * 0.92) return { label: 'Low', cls: 'warn', color: '#f59e0b' };
    return { label: 'Critical', cls: 'alert', color: '#ef4444' };
  }

  // For stress (lower is better)
  if (isStress) {
    if (value <= range.max) return { label: 'Normal', cls: '', color: '#10b981' };
    if (value <= range.max * 1.5) return { label: 'High', cls: 'warn', color: '#f59e0b' };
    return { label: 'Critical', cls: 'alert', color: '#ef4444' };
  }

  // General: normal range
  if (value >= range.min && value <= range.max) return { label: 'Normal', cls: '', color: '#10b981' };
  if (value < range.min) {
    const dev = (range.min - value) / range.min;
    return dev > 0.2
      ? { label: 'Critical', cls: 'alert', color: '#ef4444' }
      : { label: 'Low', cls: 'warn', color: '#f59e0b' };
  } else {
    const dev = (value - range.max) / range.max;
    return dev > 0.2
      ? { label: 'Critical', cls: 'alert', color: '#ef4444' }
      : { label: 'High', cls: 'warn', color: '#f59e0b' };
  }
}

// ─── Clock ────────────────────────────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  document.getElementById('watchTime').textContent = timeStr;
  document.getElementById('watchDate').textContent = dateStr;
}

// ─── Backend Connection ───────────────────────────────────────────────────────
async function checkConnection() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/health`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      document.getElementById('connectionDot').className = 'status-dot online';
      document.getElementById('connectionStatus').textContent = 'Backend Online';
      return true;
    }
  } catch (e) {}
  document.getElementById('connectionDot').className = 'status-dot offline';
  document.getElementById('connectionStatus').textContent = 'Backend Offline';
  return false;
}

// ─── Patients ─────────────────────────────────────────────────────────────────
async function loadPatients() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/patients`);
    const data = await res.json();
    state.patients = data.patients || [];
    populatePatientSelect();
  } catch (e) {
    console.warn('Could not load patients:', e);
    // Use demo data if backend offline
    state.patients = [
      { patient_id: 'PT-001', name: 'Arjun Mehta', age: 52, gender: 'Male', existing_conditions: '["T2DM","HTN"]' },
      { patient_id: 'PT-002', name: 'Priya Sharma', age: 38, gender: 'Female', existing_conditions: '["Asthma","IDA"]' },
      { patient_id: 'PT-003', name: 'Rajesh Kumar', age: 65, gender: 'Male', existing_conditions: '["CAD","COPD"]' },
      { patient_id: 'PT-004', name: 'Meera Nair', age: 45, gender: 'Female', existing_conditions: '["Hypothyroidism"]' },
      { patient_id: 'PT-005', name: 'Vikram Singh', age: 29, gender: 'Male', existing_conditions: '["TB","T1DM"]' },
    ];
    populatePatientSelect();
  }
}

function populatePatientSelect() {
  const select = document.getElementById('patientSelect');
  select.innerHTML = '<option value="">— Select Patient —</option>';
  state.patients.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.patient_id;
    opt.textContent = `${p.patient_id} — ${p.name} (${p.age}y, ${p.gender})`;
    select.appendChild(opt);
  });
  select.addEventListener('change', onPatientChange);
}

function onPatientChange(e) {
  const pid = e.target.value;
  state.selectedPatient = state.patients.find(p => p.patient_id === pid) || null;
  updatePatientDisplay();
}

function updatePatientDisplay() {
  const p = state.selectedPatient;
  const info = document.getElementById('patientInfo');
  const badge = document.getElementById('watchPatientBadge');

  if (!p) {
    info.style.display = 'none';
    document.getElementById('watchPatientId').textContent = 'No Patient';
    return;
  }

  info.style.display = 'block';
  document.getElementById('patientAvatar').textContent = p.name[0];
  document.getElementById('patientName').textContent = p.name;
  document.getElementById('patientMeta').textContent = `${p.age}y • ${p.gender} • ${p.patient_id}`;
  document.getElementById('watchPatientId').textContent = p.patient_id;

  // Parse conditions
  let conditions = [];
  try { conditions = JSON.parse(p.existing_conditions || '[]'); } catch(e) {}
  const tagsEl = document.getElementById('patientTags');
  tagsEl.innerHTML = conditions.map(c =>
    `<span class="patient-tag">${typeof c === 'string' ? c : c}</span>`
  ).join('');
}

// ─── Data Generation ──────────────────────────────────────────────────────────
function generateReading(scenario = 'normal') {
  const s = SCENARIOS[scenario] || SCENARIOS.normal;
  return {
    heart_rate: Math.round(clamp(gauss((s.heart_rate[0]+s.heart_rate[1])/2, 6), 30, 220)),
    blood_pressure_systolic: Math.round(clamp(gauss((s.bp_sys[0]+s.bp_sys[1])/2, 8), 70, 250)),
    blood_pressure_diastolic: Math.round(clamp(gauss((s.bp_dia[0]+s.bp_dia[1])/2, 5), 40, 150)),
    spo2: parseFloat(clamp(gauss((s.spo2[0]+s.spo2[1])/2, 1.2), 70, 100).toFixed(1)),
    blood_glucose: Math.round(clamp(gauss((s.blood_glucose[0]+s.blood_glucose[1])/2, 12), 40, 600)),
    body_temperature: parseFloat(clamp(gauss((s.body_temperature[0]+s.body_temperature[1])/2, 0.2), 34, 42).toFixed(1)),
    sleep_quality: Math.round(clamp(gauss((s.sleep_quality[0]+s.sleep_quality[1])/2, 8), 0, 100)),
    activity_level: Math.round(clamp(gauss((s.activity_level[0]+s.activity_level[1])/2, 1200), 0, 50000)),
    stress_index: Math.round(clamp(gauss((s.stress_index[0]+s.stress_index[1])/2, 10), 0, 100)),
    source: 'simulated'
  };
}

// ─── Watch Display Update ─────────────────────────────────────────────────────
function updateWatchDisplay(data) {
  state.currentData = data;
  const d = data;

  // Heart Rate
  const hrEl = document.getElementById('hrValue');
  hrEl.textContent = d.heart_rate;
  animateECG(d.heart_rate);

  // SpO2 ring
  const spo2Pct = ((d.spo2 - 70) / 30) * 100;
  const circumference = 2 * Math.PI * 32;
  const offset = circumference - (spo2Pct / 100) * circumference;
  document.getElementById('spo2Ring').style.strokeDashoffset = offset;
  document.getElementById('spo2Value').textContent = d.spo2;

  // Ring color based on SpO2
  const spo2Ring = document.getElementById('spo2Ring');
  if (d.spo2 < 90) spo2Ring.style.stroke = '#ef4444';
  else if (d.spo2 < 95) spo2Ring.style.stroke = '#f59e0b';
  else spo2Ring.style.stroke = '#60a5fa';

  // BP
  document.getElementById('bpValue').textContent = `${d.blood_pressure_systolic}/${d.blood_pressure_diastolic}`;
  const bpStatus = getBiomarkerStatus(d.blood_pressure_systolic, 'blood_pressure_systolic');
  document.getElementById('metricBP').className = `watch-metric ${bpStatus.cls}`;

  // Glucose
  document.getElementById('glucoseValue').textContent = d.blood_glucose;
  const glucStatus = getBiomarkerStatus(d.blood_glucose, 'blood_glucose');
  document.getElementById('metricGlucose').className = `watch-metric ${glucStatus.cls}`;

  // Temp
  document.getElementById('tempValue').textContent = `${d.body_temperature}°`;
  const tempStatus = getBiomarkerStatus(d.body_temperature, 'body_temperature');
  document.getElementById('metricTemp').className = `watch-metric ${tempStatus.cls}`;

  // Steps
  document.getElementById('stepsValue').textContent = d.activity_level >= 1000
    ? `${(d.activity_level/1000).toFixed(1)}k`
    : d.activity_level;

  // Status bar
  document.getElementById('sleepValue').textContent = d.sleep_quality;
  document.getElementById('stressValue').textContent = d.stress_index;
  document.getElementById('sourceLabel').textContent = d.source === 'manual' ? 'MAN' : 'SIM';

  // Update status bars
  updateStatusBars(d);

  // Update log
  addLogEntry(d);

  // Pulse ring if any alert
  const hasAlert = [
    getBiomarkerStatus(d.heart_rate, 'heart_rate'),
    getBiomarkerStatus(d.spo2, 'spo2'),
    bpStatus, glucStatus
  ].some(s => s.cls === 'alert');

  document.getElementById('pulseRing').className = hasAlert ? 'pulse-ring active' : 'pulse-ring';
}

function animateECG(bpm) {
  // Adjust ECG speed based on BPM
  const speed = Math.max(0.3, 1.2 - (bpm - 60) / 120);
  const ecgPath = document.getElementById('ecgPath');
  ecgPath.style.strokeDasharray = '400';
  ecgPath.style.animation = 'none';
  void ecgPath.offsetWidth; // reflow
  ecgPath.style.animation = `ecg-trace ${speed}s ease-in-out infinite`;
}

function updateStatusBars(d) {
  const bars = [
    { key: 'heart_rate', value: d.heart_rate, range: [30, 200], ids: ['sbHR', 'sbHRVal', 'sbHRBadge'] },
    { key: 'blood_pressure_systolic', value: d.blood_pressure_systolic, range: [70, 220], ids: ['sbBP', 'sbBPVal', 'sbBPBadge'] },
    { key: 'spo2', value: d.spo2, range: [70, 100], ids: ['sbSpo2', 'sbSpo2Val', 'sbSpo2Badge'] },
    { key: 'blood_glucose', value: d.blood_glucose, range: [40, 400], ids: ['sbGlucose', 'sbGlucoseVal', 'sbGlucoseBadge'] },
    { key: 'body_temperature', value: d.body_temperature, range: [34, 42], ids: ['sbTemp', 'sbTempVal', 'sbTempBadge'] },
  ];

  bars.forEach(bar => {
    const pct = ((bar.value - bar.range[0]) / (bar.range[1] - bar.range[0])) * 100;
    const status = getBiomarkerStatus(bar.value, bar.key);
    const fill = document.getElementById(bar.ids[0]);
    const val = document.getElementById(bar.ids[1]);
    const badge = document.getElementById(bar.ids[2]);

    if (fill) {
      fill.style.width = `${clamp(pct, 2, 100)}%`;
      fill.style.backgroundColor = status.color;
    }
    if (val) val.textContent = bar.value;
    if (badge) {
      badge.textContent = status.label;
      badge.className = `sb-badge ${status.cls}`;
    }
  });
}

// ─── Log Entry ────────────────────────────────────────────────────────────────
function addLogEntry(data) {
  state.readingCount++;
  state.logEntries.unshift({ time: now(), data, source: data.source });
  if (state.logEntries.length > 50) state.logEntries.pop();

  const logEl = document.getElementById('dataLog');
  document.getElementById('logCount').textContent = `${state.readingCount} readings`;

  // Clear empty state
  const emptyEl = logEl.querySelector('.log-empty');
  if (emptyEl) emptyEl.remove();

  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.innerHTML = `
    <span class="log-time">${now()}</span>
    <span class="log-values">
      HR: ${data.heart_rate} | BP: ${data.blood_pressure_systolic}/${data.blood_pressure_diastolic} | 
      SpO₂: ${data.spo2}% | Gluc: ${data.blood_glucose}
    </span>
    <span class="log-source ${data.source === 'manual' ? 'manual' : 'sim'}">${data.source}</span>
  `;

  logEl.insertBefore(entry, logEl.firstChild);

  // Limit displayed entries
  const entries = logEl.querySelectorAll('.log-entry');
  if (entries.length > 15) entries[entries.length - 1].remove();
}

// ─── Simulation ───────────────────────────────────────────────────────────────
function setMode(mode) {
  state.mode = mode;
  document.getElementById('modeAuto').className = `mode-btn ${mode === 'auto' ? 'active' : ''}`;
  document.getElementById('modeManual').className = `mode-btn ${mode === 'manual' ? 'active' : ''}`;
  document.getElementById('autoControls').style.display = mode === 'auto' ? 'block' : 'none';
  document.getElementById('manualPanel').style.display = mode === 'manual' ? 'block' : 'none';

  if (mode === 'manual') {
    if (state.simRunning) toggleSimulation();
  }
}

function toggleSimulation() {
  if (!state.selectedPatient) {
    showSendFeedback('Please select a patient first', 'error');
    return;
  }

  state.simRunning = !state.simRunning;
  const btn = document.getElementById('simToggle');
  const icon = document.getElementById('simBtnIcon');
  const text = document.getElementById('simBtnText');

  if (state.simRunning) {
    btn.className = 'sim-btn running';
    icon.textContent = '⏸';
    text.textContent = 'Pause Simulation';
    runSimulation();
  } else {
    btn.className = 'sim-btn';
    icon.textContent = '▶';
    text.textContent = 'Start Simulation';
    if (state.simTimer) { clearInterval(state.simTimer); state.simTimer = null; }
  }
}

function runSimulation() {
  const scenario = document.getElementById('simScenario').value;
  const interval = parseInt(document.getElementById('simInterval').value);

  // Immediate first reading
  const reading = generateReading(scenario);
  updateWatchDisplay(reading);

  if (state.simTimer) clearInterval(state.simTimer);
  state.simTimer = setInterval(() => {
    if (!state.simRunning) { clearInterval(state.simTimer); return; }
    const scenario = document.getElementById('simScenario').value;
    const reading = generateReading(scenario);
    updateWatchDisplay(reading);
  }, interval);
}

// ─── Manual Data ──────────────────────────────────────────────────────────────
function applyManualData() {
  const reading = {
    heart_rate: parseFloat(document.getElementById('manHR').value) || 72,
    blood_pressure_systolic: parseFloat(document.getElementById('manBPS').value) || 120,
    blood_pressure_diastolic: parseFloat(document.getElementById('manBPD').value) || 80,
    spo2: parseFloat(document.getElementById('manSpo2').value) || 98,
    blood_glucose: parseFloat(document.getElementById('manGlucose').value) || 90,
    body_temperature: parseFloat(document.getElementById('manTemp').value) || 36.6,
    sleep_quality: parseFloat(document.getElementById('manSleep').value) || 70,
    activity_level: parseFloat(document.getElementById('manActivity').value) || 8000,
    stress_index: parseFloat(document.getElementById('manStress').value) || 30,
    source: 'manual'
  };
  updateWatchDisplay(reading);
}

// ─── Send to Backend ──────────────────────────────────────────────────────────
async function sendToBackend() {
  if (!state.selectedPatient) {
    showSendFeedback('Please select a patient first', 'error');
    return;
  }
  if (!state.currentData) {
    showSendFeedback('No data to send — run simulation first', 'error');
    return;
  }

  // Show transmission animation
  const anim = document.getElementById('transmissionAnim');
  anim.classList.add('active');

  const payload = {
    patient_id: state.selectedPatient.patient_id,
    ...state.currentData,
    source: state.mode === 'manual' ? 'manual' : 'wearable'
  };

  try {
    const res = await fetch(`${BACKEND_URL}/api/biomarkers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await res.json();
    if (res.ok) {
      showSendFeedback('✓ Data sent to backend successfully!', 'success');
      // Update last log entry source
      const firstEntry = document.querySelector('.log-entry .log-source');
      if (firstEntry) { firstEntry.textContent = 'sent'; firstEntry.className = 'log-source sent'; }
    } else {
      showSendFeedback(`Error: ${result.error || 'Failed to send'}`, 'error');
    }
  } catch (e) {
    showSendFeedback('Backend offline — check if Flask is running on port 5000', 'error');
  } finally {
    setTimeout(() => anim.classList.remove('active'), 2000);
  }
}

function showSendFeedback(msg, type) {
  const el = document.getElementById('sendFeedback');
  el.textContent = msg;
  el.className = `send-feedback ${type}`;
  setTimeout(() => { el.textContent = ''; el.className = 'send-feedback'; }, 4000);
}

// ─── ECG Animation CSS ────────────────────────────────────────────────────────
function injectECGKeyframe() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes ecg-trace {
      0% { stroke-dashoffset: 400; opacity: 0.4; }
      30% { opacity: 1; }
      100% { stroke-dashoffset: 0; opacity: 0.4; }
    }
    #ecgPath {
      stroke-dasharray: 400;
      stroke-dashoffset: 400;
    }
  `;
  document.head.appendChild(style);
}

// ─── Init ─────────────────────────────────────────────────────────────────────
async function init() {
  injectECGKeyframe();

  // Clock
  updateClock();
  setInterval(updateClock, 1000);

  // Connection check
  await checkConnection();
  setInterval(checkConnection, 15000);

  // Load patients
  await loadPatients();

  // Initialize display with placeholder data
  const placeholder = {
    heart_rate: 72, blood_pressure_systolic: 120, blood_pressure_diastolic: 80,
    spo2: 98, blood_glucose: 90, body_temperature: 36.6,
    sleep_quality: 70, activity_level: 8000, stress_index: 30, source: 'ready'
  };
  updateWatchDisplay(placeholder);
  // Clear log (placeholder shouldn't show)
  document.getElementById('dataLog').innerHTML = `
    <div class="log-empty">
      <div class="log-empty-icon">📋</div>
      <p>Select a patient and start simulation to see live data</p>
    </div>`;
  state.readingCount = 0;
  document.getElementById('logCount').textContent = '0 readings';
}

document.addEventListener('DOMContentLoaded', init);
