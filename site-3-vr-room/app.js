// DigiTwin-XR — VR Clinical Room | Three.js Scene + CDSS Integration
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BACKEND_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ? (window.location.port === '5000' ? '' : 'http://localhost:5000')
  : '';

// ─── State ────────────────────────────────────────────────────────────────────
const state = {
  patients: [],
  selectedPatient: null,
  twinData: null,
  autoRefresh: true,
  refreshTimer: null,
  annotationsVisible: true,
  wireframe: false,
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  humanMesh: null,
  heartMesh: null,
  particleSystem: null,
  bodyParts: {},
  animFrame: null,
};

// ─── Colors per disease ────────────────────────────────────────────────────────
const DISEASE_COLORS = {
  T1DM: '#e74c3c', T2DM: '#e67e22', HYPERTENSION: '#c0392b',
  IDA: '#8e44ad', CAD: '#e74c3c', HYPOTHYROIDISM: '#1abc9c',
  ASTHMA: '#3498db', OA: '#f39c12', COPD: '#2980b9', TB: '#27ae60'
};

const PATIENT_COLORS = ['#3b82f6','#8b5cf6','#10b981','#f59e0b','#ef4444'];

const NORMAL_RANGES = {
  heart_rate:                { min: 60,   max: 100,  unit: 'BPM',   label: 'Heart Rate',   icon: '❤️' },
  blood_pressure_systolic:   { min: 90,   max: 120,  unit: 'mmHg',  label: 'Systolic BP',  icon: '🩸' },
  blood_pressure_diastolic:  { min: 60,   max: 80,   unit: 'mmHg',  label: 'Diastolic BP', icon: '🩸' },
  spo2:                      { min: 95,   max: 100,  unit: '%',     label: 'SpO₂',         icon: '💨' },
  blood_glucose:             { min: 70,   max: 100,  unit: 'mg/dL', label: 'Blood Glucose', icon: '🍬' },
  body_temperature:          { min: 36.1, max: 37.2, unit: '°C',   label: 'Temperature',  icon: '🌡️' },
  sleep_quality:             { min: 60,   max: 100,  unit: 'score', label: 'Sleep Quality', icon: '💤' },
  activity_level:            { min: 5000, max: 15000,unit: 'steps', label: 'Activity',     icon: '🏃' },
  stress_index:              { min: 0,    max: 40,   unit: 'score', label: 'Stress Index', icon: '⚡' },
};

// ─────────────────────────────────────────────────────────────────────────────
// THREE.JS SCENE
// ─────────────────────────────────────────────────────────────────────────────
function initThreeScene() {
  const canvas = document.getElementById('threeCanvas');
  const wrapper = document.getElementById('viewportWrapper');

  // Renderer
  state.renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  state.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  state.renderer.setSize(wrapper.clientWidth, wrapper.clientHeight);
  state.renderer.shadowMap.enabled = true;
  state.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  state.renderer.toneMappingExposure = 1.1;
  state.renderer.setClearColor(0xe8edf5);

  // Scene
  state.scene = new THREE.Scene();
  state.scene.background = new THREE.Color(0xe8edf5);
  state.scene.fog = new THREE.Fog(0xe8edf5, 15, 50);

  // Camera
  state.camera = new THREE.PerspectiveCamera(45, wrapper.clientWidth / wrapper.clientHeight, 0.1, 100);
  state.camera.position.set(0, 1.6, 5.5);
  state.camera.lookAt(0, 1.0, 0);

  // Controls
  state.controls = new OrbitControls(state.camera, canvas);
  state.controls.target.set(0, 1.0, 0);
  state.controls.enableDamping = true;
  state.controls.dampingFactor = 0.05;
  state.controls.minDistance = 2;
  state.controls.maxDistance = 12;
  state.controls.maxPolarAngle = Math.PI * 0.75;
  state.controls.update();

  buildClinicalRoom();
  buildHumanModel();
  buildLighting();
  buildParticles();
  startRenderLoop();

  // Resize handler
  window.addEventListener('resize', onResize);

  // Hide loading after scene is ready
  setTimeout(() => {
    document.getElementById('sceneLoading').classList.add('hidden');
  }, 1800);
}

// ─── Clinical Room ────────────────────────────────────────────────────────────
function buildClinicalRoom() {
  const scene = state.scene;

  // ── Floor ──
  const floorGeo = new THREE.PlaneGeometry(20, 20);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.6,
    metalness: 0.05,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  // Floor grid lines
  const gridHelper = new THREE.GridHelper(20, 20, 0xdde4f0, 0xe8edf5);
  gridHelper.position.y = 0.001;
  scene.add(gridHelper);

  // ── Walls ──
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, metalness: 0 });

  // Back wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), wallMat);
  backWall.position.set(0, 4, -7);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Left wall
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-7, 4, 0);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  // Right wall
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(7, 4, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // ── Ceiling ──
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 8;
  scene.add(ceiling);

  // ── Examination Platform / Plinth ──
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.4, metalness: 0.1 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.1, 32), plinthMat);
  plinth.position.set(0, 0.05, 0);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  scene.add(plinth);

  // Plinth glow ring
  const ringGeo = new THREE.RingGeometry(0.72, 0.78, 64);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, side: THREE.DoubleSide, transparent: true, opacity: 0.5 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.12;
  scene.add(ring);
  state.glowRing = ring;

  // ── Clinical Desk (left) ──
  const deskMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5, metalness: 0.1 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2, 0.7, 0.8), deskMat);
  desk.position.set(-4, 0.35, -1);
  desk.castShadow = true;
  desk.receiveShadow = true;
  scene.add(desk);

  // Monitor on desk
  const monitorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xd1d5db }));
  monitorBase.position.set(-4, 0.725, -1.1);
  scene.add(monitorBase);

  const monitorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0xd1d5db }));
  monitorStem.position.set(-4, 0.95, -1.1);
  scene.add(monitorStem);

  // Monitor screen (glowing blue)
  const screenGeo = new THREE.BoxGeometry(0.8, 0.6, 0.04);
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    emissive: 0x0a2040,
    emissiveIntensity: 0.8,
    roughness: 0.1,
    metalness: 0.5
  });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(-4, 1.3, -1.1);
  scene.add(screen);
  state.monitorScreen = screen;

  // Screen glow
  const screenLight = new THREE.PointLight(0x3b82f6, 0.4, 2);
  screenLight.position.set(-4, 1.3, -0.8);
  scene.add(screenLight);

  // ── IV Stand (right of patient) ──
  const poleGeo = new THREE.CylinderGeometry(0.02, 0.02, 2.5, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.2 });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.set(1.4, 1.25, -0.5);
  pole.castShadow = true;
  scene.add(pole);

  // IV bag
  const ivBag = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.3, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xbfdbfe, transparent: true, opacity: 0.7 })
  );
  ivBag.position.set(1.4, 2.35, -0.5);
  scene.add(ivBag);

  // ── Medical Equipment Cabinet ──
  const cabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7, metalness: 0.05 });
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2, 0.5), cabMat);
  cabinet.position.set(5, 1, -4);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  scene.add(cabinet);

  // Cabinet handle
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 })
  );
  handle.rotation.z = Math.PI / 2;
  handle.position.set(4.42, 1, -3.75);
  scene.add(handle);

  // ── Ceiling LED Panels ──
  const ledPositions = [[-2, 0], [2, 0], [0, -2], [0, 2]];
  ledPositions.forEach(([x, z]) => {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.05, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.9 })
    );
    led.position.set(x, 7.97, z);
    scene.add(led);
  });

  // ── Wall Screen / Data Display ──
  const dataScreen = new THREE.Mesh(
    new THREE.BoxGeometry(3, 2, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0x0f1e3d,
      emissive: 0x071128,
      emissiveIntensity: 0.7
    })
  );
  dataScreen.position.set(0, 3.5, -6.95);
  scene.add(dataScreen);
  state.dataScreen = dataScreen;

  // Screen light
  const screenLight2 = new THREE.PointLight(0x3b82f6, 0.6, 5);
  screenLight2.position.set(0, 3.5, -5.5);
  scene.add(screenLight2);

  // ── Holographic Ring Around Patient ──
  const holoRingGeo = new THREE.TorusGeometry(0.9, 0.015, 16, 100);
  const holoMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.35 });
  const holoRing = new THREE.Mesh(holoRingGeo, holoMat);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.y = 2.8;
  scene.add(holoRing);
  state.holoRing = holoRing;

  const holoRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.01, 16, 100),
    new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.25 })
  );
  holoRing2.rotation.x = Math.PI / 2;
  holoRing2.position.y = 1.5;
  scene.add(holoRing2);
  state.holoRing2 = holoRing2;
}

// ─── Human Body Model ─────────────────────────────────────────────────────────
function buildHumanModel() {
  // Try to load GLTF/GLB if present, else build procedural model
  const loader = new GLTFLoader();
  const gltfPath = './man_base_mesh/scene.gltf';

  loader.load(
    gltfPath,
    (gltf) => {
      const model = gltf.scene;
      model.scale.set(1.2, 1.2, 1.2);
      model.position.set(0, 0.1, 0);
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          // Apply clinical blue-tinted material
          child.material = new THREE.MeshStandardMaterial({
            color: 0xc8d8f0,
            roughness: 0.4,
            metalness: 0.1,
            transparent: true,
            opacity: 0.85,
          });
        }
      });
      state.scene.add(model);
      state.humanMesh = model;
      state.humanBody = model; // Ensure humanBody is set for breathing animation
      console.log('[DigiTwin] GLTF model loaded');
    },
    undefined,
    () => {
      console.log('[DigiTwin] No GLTF found — building procedural human model');
      buildProceduralHuman();
    }
  );
}

function buildProceduralHuman() {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xc8d8f0,
    roughness: 0.3,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
    wireframe: false,
  });

  const createPart = (geo, x, y, z, rx = 0, ry = 0, rz = 0, name = '') => {
    const mesh = new THREE.Mesh(geo, bodyMat.clone());
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (name) { mesh.name = name; state.bodyParts[name] = mesh; }
    return mesh;
  };

  // Head
  const head = createPart(new THREE.SphereGeometry(0.18, 32, 32), 0, 1.85, 0, 0, 0, 0, 'head');
  group.add(head);

  // Neck
  group.add(createPart(new THREE.CylinderGeometry(0.07, 0.09, 0.15, 16), 0, 1.63, 0, 0, 0, 0, 'neck'));

  // Torso (upper)
  const torso = createPart(new THREE.CapsuleGeometry(0.22, 0.45, 8, 16), 0, 1.28, 0, 0, 0, 0, 'chest');
  group.add(torso);

  // Torso (lower / abdomen)
  const abdomen = createPart(new THREE.CapsuleGeometry(0.19, 0.35, 8, 16), 0, 0.75, 0, 0, 0, 0, 'abdomen');
  group.add(abdomen);

  // Pelvis
  group.add(createPart(new THREE.CapsuleGeometry(0.17, 0.15, 8, 16), 0, 0.45, 0, 0, 0, 0, 'pelvis'));

  // Left arm
  const lShoulder = createPart(new THREE.SphereGeometry(0.09, 16, 16), -0.35, 1.48, 0, 0, 0, 0, 'l_shoulder');
  group.add(lShoulder);
  const lUpperArm = createPart(new THREE.CapsuleGeometry(0.065, 0.28, 8, 16), -0.41, 1.22, 0, 0, 0, 0.3, 'l_upper_arm');
  group.add(lUpperArm);
  const lElbow = createPart(new THREE.SphereGeometry(0.065, 16, 16), -0.47, 0.96, 0);
  group.add(lElbow);
  const lForearm = createPart(new THREE.CapsuleGeometry(0.055, 0.26, 8, 16), -0.5, 0.72, 0, 0, 0, -0.1);
  group.add(lForearm);
  const lHand = createPart(new THREE.BoxGeometry(0.1, 0.12, 0.04), -0.5, 0.49, 0);
  group.add(lHand);

  // Right arm
  const rShoulder = createPart(new THREE.SphereGeometry(0.09, 16, 16), 0.35, 1.48, 0, 0, 0, 0, 'r_shoulder');
  group.add(rShoulder);
  const rUpperArm = createPart(new THREE.CapsuleGeometry(0.065, 0.28, 8, 16), 0.41, 1.22, 0, 0, 0, -0.3, 'r_upper_arm');
  group.add(rUpperArm);
  const rElbow = createPart(new THREE.SphereGeometry(0.065, 16, 16), 0.47, 0.96, 0);
  group.add(rElbow);
  const rForearm = createPart(new THREE.CapsuleGeometry(0.055, 0.26, 8, 16), 0.5, 0.72, 0, 0, 0, 0.1);
  group.add(rForearm);
  const rHand = createPart(new THREE.BoxGeometry(0.1, 0.12, 0.04), 0.5, 0.49, 0);
  group.add(rHand);

  // Left leg
  const lHip = createPart(new THREE.SphereGeometry(0.1, 16, 16), -0.18, 0.36, 0);
  group.add(lHip);
  const lThigh = createPart(new THREE.CapsuleGeometry(0.085, 0.38, 8, 16), -0.2, 0.08, 0, 0, 0, 0.05, 'l_thigh');
  group.add(lThigh);
  const lKnee = createPart(new THREE.SphereGeometry(0.09, 16, 16), -0.22, -0.23, 0);
  group.add(lKnee);
  const lShin = createPart(new THREE.CapsuleGeometry(0.07, 0.34, 8, 16), -0.22, -0.52, 0, 0, 0, 0, 'l_shin');
  group.add(lShin);
  const lFoot = createPart(new THREE.BoxGeometry(0.1, 0.07, 0.18), -0.22, -0.76, 0.04, 0, 0, 0, 'l_foot');
  group.add(lFoot);

  // Right leg
  const rHip = createPart(new THREE.SphereGeometry(0.1, 16, 16), 0.18, 0.36, 0);
  group.add(rHip);
  const rThigh = createPart(new THREE.CapsuleGeometry(0.085, 0.38, 8, 16), 0.2, 0.08, 0, 0, 0, -0.05, 'r_thigh');
  group.add(rThigh);
  const rKnee = createPart(new THREE.SphereGeometry(0.09, 16, 16), 0.22, -0.23, 0);
  group.add(rKnee);
  const rShin = createPart(new THREE.CapsuleGeometry(0.07, 0.34, 8, 16), 0.22, -0.52, 0, 0, 0, 0, 'r_shin');
  group.add(rShin);
  const rFoot = createPart(new THREE.BoxGeometry(0.1, 0.07, 0.18), 0.22, -0.76, 0.04, 0, 0, 0, 'r_foot');
  group.add(rFoot);

  // Heart glow sphere
  const heartGeo = new THREE.SphereGeometry(0.07, 16, 16);
  const heartMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.6,
    transparent: true,
    opacity: 0.8
  });
  const heartMesh = new THREE.Mesh(heartGeo, heartMat);
  heartMesh.position.set(-0.05, 1.31, 0.2);
  group.add(heartMesh);
  state.heartMesh = heartMesh;

  // Heart pulse light
  const heartLight = new THREE.PointLight(0xef4444, 0.3, 1.5);
  heartLight.position.set(-0.05, 1.31, 0.3);
  group.add(heartLight);
  state.heartLight = heartLight;

  // Position group
  group.position.set(0, 0.8, 0);
  state.scene.add(group);
  state.humanMesh = group;
  state.humanBody = group;

  // Store body material ref for wireframe toggle
  state.bodyMaterial = bodyMat;
}

// ─── Lighting ─────────────────────────────────────────────────────────────────
function buildLighting() {
  const scene = state.scene;

  // Ambient
  scene.add(new THREE.AmbientLight(0xf0f4f8, 0.7));

  // Main overhead directional (sunlight-like)
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
  dirLight.position.set(3, 8, 5);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 0.1;
  dirLight.shadow.camera.far = 30;
  dirLight.shadow.camera.left = -10;
  dirLight.shadow.camera.right = 10;
  dirLight.shadow.camera.top = 10;
  dirLight.shadow.camera.bottom = -10;
  dirLight.shadow.bias = -0.001;
  scene.add(dirLight);

  // LED Panel lights
  const led1 = new THREE.RectAreaLight(0xffffff, 3, 1.2, 0.6);
  led1.position.set(-2, 7.9, 0);
  led1.rotation.x = -Math.PI / 2;
  scene.add(led1);

  const led2 = new THREE.RectAreaLight(0xffffff, 3, 1.2, 0.6);
  led2.position.set(2, 7.9, 0);
  led2.rotation.x = -Math.PI / 2;
  scene.add(led2);

  // Patient fill light (blue clinical)
  const fillLight = new THREE.PointLight(0x3b82f6, 0.3, 6);
  fillLight.position.set(0, 3, 2);
  scene.add(fillLight);
  state.fillLight = fillLight;

  // Rim light (cyan from behind)
  const rimLight = new THREE.PointLight(0x06b6d4, 0.4, 8);
  rimLight.position.set(0, 2, -3);
  scene.add(rimLight);
}

// ─── Particles ────────────────────────────────────────────────────────────────
function buildParticles() {
  const count = 200;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 1] = Math.random() * 7;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    sizes[i] = Math.random() * 3 + 1;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.PointsMaterial({
    color: 0x3b82f6,
    size: 0.03,
    transparent: true,
    opacity: 0.3,
    sizeAttenuation: true,
  });

  const particles = new THREE.Points(geo, mat);
  state.scene.add(particles);
  state.particleSystem = particles;
}

// ─── Render Loop ──────────────────────────────────────────────────────────────
let clock = new THREE.Clock();
let heartbeatPhase = 0;

function startRenderLoop() {
  function animate() {
    state.animFrame = requestAnimationFrame(animate);
    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    state.controls.update();

    // Animate holo rings
    if (state.holoRing) {
      state.holoRing.rotation.z += delta * 0.5;
      state.holoRing.material.opacity = 0.25 + Math.sin(elapsed * 2) * 0.1;
    }
    if (state.holoRing2) {
      state.holoRing2.rotation.z -= delta * 0.8;
      state.holoRing2.material.opacity = 0.15 + Math.cos(elapsed * 2.5) * 0.08;
    }

    // Animate glow ring
    if (state.glowRing) {
      state.glowRing.material.opacity = 0.4 + Math.sin(elapsed * 3) * 0.15;
    }

    // Heartbeat animation
    if (state.heartMesh) {
      const bpm = state.twinData?.last_reading?.heart_rate || 72;
      const beatInterval = 60 / bpm;
      heartbeatPhase += delta;
      if (heartbeatPhase > beatInterval) heartbeatPhase = 0;
      const t = heartbeatPhase / beatInterval;
      const scale = t < 0.15
        ? 1 + Math.sin(t / 0.15 * Math.PI) * 0.35
        : 1;
      state.heartMesh.scale.setScalar(scale);
      if (state.heartLight) {
        state.heartLight.intensity = 0.2 + (scale - 1) * 1.5;
      }
    }

    // Animate particles
    if (state.particleSystem) {
      state.particleSystem.rotation.y += delta * 0.02;
    }

    // Monitor screen pulse
    if (state.monitorScreen) {
      state.monitorScreen.material.emissiveIntensity = 0.7 + Math.sin(elapsed * 2) * 0.15;
    }

    // Breathe animation on body
    if (state.humanBody) {
      const breathe = 1 + Math.sin(elapsed * 0.8) * 0.012;
      state.humanBody.scale.y = breathe;
    }

    state.renderer.render(state.scene, state.camera);
  }
  animate();
}

function onResize() {
  const wrapper = document.getElementById('viewportWrapper');
  const w = wrapper.clientWidth;
  const h = wrapper.clientHeight;
  state.camera.aspect = w / h;
  state.camera.updateProjectionMatrix();
  state.renderer.setSize(w, h);
}

// ─── Camera Controls ──────────────────────────────────────────────────────────
window.resetCamera = function () {
  state.camera.position.set(0, 1.6, 5.5);
  state.controls.target.set(0, 1.0, 0);
  state.controls.update();
};

window.toggleWireframe = function () {
  state.wireframe = !state.wireframe;
  if (state.humanMesh) {
    state.humanMesh.traverse((child) => {
      if (child.isMesh) child.material.wireframe = state.wireframe;
    });
  }
  document.getElementById('wireBtn').style.color = state.wireframe ? '#2563eb' : '';
};

window.toggleAnnotations = function () {
  state.annotationsVisible = !state.annotationsVisible;
  document.getElementById('annotationLayer').style.opacity = state.annotationsVisible ? '1' : '0';
};

window.toggleFullscreen = function () {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen();
  else document.exitFullscreen();
};

// ─────────────────────────────────────────────────────────────────────────────
// BACKEND DATA
// ─────────────────────────────────────────────────────────────────────────────
async function checkBackend() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/health`, { signal: AbortSignal.timeout(3000) });
    const online = res.ok;
    document.getElementById('backendDot').className = `nav-status-dot ${online ? 'online' : 'offline'}`;
    document.getElementById('backendStatus').textContent = online ? 'Backend Online' : 'Backend Offline';
    return online;
  } catch {
    document.getElementById('backendDot').className = 'nav-status-dot offline';
    document.getElementById('backendStatus').textContent = 'Backend Offline';
    return false;
  }
}

async function loadPatients() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/patients`);
    const data = await res.json();
    state.patients = data.patients || [];
  } catch {
    state.patients = [
      { patient_id: 'PT-001', name: 'Arjun Mehta', age: 52, gender: 'Male', existing_conditions: '["Type 2 Diabetes","Hypertension"]' },
      { patient_id: 'PT-002', name: 'Priya Sharma', age: 38, gender: 'Female', existing_conditions: '["Asthma","Iron Deficiency Anemia"]' },
      { patient_id: 'PT-003', name: 'Rajesh Kumar', age: 65, gender: 'Male', existing_conditions: '["Coronary Artery Disease","COPD"]' },
      { patient_id: 'PT-004', name: 'Meera Nair', age: 45, gender: 'Female', existing_conditions: '["Hypothyroidism","Osteoarthritis"]' },
      { patient_id: 'PT-005', name: 'Vikram Singh', age: 29, gender: 'Male', existing_conditions: '["Pulmonary Tuberculosis","Type 1 Diabetes"]' },
    ];
  }
  renderPatientList();
  document.getElementById('patientCount').textContent = state.patients.length;
}

function renderPatientList() {
  const listEl = document.getElementById('patientList');
  const dropdown = document.getElementById('patientDropdown');

  listEl.innerHTML = '';
  dropdown.innerHTML = '<option value="">— Select Patient —</option>';

  state.patients.forEach((p, i) => {
    const color = PATIENT_COLORS[i % PATIENT_COLORS.length];
    let conditions = [];
    try { conditions = JSON.parse(p.existing_conditions || '[]'); } catch {}

    // List card
    const card = document.createElement('div');
    card.className = 'patient-card';
    card.dataset.pid = p.patient_id;
    card.innerHTML = `
      <div class="pc-top">
        <div class="pc-avatar" style="background:${color}">${p.name[0]}</div>
        <div>
          <div class="pc-name">${p.name}</div>
          <div class="pc-id">${p.patient_id} · ${p.age}y ${p.gender}</div>
        </div>
      </div>
      <div class="pc-meta">
        ${conditions.slice(0,2).map(c => `<span class="pc-tag">${c}</span>`).join('')}
      </div>`;
    card.addEventListener('click', () => selectPatient(p.patient_id));
    listEl.appendChild(card);

    // Dropdown
    const opt = document.createElement('option');
    opt.value = p.patient_id;
    opt.textContent = `${p.patient_id} — ${p.name}`;
    dropdown.appendChild(opt);
  });

  dropdown.addEventListener('change', e => {
    if (e.target.value) selectPatient(e.target.value);
  });
}

async function selectPatient(pid) {
  state.selectedPatient = state.patients.find(p => p.patient_id === pid);
  if (!state.selectedPatient) return;

  // Highlight card
  document.querySelectorAll('.patient-card').forEach(c => {
    c.classList.toggle('active', c.dataset.pid === pid);
  });
  document.getElementById('patientDropdown').value = pid;

  // Update patient overlay
  const p = state.selectedPatient;
  const idx = state.patients.indexOf(p);
  const color = PATIENT_COLORS[idx % PATIENT_COLORS.length];

  document.getElementById('patientOverlay').style.display = 'flex';
  document.getElementById('poBadge').textContent = p.name[0];
  document.getElementById('poBadge').style.background = `linear-gradient(135deg, ${color}, #7c3aed)`;
  document.getElementById('poName').textContent = p.name;
  document.getElementById('poMeta').textContent = `${p.patient_id} · ${p.age}y · ${p.gender}`;

  // Update body material color
  updateBodyColor(color);

  // Load twin data
  await loadTwinData();
}

function updateBodyColor(hex) {
  const color = new THREE.Color(hex);
  color.lerp(new THREE.Color(0xffffff), 0.75); // lighten
  if (state.humanMesh) {
    state.humanMesh.traverse((child) => {
      if (child.isMesh && child.name !== 'heartMesh') {
        child.material.color = color;
      }
    });
  }
}

async function loadTwinData() {
  if (!state.selectedPatient) return;
  const pid = state.selectedPatient.patient_id;

  // Spinning refresh icon
  const icon = document.getElementById('refreshIcon');
  icon.classList.add('spinning');

  try {
    const res = await fetch(`${BACKEND_URL}/api/twin/${pid}`);
    if (!res.ok) throw new Error('API error');
    state.twinData = await res.json();
  } catch {
    // Generate synthetic twin data for demo
    state.twinData = generateDemoTwin(state.selectedPatient);
  }

  updateAllPanels();
  setTimeout(() => icon.classList.remove('spinning'), 600);
}

window.refreshTwinData = loadTwinData;

// ─── Demo Twin Generator ──────────────────────────────────────────────────────
function generateDemoTwin(patient) {
  let conditions = [];
  try { conditions = JSON.parse(patient.existing_conditions || '[]'); } catch {}
  const cstr = conditions.join(' ').toLowerCase();

  const baseline = {
    heart_rate: {
      mean: cstr.includes('hypothyroid') ? 58 : cstr.includes('copd') || cstr.includes('asthma') ? 95 : 78,
      std: 6, min: 62, max: 94, latest: 76, trend: 'stable'
    },
    blood_pressure_systolic: {
      mean: cstr.includes('hypertension') || cstr.includes('cad') ? 155 : 118,
      std: 9, min: 105, max: 175, latest: 152, trend: cstr.includes('hypertension') ? 'rising' : 'stable'
    },
    blood_pressure_diastolic: {
      mean: cstr.includes('hypertension') ? 96 : 78,
      std: 5, min: 70, max: 105, latest: 94, trend: 'stable'
    },
    spo2: {
      mean: cstr.includes('copd') ? 90 : cstr.includes('asthma') ? 93 : cstr.includes('tb') ? 92 : 98,
      std: 1.5, min: 87, max: 99, latest: 91, trend: cstr.includes('copd') ? 'falling' : 'stable'
    },
    blood_glucose: {
      mean: cstr.includes('diabetes') ? 168 : cstr.includes('t2dm') || cstr.includes('type 2') ? 155 : 88,
      std: 22, min: 82, max: 230, latest: 174, trend: cstr.includes('diabetes') ? 'rising' : 'stable'
    },
    body_temperature: {
      mean: cstr.includes('tb') ? 38.4 : cstr.includes('hypothyroid') ? 35.9 : 36.6,
      std: 0.2, min: 36.0, max: 37.9, latest: 38.5, trend: cstr.includes('tb') ? 'rising' : 'stable'
    },
    sleep_quality: { mean: 58, std: 10, min: 40, max: 80, latest: 55, trend: 'falling' },
    activity_level: { mean: 4200, std: 1200, min: 1800, max: 7500, latest: 3800, trend: 'stable' },
    stress_index: { mean: 62, std: 12, min: 38, max: 88, latest: 65, trend: 'rising' },
  };

  const diseaseScores = {};
  if (cstr.includes('type 2 diabetes') || cstr.includes('t2dm')) diseaseScores['T2DM'] = 0.88;
  if (cstr.includes('type 1 diabetes') || cstr.includes('t1dm')) diseaseScores['T1DM'] = 0.85;
  if (cstr.includes('hypertension')) diseaseScores['HYPERTENSION'] = 0.82;
  if (cstr.includes('asthma')) diseaseScores['ASTHMA'] = 0.79;
  if (cstr.includes('copd')) diseaseScores['COPD'] = 0.76;
  if (cstr.includes('coronary') || cstr.includes('cad')) diseaseScores['CAD'] = 0.74;
  if (cstr.includes('hypothyroid')) diseaseScores['HYPOTHYROIDISM'] = 0.80;
  if (cstr.includes('iron deficiency') || cstr.includes('anemia')) diseaseScores['IDA'] = 0.72;
  if (cstr.includes('tuberculosis') || cstr.includes('tb')) diseaseScores['TB'] = 0.83;
  if (cstr.includes('osteoarthritis') || cstr.includes('oa')) diseaseScores['OA'] = 0.68;
  if (Object.keys(diseaseScores).length === 0) diseaseScores['HYPERTENSION'] = 0.3;

  const healthScore = 55;

  return {
    patient_id: patient.patient_id,
    patient_name: patient.name,
    baseline,
    disease_scores: diseaseScores,
    health_score: healthScore,
    health_status: 'Moderate',
    reading_count: 48,
    last_reading: {
      heart_rate: baseline.heart_rate.latest,
      blood_pressure_systolic: baseline.blood_pressure_systolic.latest,
      blood_pressure_diastolic: baseline.blood_pressure_diastolic.latest,
      spo2: baseline.spo2.latest,
      blood_glucose: baseline.blood_glucose.latest,
      body_temperature: baseline.body_temperature.latest,
      sleep_quality: baseline.sleep_quality.latest,
      activity_level: baseline.activity_level.latest,
      stress_index: baseline.stress_index.latest,
    },
    recommendations: generateDemoRecs(diseaseScores),
    generated_at: new Date().toISOString()
  };
}

function generateDemoRecs(scores) {
  const DEMO_DRUGS = {
    T2DM: {
      disease_name: 'Type 2 Diabetes Mellitus',
      disease_icon: '🩸',
      disease_color: '#e67e22',
      drugs: [{ class: 'Biguanide', medications: ['Metformin'], dosage: '500 mg BD → 2000 mg/day', route: 'Oral', adverse_effects: ['GI distress', 'B12 deficiency'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'First-line agent. Check eGFR before starting.'
    },
    T1DM: {
      disease_name: 'Type 1 Diabetes Mellitus',
      disease_icon: '🩸',
      disease_color: '#e74c3c',
      drugs: [{ class: 'Long-Acting Insulin', medications: ['Glargine'], dosage: '0.2 units/kg/day', route: 'Subcutaneous', adverse_effects: ['Hypoglycemia', 'Weight gain'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'Lifelong insulin mandatory. Basal-bolus regimen standard.'
    },
    HYPERTENSION: {
      disease_name: 'Essential Hypertension',
      disease_icon: '💔',
      disease_color: '#c0392b',
      drugs: [{ class: 'ACE Inhibitor', medications: ['Lisinopril'], dosage: '5–40 mg/day', route: 'Oral', adverse_effects: ['Dry cough', 'Hyperkalemia'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'Target BP <130/80 mmHg. Combination often required.'
    },
    ASTHMA: {
      disease_name: 'Bronchial Asthma',
      disease_icon: '🫁',
      disease_color: '#3498db',
      drugs: [{ class: 'Inhaled Corticosteroid', medications: ['Budesonide'], dosage: '200–800 mcg/day inhaled', route: 'Inhaled', adverse_effects: ['Oral candidiasis', 'Dysphonia'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'ICS is cornerstone. SABA for rescue. LABA only with ICS.'
    },
    COPD: {
      disease_name: 'COPD',
      disease_icon: '💨',
      disease_color: '#2980b9',
      drugs: [{ class: 'LAMA', medications: ['Tiotropium'], dosage: '18 mcg/day DPI', route: 'Inhaled', adverse_effects: ['Dry mouth', 'Urinary retention'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'LAMA first-line. Add LABA if needed. ICS for exacerbation risk.'
    },
    CAD: {
      disease_name: 'Coronary Artery Disease',
      disease_icon: '❤️',
      disease_color: '#e74c3c',
      drugs: [{ class: 'Antiplatelet', medications: ['Aspirin 75mg'], dosage: '75–100 mg/day', route: 'Oral', adverse_effects: ['GI bleeding', 'Dyspepsia'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'All CAD: antiplatelet + statin + beta-blocker.'
    },
    HYPOTHYROIDISM: {
      disease_name: 'Hypothyroidism',
      disease_icon: '🦋',
      disease_color: '#1abc9c',
      drugs: [{ class: 'Synthetic T4', medications: ['Levothyroxine'], dosage: '1.6 mcg/kg/day', route: 'Oral', adverse_effects: ['If over-replaced: palpitations, AF'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'Monitor TSH 6–8 weeks after initiation/dose change.'
    },
    IDA: {
      disease_name: 'Iron Deficiency Anemia',
      disease_icon: '🔴',
      disease_color: '#8e44ad',
      drugs: [{ class: 'Oral Iron', medications: ['Ferrous Sulfate'], dosage: '325 mg BID–TID', route: 'Oral', adverse_effects: ['Constipation', 'Black stools', 'Nausea'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'Find and treat underlying blood loss source.'
    },
    TB: {
      disease_name: 'Pulmonary Tuberculosis',
      disease_icon: '🦠',
      disease_color: '#27ae60',
      drugs: [{ class: '2HRZE Regimen', medications: ['Isoniazid', 'Rifampicin', 'Pyrazinamide', 'Ethambutol'], dosage: 'Weight-based dosing × 2 months', route: 'Oral', adverse_effects: ['Hepatotoxicity', 'Peripheral neuropathy', 'Optic neuritis'], contraindication_flags: [], risk_level: 'MEDIUM' }],
      harrison_note: 'DOT recommended. Baseline LFTs essential. 6-month total.'
    },
    OA: {
      disease_name: 'Osteoarthritis',
      disease_icon: '🦴',
      disease_color: '#f39c12',
      drugs: [{ class: 'Topical NSAID', medications: ['Diclofenac Gel'], dosage: '2–4g 3–4x/day topically', route: 'Topical', adverse_effects: ['Local skin irritation'], contraindication_flags: [], risk_level: 'LOW' }],
      harrison_note: 'Exercise and weight loss essential alongside pharmacotherapy.'
    }
  };

  return Object.entries(scores)
    .sort((a,b) => b[1]-a[1])
    .slice(0, 4)
    .map(([code, score]) => ({
      disease_code: code,
      ...(DEMO_DRUGS[code] || { disease_name: code, disease_icon: '💊', disease_color: '#64748b', drugs: [], harrison_note: '' }),
      confidence_score: score,
      confidence_pct: Math.round(score * 100),
      biomarker_alerts: []
    }));
}

// ─────────────────────────────────────────────────────────────────────────────
// UI RENDERING
// ─────────────────────────────────────────────────────────────────────────────
function updateAllPanels() {
  if (!state.twinData) return;
  const d = state.twinData;

  updateHealthScore(d.health_score, d.health_status);
  updateAnnotations(d.last_reading, d.baseline);
  updateDiseaseScores(d.disease_scores);
  updateRecommendations(d.recommendations || []);
  updateBiomarkerCards(d.last_reading, d.baseline);
  updateTrendSummary(d.baseline);
  updateDrugReference(d.recommendations || []);
  checkAlerts(d);
}

function getBioStatus(value, key) {
  const r = NORMAL_RANGES[key];
  if (!r) return { label: 'N/A', cls: 'normal', color: '#10b981' };

  const isLowBad = ['spo2', 'sleep_quality', 'activity_level'].includes(key);
  const isLowGood = ['stress_index'].includes(key);

  if (isLowBad) {
    if (value >= r.min) return { label: 'Normal', cls: 'normal', color: '#10b981' };
    if (value >= r.min * 0.93) return { label: 'Low', cls: 'warn', color: '#d97706' };
    return { label: 'Critical', cls: 'critical', color: '#e11d48' };
  }
  if (isLowGood) {
    if (value <= r.max) return { label: 'Normal', cls: 'normal', color: '#10b981' };
    if (value <= r.max * 1.5) return { label: 'High', cls: 'warn', color: '#d97706' };
    return { label: 'Critical', cls: 'critical', color: '#e11d48' };
  }
  if (value >= r.min && value <= r.max) return { label: 'Normal', cls: 'normal', color: '#10b981' };
  const low = value < r.min;
  const dev = low ? (r.min - value) / r.min : (value - r.max) / r.max;
  if (dev > 0.25) return { label: low ? 'Critical Low' : 'Critical', cls: 'critical', color: '#e11d48' };
  return { label: low ? 'Low' : 'High', cls: 'warn', color: '#d97706' };
}

function updateHealthScore(score, status) {
  document.getElementById('healthScoreCard').style.display = 'block';
  document.getElementById('healthScore').textContent = Math.round(score);
  document.getElementById('healthStatus').textContent = status;

  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (score / 100) * circumference;
  document.getElementById('healthRingPath').style.strokeDashoffset = offset;

  const badgeEl = document.getElementById('hsBadges');
  const d = state.twinData;
  const alerts = [];
  if (d.last_reading) {
    const r = d.last_reading;
    if (r.blood_pressure_systolic > 140) alerts.push({ text: 'BP High', cls: 'warn' });
    if (r.spo2 < 95) alerts.push({ text: 'SpO₂ Low', cls: 'critical' });
    if (r.blood_glucose > 126) alerts.push({ text: 'Hyperglycemia', cls: 'warn' });
    if (r.heart_rate < 55) alerts.push({ text: 'Bradycardia', cls: 'warn' });
    if (r.body_temperature > 38) alerts.push({ text: 'Fever', cls: 'critical' });
  }
  badgeEl.innerHTML = alerts.length
    ? alerts.map(a => `<span class="hs-badge ${a.cls}">${a.text}</span>`).join('')
    : '<span class="hs-badge">All Stable</span>';
}

function updateAnnotations(reading, baseline) {
  if (!reading && !baseline) return;
  const r = reading || {};
  const b = baseline || {};

  const val = (key) => r[key] ?? b[key]?.latest ?? '--';

  // SpO2
  const spo2 = val('spo2');
  const spo2Status = getBioStatus(spo2, 'spo2');
  document.getElementById('annSpo2').textContent = `${spo2}%`;
  document.getElementById('annSpo2').className = `ann-val ${spo2Status.cls === 'critical' ? 'critical' : spo2Status.cls === 'warn' ? 'warn' : 'good'}`;

  // HR
  const hr = val('heart_rate');
  const hrStatus = getBioStatus(hr, 'heart_rate');
  document.getElementById('annHR').textContent = `${hr} BPM`;
  document.getElementById('annHR').className = `ann-val ${hrStatus.cls === 'critical' ? 'critical' : hrStatus.cls === 'warn' ? 'warn' : 'good'}`;

  // BP
  const bpS = val('blood_pressure_systolic');
  const bpD = val('blood_pressure_diastolic');
  document.getElementById('annBP').textContent = `${bpS}/${bpD} mmHg`;
  const bpStatus = getBioStatus(bpS, 'blood_pressure_systolic');
  document.getElementById('annBP').className = `ann-val ${bpStatus.cls}`;

  // Glucose
  const gluc = val('blood_glucose');
  const glucStatus = getBioStatus(gluc, 'blood_glucose');
  document.getElementById('annGlucose').textContent = `${gluc} mg/dL`;
  document.getElementById('annGlucose').className = `ann-val ${glucStatus.cls}`;

  // Temp
  const temp = val('body_temperature');
  const tempStatus = getBioStatus(temp, 'body_temperature');
  document.getElementById('annTemp').textContent = `${temp} °C`;
  document.getElementById('annTemp').className = `ann-val ${tempStatus.cls}`;

  // Stress & Sleep
  document.getElementById('annStress').textContent = val('stress_index');
  document.getElementById('annSleep').textContent = `${val('sleep_quality')}/100`;

  // Activity
  const act = val('activity_level');
  document.getElementById('annActivity').textContent = act >= 1000 ? `${(act/1000).toFixed(1)}k` : act;
}

function updateDiseaseScores(scores) {
  const el = document.getElementById('diseaseScores');
  if (!scores || Object.keys(scores).length === 0) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">🔬</div><p>No disease risk data available</p></div>`;
    return;
  }

  const sorted = Object.entries(scores).filter(([,s]) => s > 0.05).sort((a,b) => b[1]-a[1]);

  const ICONS = { T1DM:'🩸',T2DM:'🩸',HYPERTENSION:'💔',IDA:'🔴',CAD:'❤️',HYPOTHYROIDISM:'🦋',ASTHMA:'🫁',OA:'🦴',COPD:'💨',TB:'🦠' };
  const NAMES = { T1DM:'T1 Diabetes',T2DM:'T2 Diabetes',HYPERTENSION:'Hypertension',IDA:'Iron Def. Anemia',CAD:'Coronary Artery Disease',HYPOTHYROIDISM:'Hypothyroidism',ASTHMA:'Bronchial Asthma',OA:'Osteoarthritis',COPD:'COPD',TB:'Pulm. Tuberculosis' };

  el.innerHTML = sorted.map(([code, score]) => {
    const pct = Math.round(score * 100);
    const color = DISEASE_COLORS[code] || '#64748b';
    const riskCls = pct >= 70 ? 'critical' : pct >= 40 ? 'warn' : 'normal';
    const riskColors = { critical: '#e11d48', warn: '#d97706', normal: '#059669' };
    const bgColors = { critical: '#fff1f2', warn: '#fffbeb', normal: '#f0fdf4' };

    return `<div class="disease-score-item" style="border-left-color:${color}; --item-color:${color}">
      <div style="position:absolute;left:0;top:0;bottom:0;width:4px;background:${color};border-radius:4px 0 0 4px;"></div>
      <div class="ds-top">
        <span class="ds-icon">${ICONS[code]||'💊'}</span>
        <span class="ds-name">${NAMES[code]||code}</span>
        <span class="ds-pct" style="background:${bgColors[riskCls]};color:${riskColors[riskCls]}">${pct}%</span>
      </div>
      <div class="ds-bar-track">
        <div class="ds-bar-fill" style="width:${pct}%;background:${color}"></div>
      </div>
    </div>`;
  }).join('');
}

function updateRecommendations(recs) {
  const el = document.getElementById('recommendationsList');
  if (!recs || recs.length === 0) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">💊</div><p>No recommendations available</p></div>`;
    return;
  }

  el.innerHTML = recs.map((rec, i) => {
    const color = rec.disease_color || '#64748b';
    const riskCls = rec.confidence_pct >= 70 ? 'critical' : rec.confidence_pct >= 40 ? 'warn' : 'normal';
    const riskBg = { critical:'#fff1f2', warn:'#fffbeb', normal:'#f0fdf4' };
    const riskColor = { critical:'#e11d48', warn:'#d97706', normal:'#059669' };

    const drugsHtml = (rec.drugs || []).slice(0,3).map(drug => `
      <div class="drug-item">
        <div class="drug-class">${drug.class}</div>
        <div class="drug-meds">${(drug.medications||[]).join(', ')}</div>
        <div class="drug-dose">💊 ${drug.dosage} · ${drug.route}</div>
        ${(drug.contraindication_flags||[]).map(f=>`<div class="contraindication-flag">${f}</div>`).join('')}
        <div class="drug-adr"><strong>ADR:</strong> ${(drug.adverse_effects||[]).slice(0,3).join(', ')}</div>
      </div>`).join('');

    const alertsHtml = (rec.biomarker_alerts||[]).map(a=>
      `<div class="contraindication-flag" style="background:${a.color}15;border-color:${a.color}40;color:${a.color}">
        ${a.severity}: ${a.biomarker} ${a.value} — ${a.message}
      </div>`).join('');

    return `<div class="rec-card" id="recCard${i}">
      <div class="rec-header" onclick="toggleRec(${i})" style="background:linear-gradient(135deg,${color}15,transparent)">
        <span class="rec-icon">${rec.disease_icon||'💊'}</span>
        <div style="flex:1">
          <div class="rec-title" style="color:${color}">${rec.disease_name}</div>
          <div style="font-size:10px;color:#64748b;margin-top:2px">${rec.disease_category||''} · ${(rec.drugs||[]).length} drugs</div>
        </div>
        <span class="rec-badge" style="background:${riskBg[riskCls]};color:${riskColor[riskCls]}">${rec.confidence_pct}%</span>
        <span class="rec-chevron">▼</span>
      </div>
      <div class="rec-body">
        ${alertsHtml}
        ${drugsHtml}
        ${rec.harrison_note ? `<div class="harrison-note">${rec.harrison_note}</div>` : ''}
      </div>
    </div>`;
  }).join('');
}

window.toggleRec = function(i) {
  const card = document.getElementById(`recCard${i}`);
  if (card) card.classList.toggle('expanded');
};

function updateBiomarkerCards(reading, baseline) {
  const el = document.getElementById('biomarkerCards');
  if (!reading && !baseline) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">📡</div><p>No biomarker data</p></div>`;
    return;
  }

  const metrics = [
    'heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic',
    'spo2', 'blood_glucose', 'body_temperature', 'sleep_quality',
    'activity_level', 'stress_index'
  ];

  el.innerHTML = metrics.map(key => {
    const r = NORMAL_RANGES[key];
    const val = reading?.[key] ?? baseline?.[key]?.mean ?? '--';
    const numVal = parseFloat(val);
    const status = isNaN(numVal) ? { label: 'N/A', cls: 'normal', color: '#10b981' } : getBioStatus(numVal, key);
    const pct = isNaN(numVal) ? 50 : Math.min(100, Math.max(5, ((numVal - r.min * 0.7) / (r.max * 1.3 - r.min * 0.7)) * 100));

    return `<div class="bio-card">
      <div class="bio-top">
        <div class="bio-label">${r.icon} ${r.label}</div>
        <div class="bio-status ${status.cls}">${status.label}</div>
      </div>
      <div class="bio-bottom">
        <span class="bio-value" style="color:${status.color}">${isNaN(numVal) ? '--' : numVal}</span>
        <span class="bio-unit">${r.unit}</span>
      </div>
      <div class="bio-bar-track">
        <div class="bio-bar-fill" style="width:${pct}%;background:${status.color}"></div>
      </div>
    </div>`;
  }).join('');
}

function updateTrendSummary(baseline) {
  const el = document.getElementById('trendSummary');
  if (!baseline) { el.innerHTML = ''; return; }

  const metrics = ['heart_rate','blood_pressure_systolic','spo2','blood_glucose','body_temperature'];
  const ICONS2 = { heart_rate:'❤️', blood_pressure_systolic:'🩸', spo2:'💨', blood_glucose:'🍬', body_temperature:'🌡️' };
  const DIR = { rising: '↑', falling: '↓', stable: '→' };

  el.innerHTML = metrics.map(key => {
    const b = baseline[key];
    if (!b) return '';
    const r = NORMAL_RANGES[key];
    const trend = b.trend || 'stable';
    const status = getBioStatus(b.mean, key);
    return `<div class="trend-item">
      <span class="trend-icon">${ICONS2[key]||'📊'}</span>
      <span class="trend-label">${r.label}</span>
      <span class="trend-val" style="color:${status.color}">${b.mean} ${r.unit}</span>
      <span class="trend-dir ${trend}">${DIR[trend]||'→'}</span>
    </div>`;
  }).join('');
}

function updateDrugReference(recs) {
  const el = document.getElementById('drugReference');
  if (!recs || recs.length === 0) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">📚</div><p>Select a patient to view drug reference</p></div>`;
    return;
  }

  el.innerHTML = recs.map((rec, i) => {
    const color = rec.disease_color || '#64748b';
    const drugsHtml = (rec.drugs || []).map(drug => `
      <div style="margin-top:8px;padding:8px;background:#f8fafc;border-radius:6px;border:1px solid #e2e8f0">
        <div style="font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:0.5px">${drug.class}</div>
        <div style="font-size:12px;font-weight:600;color:#0f172a;margin:2px 0">${(drug.medications||[]).join(' / ')}</div>
        <div style="font-size:11px;color:#475569">Route: ${drug.route} · ${drug.frequency||''}</div>
        <div style="font-size:11px;color:#475569;margin-top:3px"><strong>Dose:</strong> ${drug.dosage}</div>
        <div style="font-size:11px;color:#94a3b8;margin-top:3px"><strong>Monitor:</strong> ${(drug.monitoring||[]).join(', ')}</div>
      </div>`).join('');

    return `<div class="disease-drug-section" id="dds${i}">
      <div class="dds-header" onclick="toggleDDS(${i})" style="background:${color}12">
        <span style="font-size:16px">${rec.disease_icon||'💊'}</span>
        <span style="flex:1;color:${color}">${rec.disease_name}</span>
        <span style="font-size:11px;color:#64748b">▼</span>
      </div>
      <div class="dds-body">
        ${rec.harrison_note ? `<div style="font-size:11px;color:#475569;margin-bottom:8px;padding:6px;background:#eff6ff;border-radius:6px;font-style:italic">📖 ${rec.harrison_note}</div>` : ''}
        ${drugsHtml}
      </div>
    </div>`;
  }).join('');
}

window.toggleDDS = function(i) {
  const el = document.getElementById(`dds${i}`);
  if (el) el.classList.toggle('expanded');
};

function checkAlerts(twinData) {
  const r = twinData?.last_reading;
  if (!r) return;
  const alerts = [];
  if (r.blood_pressure_systolic >= 180) alerts.push({ title: '⚠️ Hypertensive Crisis', msg: `BP ${r.blood_pressure_systolic}/${r.blood_pressure_diastolic} mmHg — Immediate medical attention required`, icon: '🚨' });
  if (r.spo2 <= 90) alerts.push({ title: '⚠️ Critical SpO₂', msg: `SpO₂ ${r.spo2}% — Oxygen therapy may be required`, icon: '💨' });
  if (r.blood_glucose <= 55) alerts.push({ title: '⚠️ Severe Hypoglycemia', msg: `Glucose ${r.blood_glucose} mg/dL — Give fast-acting carbohydrates immediately`, icon: '🍬' });
  if (r.blood_glucose >= 400) alerts.push({ title: '⚠️ Severe Hyperglycemia', msg: `Glucose ${r.blood_glucose} mg/dL — DKA/HHS risk`, icon: '🩸' });
  if (r.body_temperature >= 39.5) alerts.push({ title: '⚠️ High Fever', msg: `Temperature ${r.body_temperature}°C — Evaluate for sepsis`, icon: '🌡️' });

  if (alerts.length > 0) {
    const a = alerts[0];
    document.getElementById('abTitle').textContent = a.title;
    document.getElementById('abMsg').textContent = a.msg;
    document.getElementById('abIcon').textContent = a.icon;
    document.getElementById('alertBanner').style.display = 'flex';
  }
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
window.switchTab = function(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  document.getElementById(`tab${tab.charAt(0).toUpperCase()+tab.slice(1).toUpperCase()}` +
    (tab === 'cdss' ? '' : tab === 'bio' ? '' : '')).classList.add('active');
  document.getElementById(`content${tab.charAt(0).toUpperCase()+tab.slice(1)}`).classList.add('active');
};

// fix tab switching
window.switchTab = function(tab) {
  const map = { cdss: 'tabCDSS', bio: 'tabBio', drugs: 'tabDrugs' };
  const contentMap = { cdss: 'contentCDSS', bio: 'contentBio', drugs: 'contentDrugs' };
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  document.getElementById(map[tab]).classList.add('active');
  document.getElementById(contentMap[tab]).classList.add('active');
};

// ─── Auto Refresh ─────────────────────────────────────────────────────────────
let autoRefreshOn = true;

window.toggleAutoRefresh = function() {
  autoRefreshOn = !autoRefreshOn;
  const toggle = document.getElementById('autoRefreshToggle');
  toggle.classList.toggle('off', !autoRefreshOn);
  document.getElementById('refreshLabel').textContent = autoRefreshOn ? 'Every 10s' : 'Paused';
};

// ─── Add Patient ──────────────────────────────────────────────────────────────
window.submitNewPatient = async function() {
  const name = document.getElementById('newPatName').value.trim();
  const age = parseInt(document.getElementById('newPatAge').value);
  const gender = document.getElementById('newPatGender').value;
  const conditions = document.getElementById('newPatConditions').value.split(',').map(s=>s.trim()).filter(s=>s);
  
  if (!name || isNaN(age)) {
    alert("Name and age are required.");
    return;
  }
  
  const patient_id = `PT-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
  
  try {
    const res = await fetch(`${BACKEND_URL}/api/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patient_id, name, age, gender, existing_conditions: conditions })
    });
    
    if (res.ok) {
      document.getElementById('patientModal').style.display = 'none';
      await loadPatients();
      
      // Select the newly added patient (it should be the last one in the list)
      if (state.patients.length > 0) {
        await selectPatient(state.patients[state.patients.length - 1].patient_id);
      }
      
      // Clear form
      document.getElementById('newPatName').value = '';
      document.getElementById('newPatAge').value = '';
      document.getElementById('newPatConditions').value = '';
    } else {
      const err = await res.json();
      alert("Error adding patient: " + (err.error || "Unknown error"));
    }
  } catch (e) {
    alert("Backend error: " + e.message);
  }
};

// ─── Clock ────────────────────────────────────────────────────────────────────
function updateNavClock() {
  const now = new Date();
  document.getElementById('navTime').textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
async function init() {
  // Clock
  updateNavClock();
  setInterval(updateNavClock, 1000);

  // Backend check
  await checkBackend();
  setInterval(checkBackend, 15000);

  // Three.js scene
  initThreeScene();

  // Load patients
  await loadPatients();

  // Auto-select first patient
  if (state.patients.length > 0) {
    await selectPatient(state.patients[0].patient_id);
  }

  // Auto refresh
  setInterval(() => {
    if (autoRefreshOn && state.selectedPatient) loadTwinData();
  }, 10000);
}

init();
