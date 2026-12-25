import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CAMPUS_LOCATIONS,
  CATEGORY_META,
  HSU_CENTER,
  OFFICIAL_MAP_IMAGE,
  ROUTE_EDGES,
  ROUTE_NODES,
} from '../data/campusLocations';
import { buildCampusBuilding, type AnimatedParts } from '../scene/buildCampusModels';
import { createCampusTextures } from '../scene/campusTextures';
import {
  computeSolarPosition,
  describeWeatherCode,
  getTehranHourFloat,
} from '../services/weatherService';
import type {
  CampusCategory,
  CampusLocation,
  CampusWeatherBundle,
  ComputedRoute,
  WeatherOverride,
} from '../types/campus';
import {
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudRain,
  Compass,
  Eye,
  EyeOff,
  RotateCcw,
  Sun,
  Wind,
} from 'lucide-react';

interface Campus3DViewProps {
  selectedId: string | null;
  onSelectLocation: (loc: CampusLocation | null) => void;
  activeRoute: ComputedRoute | null;
  weather: CampusWeatherBundle | null;
  activeCategory: CampusCategory | 'all';
  darkMode: boolean;
}

const _tmpVec = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Campus3DView({
  selectedId,
  onSelectLocation,
  activeRoute,
  weather,
  activeCategory,
  darkMode,
}: Campus3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const [hoveredInfo, setHoveredInfo] = useState<{
    loc: CampusLocation;
    x: number;
    y: number;
  } | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showBlueprint, setShowBlueprint] = useState(true);
  const [timeHour, setTimeHour] = useState<number>(() => Math.round(getTehranHourFloat() * 2) / 2);
  const [syncLiveTime, setSyncLiveTime] = useState(false);
  const [weatherMode, setWeatherMode] = useState<WeatherOverride>('live');
  const [webglError, setWebglError] = useState(false);
  const [activePreset, setActivePreset] = useState('overview');

  // Dynamic refs consumed by Three.js lifecycle without tearing down the WebGL context
  const stateRef = useRef({
    timeHour,
    weatherMode,
    showLabels,
    activeCategory,
    selectedId,
    activeRoute,
    darkMode,
    weatherCode: weather?.current.weatherCode ?? 0,
  });
  stateRef.current = {
    timeHour,
    weatherMode,
    showLabels,
    activeCategory,
    selectedId,
    activeRoute,
    darkMode,
    weatherCode: weather?.current.weatherCode ?? 0,
  };

  const sceneApiRef = useRef<{
    flyTo: (pos: [number, number, number], target: [number, number, number]) => void;
    updateAtmosphere: () => void;
    updateSelectionHighlight: () => void;
    updateRouteRibbon: () => void;
    updateCategoryVisibility: () => void;
    setBlueprintVisible: (visible: boolean) => void;
    requestRender: () => void;
  } | null>(null);

  const effectiveVisual = useMemo(() => {
    if (weatherMode !== 'live') return weatherMode;
    return describeWeatherCode(weather?.current.weatherCode ?? 0).visual;
  }, [weatherMode, weather?.current.weatherCode]);

  useEffect(() => {
    if (!syncLiveTime) return;
    setTimeHour(Math.round(getTehranHourFloat() * 4) / 4);
    const id = window.setInterval(() => {
      setTimeHour(Math.round(getTehranHourFloat() * 4) / 4);
    }, 60000);
    return () => window.clearInterval(id);
  }, [syncLiveTime]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dce9f5');
    scene.fog = new THREE.FogExp2('#dce9f5', 0.0028);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / (container.clientHeight || 600),
      0.8,
      900
    );
    camera.position.set(110, 76, 118);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 16;
    controls.maxDistance = 280;
    controls.target.set(0, 2, 0);
    controls.update();

    // Studio environment map for crisp glass & metal reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Lighting rig (warm sun key + cool sky/ground hemisphere + subtle rim)
    const hemiLight = new THREE.HemisphereLight('#c8e1f5', '#c8b698', 0.78);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff2dc', 2.2);
    sunLight.position.set(80, 110, 90);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 360;
    sunLight.shadow.camera.left = -125;
    sunLight.shadow.camera.right = 125;
    sunLight.shadow.camera.top = 125;
    sunLight.shadow.camera.bottom = -125;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#a9d1ee', 0.45);
    rimLight.position.set(-90, 45, -100);
    scene.add(rimLight);

    // Procedural PBR textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const tex = createCampusTextures(maxAniso);

    // Shared materials
    const shared = {
      plinthMat: new THREE.MeshStandardMaterial({ color: '#d7d1c6', roughness: 0.9, metalness: 0.02 }),
      trimMat: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.52, metalness: 0.12 }),
      darkMetalMat: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.75 }),
      goldMat: new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.22, metalness: 0.92 }),
      waterMat: new THREE.MeshPhysicalMaterial({
        color: '#0e8a93',
        roughness: 0.1,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.85,
      }),
      glassMat: new THREE.MeshPhysicalMaterial({
        color: '#3a6e8c',
        roughness: 0.08,
        metalness: 0.25,
        clearcoat: 0.9,
        transparent: true,
        opacity: isSoftwareGl ? 0.55 : 0.72,
      }),
      turfMat: new THREE.MeshStandardMaterial({ map: tex.turf, roughness: 0.92, metalness: 0.0 }),
      asphaltMat: new THREE.MeshStandardMaterial({ map: tex.asphalt, roughness: 0.88, metalness: 0.02 }),
      trackMat: new THREE.MeshStandardMaterial({ color: '#a84a3b', roughness: 0.86, metalness: 0.0 }),
    };

    // Extended Sabzevar foothill terrain (never floating in a void!)
    const terrainGeo = new THREE.PlaneGeometry(760, 760, 72, 72);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      // Keep main campus flat inside ~110m radius, gently rise toward northern foothills (vz < -92)
      const dist = Math.hypot(vx * 0.85, vz);
      let vy = -0.15;
      if (vz < -88) {
        const northT = Math.min(1, (-vz - 88) / 210);
        const ridge =
          Math.sin(vx * 0.022) * 14 +
          Math.cos(vx * 0.048 + vz * 0.02) * 8 +
          Math.sin(vx * 0.011 - 0.8) * 18;
        vy = northT * northT * 74 + Math.max(0, ridge) * northT;
      } else if (dist > 145) {
        const edge = Math.min(1, (dist - 145) / 200);
        vy = edge * 10 + Math.sin(vx * 0.04) * Math.cos(vz * 0.04) * 3 * edge;
      }
      posAttr.setY(i, vy);
    }
    terrainGeo.computeVertexNormals();
    const terrainMesh = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({
        map: tex.desertGround,
        roughness: 0.96,
        metalness: 0.0,
      })
    );
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // Campus base pad aligned to official HSU map (X: -58..60, Z: -96..88)
    const campusPad = new THREE.Mesh(
      new THREE.BoxGeometry(124, 0.2, 188),
      new THREE.MeshStandardMaterial({ color: '#c8ccb8', roughness: 0.95 })
    );
    campusPad.position.set(1, -0.02, -4);
    campusPad.receiveShadow = true;
    scene.add(campusPad);

    // Toggleable official HSU map ground blueprint overlay aligned directly under 3D buildings!
    const blueprintLoader = new THREE.TextureLoader();
    const blueprintMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const blueprintMesh = new THREE.Mesh(new THREE.PlaneGeometry(144, 210), blueprintMat);
    blueprintMesh.rotation.x = -Math.PI / 2;
    blueprintMesh.position.set(4, 0.08, -2);
    blueprintLoader.load(OFFICIAL_MAP_IMAGE, (bTex) => {
      bTex.colorSpace = THREE.SRGBColorSpace;
      bTex.anisotropy = Math.min(8, maxAniso);
      blueprintMat.map = bTex;
      blueprintMat.needsUpdate = true;
      requestRender();
    });
    scene.add(blueprintMesh);

    // Soft landscaped campus lawn zones matching official map green parks
    const lawnZones: [number, number, number, number][] = [
      [-40, -56, 22, 24],
      [-32, -26, 16, 12],
      [42, 40, 28, 30],
      [42, 72, 28, 22],
      [40, 2, 22, 18],
      [0, -10, 14, 16],
      [-28, 48, 16, 14],
    ];
    for (const [lx, lz, lw, ld] of lawnZones) {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.12, ld), shared.turfMat);
      lawn.position.set(lx, 0.06, lz);
      lawn.receiveShadow = true;
      scene.add(lawn);
    }

    // Perimeter low architectural fence wall matching official HSU boundaries
    const wallMat = new THREE.MeshStandardMaterial({ color: '#cbc3b4', roughness: 0.9 });
    const wallSegs: [number, number, number, number][] = [
      [1, -96, 118, 1.4],
      [1, 86, 118, 1.4],
      [-58, -5, 1.4, 182],
      [60, -55, 1.4, 82],
      [60, 42, 1.4, 88],
    ];
    for (const [wx, wz, ww, wd] of wallSegs) {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.3, wd), wallMat);
      wMesh.position.set(wx, 0.65, wz);
      wMesh.castShadow = true;
      wMesh.receiveShadow = true;
      scene.add(wMesh);
    }

    // Build road & pedestrian boulevard network from ROUTE_EDGES
    const nodeMap = new Map(ROUTE_NODES.map((n) => [n.id, n]));
    const roadGroup = new THREE.Group();
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: '#ded8cc',
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    for (const edge of ROUTE_EDGES) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const isMainAxis =
        (Math.abs(a.x) < 2 && Math.abs(b.x) < 2) ||
        edge.from === 'n_mid_junc' ||
        edge.to === 'n_mid_junc';
      const roadW = isMainAxis ? 5.6 : 3.4;

      const walk = new THREE.Mesh(
        new THREE.BoxGeometry(roadW + 1.5, 0.08, len + 2.2),
        sidewalkMat
      );
      walk.position.set((a.x + b.x) / 2, 0.14, (a.z + b.z) / 2);
      walk.rotation.y = angle;
      walk.receiveShadow = true;
      roadGroup.add(walk);

      const road = new THREE.Mesh(
        new THREE.BoxGeometry(roadW, 0.12, len + 1.6),
        shared.asphaltMat
      );
      road.position.set((a.x + b.x) / 2, 0.15, (a.z + b.z) / 2);
      road.rotation.y = angle;
      road.receiveShadow = true;
      roadGroup.add(road);
    }
    // External Sabzevar–Tabas Highway (جاده سبزوار - طبس) running North-South on the east edge!
    const outerBlvd = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.14, 340),
      shared.asphaltMat
    );
    outerBlvd.position.set(70, 0.07, -4);
    outerBlvd.receiveShadow = true;
    roadGroup.add(outerBlvd);
    scene.add(roadGroup);

    // Instanced Campus Trees (Cypress & Plane trees)
    const treePositions: Array<{ x: number; z: number; scale: number; cypress: boolean }> = [];
    // Avenue of cypress trees flanking main ceremonial boulevard
    for (let z = 60; z >= -48; z -= 9.5) {
      if (Math.abs(z - 24) < 12) continue;
      treePositions.push({ x: -6.2, z, scale: 0.92 + ((Math.abs(z) % 5) * 0.05), cypress: true });
      treePositions.push({ x: 6.2, z, scale: 0.92 + ((Math.abs(z + 2) % 5) * 0.05), cypress: true });
    }
    // Perimeter & park groves avoiding building footprints
    for (let i = 0; i < 165; i++) {
      const rx = ((i * 53) % 184) - 92;
      const rz = ((i * 89) % 136) - 68;
      const blocked = CAMPUS_LOCATIONS.some(
        (l) =>
          Math.abs(rx - l.pos3d.x) < l.footprint.w * 0.65 + 4.5 &&
          Math.abs(rz - l.pos3d.z) < l.footprint.d * 0.65 + 4.5
      );
      if (blocked || Math.abs(rx) < 8) continue;
      treePositions.push({
        x: rx,
        z: rz,
        scale: 0.78 + (i % 5) * 0.12,
        cypress: i % 3 === 0,
      });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.0, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4f3a', roughness: 0.95 });
    const cypressGeo = new THREE.ConeGeometry(1.15, 5.2, 8);
    const canopyGeo = new THREE.DodecahedronGeometry(1.85, 0);
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });

    const trunksMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const cypressCount = treePositions.filter((t) => t.cypress).length;
    const planeCount = treePositions.length - cypressCount;
    const cypressMesh = new THREE.InstancedMesh(cypressGeo, foliageMat, cypressCount);
    const planeMesh = new THREE.InstancedMesh(canopyGeo, foliageMat, planeCount);
    trunksMesh.castShadow = !isSoftwareGl;
    cypressMesh.castShadow = !isSoftwareGl;
    planeMesh.castShadow = !isSoftwareGl;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let ci = 0;
    let pi = 0;
    treePositions.forEach((t, idx) => {
      dummy.position.set(t.x, 1.0 * t.scale, t.z);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.updateMatrix();
      trunksMesh.setMatrixAt(idx, dummy.matrix);

      if (t.cypress) {
        dummy.position.set(t.x, 3.6 * t.scale, t.z);
        dummy.scale.set(t.scale, t.scale * 1.1, t.scale);
        dummy.updateMatrix();
        cypressMesh.setMatrixAt(ci, dummy.matrix);
        color.setHSL(0.32 + (idx % 4) * 0.01, 0.36, 0.25 + (idx % 3) * 0.03);
        cypressMesh.setColorAt(ci, color);
        ci++;
      } else {
        dummy.position.set(t.x, 3.1 * t.scale, t.z);
        dummy.scale.set(t.scale * 1.05, t.scale * 0.82, t.scale * 1.05);
        dummy.updateMatrix();
        planeMesh.setMatrixAt(pi, dummy.matrix);
        color.setHSL(0.27 + (idx % 5) * 0.015, 0.38, 0.34 + (idx % 4) * 0.03);
        planeMesh.setColorAt(pi, color);
        pi++;
      }
    });
    trunksMesh.computeBoundingSphere();
    cypressMesh.computeBoundingSphere();
    planeMesh.computeBoundingSphere();
    scene.add(trunksMesh, cypressMesh, planeMesh);

    // Streetlight poles + glowing night bulbs
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fbbf24',
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const lampCoords: [number, number][] = [];
    for (let z = 56; z >= -46; z -= 18) {
      lampCoords.push([-4.2, z], [4.2, z]);
    }
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 5.2, 6);
    const bulbGeo = new THREE.SphereGeometry(0.34, 8, 8);
    const polesInst = new THREE.InstancedMesh(poleGeo, shared.darkMetalMat, lampCoords.length);
    const bulbsInst = new THREE.InstancedMesh(bulbGeo, lampBulbMat, lampCoords.length);
    lampCoords.forEach(([x, z], i) => {
      dummy.position.set(x, 2.6, z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      polesInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 5.3, z);
      dummy.updateMatrix();
      bulbsInst.setMatrixAt(i, dummy.matrix);
    });
    polesInst.computeBoundingSphere();
    bulbsInst.computeBoundingSphere();
    scene.add(polesInst, bulbsInst);

    // Build all 28 detailed composite campus buildings
    const animParts: AnimatedParts = { fountainRings: [], windowMaterials: [] };
    const buildingGroups = new Map<string, THREE.Group>();
    const clickableMeshes: THREE.Object3D[] = [];

    for (const loc of CAMPUS_LOCATIONS) {
      const grp = buildCampusBuilding(loc, tex, shared, animParts);
      scene.add(grp);
      buildingGroups.set(loc.id, grp);
      grp.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.locationId = loc.id;
          clickableMeshes.push(child);
        }
      });
    }

    // Selection highlight ring beneath active building
    const selectRingMat = new THREE.MeshBasicMaterial({
      color: '#0d9488',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const selectRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.15, 36), selectRingMat);
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.28;
    selectRing.visible = false;
    scene.add(selectRing);

    // Route ribbon group
    const routeGroup = new THREE.Group();
    scene.add(routeGroup);

    // Weather Particle System (rain / snow / dust)
    const particleCount = 900;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 220;
      pPositions[i * 3 + 1] = Math.random() * 80;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 190;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#e0f2fe',
      size: 0.85,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const weatherPoints = new THREE.Points(pGeo, pMat);
    weatherPoints.visible = false;
    scene.add(weatherPoints);

    // HTML Projected Labels (semantic DOM overlay, zero canvas text clutter)
    const labelEls = new Map<string, HTMLButtonElement>();
    const labelLayer = labelLayerRef.current;
    if (labelLayer) {
      labelLayer.innerHTML = '';
      for (const loc of CAMPUS_LOCATIONS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = loc.shortLabel;
        btn.className =
          'absolute -translate-x-1/2 -translate-y-full pointer-events-auto px-2 py-0.5 text-[11px] font-medium rounded whitespace-nowrap shadow-sm transition-opacity border cursor-pointer';
        btn.style.backgroundColor = 'rgba(255,255,255,0.92)';
        btn.style.color = '#0f172a';
        btn.style.borderColor = 'rgba(15,23,42,0.12)';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectRef.current(loc);
        });
        labelLayer.appendChild(btn);
        labelEls.set(loc.id, btn);
      }
    }

    function updateLabels() {
      if (!labelLayer) return;
      const show = stateRef.current.showLabels;
      const cat = stateRef.current.activeCategory;
      const sel = stateRef.current.selectedId;
      const w = container!.clientWidth || 800;
      const h = container!.clientHeight || 600;
      const camDist = camera.position.length();

      for (const loc of CAMPUS_LOCATIONS) {
        const el = labelEls.get(loc.id);
        if (!el) continue;
        const catOk = cat === 'all' || loc.category === cat || loc.id === sel;
        const detailOk = loc.featured || loc.id === sel || camDist < 155;
        if (!show || !catOk || !detailOk) {
          el.style.display = 'none';
          continue;
        }
        _tmpVec.set(loc.pos3d.x, loc.footprint.h + 4.5, loc.pos3d.z);
        _tmpVec.project(camera);
        if (_tmpVec.z > 1 || _tmpVec.x < -1.05 || _tmpVec.x > 1.05 || _tmpVec.y < -1.05 || _tmpVec.y > 1.05) {
          el.style.display = 'none';
          continue;
        }
        const sx = (_tmpVec.x * 0.5 + 0.5) * w;
        const sy = (-_tmpVec.y * 0.5 + 0.5) * h;
        el.style.display = 'block';
        el.style.left = `${sx}px`;
        el.style.top = `${sy}px`;
        el.style.borderRadius = '2px';
        el.style.letterSpacing = '-0.01em';
        if (loc.id === sel) {
          el.style.backgroundColor = '#0B6E6E';
          el.style.color = '#ffffff';
          el.style.borderColor = '#2DD4BF';
          el.style.zIndex = '20';
        } else if (stateRef.current.darkMode) {
          el.style.backgroundColor = 'rgba(9,12,16,0.9)';
          el.style.color = '#ECEEF2';
          el.style.borderColor = 'rgba(255,255,255,0.16)';
          el.style.zIndex = '5';
        } else {
          el.style.backgroundColor = 'rgba(255,255,255,0.93)';
          el.style.color = '#14181F';
          el.style.borderColor = 'rgba(20,24,31,0.16)';
          el.style.zIndex = '5';
        }
      }
    }

    function getVisualWeather() {
      const mode = stateRef.current.weatherMode;
      if (mode !== 'live') return mode;
      return describeWeatherCode(stateRef.current.weatherCode).visual;
    }

    function updateAtmosphere() {
      const solar = computeSolarPosition(stateRef.current.timeHour);
      const vis = getVisualWeather();
      sunLight.position.set(solar.sunX, solar.sunY, solar.sunZ);

      let skyHex = '#d5e6f4';
      let sunColor = '#fff3dc';
      let sunInt = 2.25;
      let hemiSky = '#c5e0f5';
      let hemiGnd = '#c7b59a';
      let hemiInt = 0.78;
      let fogDensity = 0.0024;
      let nightGlow = 0;

      if (solar.altitudeDeg < -4) {
        skyHex = '#101828';
        sunColor = '#93c5fd';
        sunInt = 0.45;
        hemiSky = '#24344d';
        hemiGnd = '#18181b';
        hemiInt = 0.55;
        fogDensity = 0.0032;
        nightGlow = 1.25;
      } else if (solar.altitudeDeg < 14) {
        skyHex = '#e6c8a8';
        sunColor = '#ffb470';
        sunInt = 1.65;
        hemiSky = '#d4b4a8';
        hemiGnd = '#7a6552';
        hemiInt = 0.65;
        fogDensity = 0.0034;
        nightGlow = 0.55;
      }

      if (vis === 'cloudy') {
        skyHex = solar.altitudeDeg < -4 ? '#151c26' : '#c6cfd8';
        sunInt *= 0.48;
        fogDensity = 0.0036;
      } else if (vis === 'rain') {
        skyHex = solar.altitudeDeg < -4 ? '#111827' : '#9aa9b8';
        sunInt *= 0.35;
        fogDensity = 0.0044;
        pMat.color.set('#cbd5e1');
        pMat.size = 0.65;
        pMat.opacity = 0.62;
        weatherPoints.visible = true;
      } else if (vis === 'snow') {
        skyHex = solar.altitudeDeg < -4 ? '#1e293b' : '#d5dee8';
        sunInt *= 0.55;
        fogDensity = 0.0042;
        pMat.color.set('#ffffff');
        pMat.size = 1.1;
        pMat.opacity = 0.85;
        weatherPoints.visible = true;
      } else if (vis === 'dust') {
        skyHex = solar.altitudeDeg < -4 ? '#2c251d' : '#d8c4a6';
        sunInt *= 0.62;
        fogDensity = 0.0068;
        pMat.color.set('#d6b88e');
        pMat.size = 1.2;
        pMat.opacity = 0.42;
        weatherPoints.visible = true;
      } else {
        weatherPoints.visible = false;
      }

      scene.background = new THREE.Color(skyHex);
      (scene.fog as THREE.FogExp2).color.set(skyHex);
      (scene.fog as THREE.FogExp2).density = fogDensity;
      sunLight.color.set(sunColor);
      sunLight.intensity = sunInt;
      hemiLight.color.set(hemiSky);
      hemiLight.groundColor.set(hemiGnd);
      hemiLight.intensity = hemiInt;
      lampBulbMat.emissiveIntensity = nightGlow * 2.2;
      for (const wm of animParts.windowMaterials) {
        wm.emissiveIntensity = nightGlow * 0.45;
      }
      updateLabels();
      requestRender();
    }

    function updateSelectionHighlight() {
      const sel = stateRef.current.selectedId;
      const loc = CAMPUS_LOCATIONS.find((l) => l.id === sel);
      if (!loc) {
        selectRing.visible = false;
      } else {
        const radius = Math.max(loc.footprint.w, loc.footprint.d) * 0.72 + 2.2;
        selectRing.position.set(loc.pos3d.x, 0.34, loc.pos3d.z);
        selectRing.scale.set(radius, radius, 1);
        selectRing.visible = true;
      }
      updateLabels();
      requestRender();
    }

    function updateCategoryVisibility() {
      const cat = stateRef.current.activeCategory;
      const sel = stateRef.current.selectedId;
      for (const loc of CAMPUS_LOCATIONS) {
        const grp = buildingGroups.get(loc.id);
        if (!grp) continue;
        const dim = cat !== 'all' && loc.category !== cat && loc.id !== sel;
        grp.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (m && 'opacity' in m && m !== shared.glassMat && m !== shared.waterMat) {
              m.transparent = dim;
              m.opacity = dim ? 0.28 : 1;
            }
          }
        });
      }
      updateLabels();
      requestRender();
    }

    function updateRouteRibbon() {
      while (routeGroup.children.length > 0) {
        const child = routeGroup.children[0] as THREE.Mesh;
        child.geometry?.dispose();
        routeGroup.remove(child);
      }
      const route = stateRef.current.activeRoute;
      if (!route || route.nodes.length < 2) {
        requestRender();
        return;
      }
      const pts = route.nodes.map((n) => new THREE.Vector3(n.x, 1.15, n.z));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12);
      const tubeGeo = new THREE.TubeGeometry(curve, Math.max(32, pts.length * 10), 0.78, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: '#0d9488',
        emissive: '#14b8a6',
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      routeGroup.add(tube);

      const startLoc = route.nodes[0];
      const endLoc = route.nodes[route.nodes.length - 1];
      const pinGeo = new THREE.SphereGeometry(1.75, 16, 16);
      const startPin = new THREE.Mesh(
        pinGeo,
        new THREE.MeshStandardMaterial({ color: '#15803d', emissive: '#22c55e', emissiveIntensity: 0.5 })
      );
      startPin.position.set(startLoc.x, 2.2, startLoc.z);
      const endPin = new THREE.Mesh(
        pinGeo,
        new THREE.MeshStandardMaterial({ color: '#b45309', emissive: '#f59e0b', emissiveIntensity: 0.5 })
      );
      endPin.position.set(endLoc.x, 2.2, endLoc.z);
      routeGroup.add(startPin, endPin);
      requestRender();
    }

    // Smooth damped camera fly-to
    let flying = false;
    const flyPos = new THREE.Vector3();
    const flyTarget = new THREE.Vector3();
    function flyTo(pos: [number, number, number], target: [number, number, number]) {
      flyPos.set(pos[0], pos[1], pos[2]);
      flyTarget.set(target[0], target[1], target[2]);
      flying = true;
      requestRender();
    }
    controls.addEventListener('start', () => {
      flying = false;
    });

    // Software WebGL safe pacing + on-demand rendering
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function stepScene(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let needsMore = false;
      if (flying) {
        const damp = isSoftwareGl ? 0.35 : 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(flyPos, damp);
        controls.target.lerp(flyTarget, damp);
        if (camera.position.distanceTo(flyPos) < 0.35 && controls.target.distanceTo(flyTarget) < 0.25) {
          flying = false;
        } else {
          needsMore = true;
        }
      }

      if (animParts.anemometer) {
        animParts.anemometer.rotation.y += dt * 2.4;
      }

      if (weatherPoints.visible) {
        const vis = getVisualWeather();
        const arr = (pGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
        const fallSpeed = vis === 'rain' ? 58 : vis === 'snow' ? 9 : 4;
        const driftX = vis === 'dust' ? 14 : vis === 'rain' ? 5 : 2;
        for (let i = 0; i < particleCount; i++) {
          arr[i * 3] += driftX * dt;
          arr[i * 3 + 1] -= fallSpeed * dt;
          if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 75;
          if (arr[i * 3] > 110) arr[i * 3] = -110;
        }
        pGeo.attributes.position.needsUpdate = true;
        needsMore = true;
      }

      controls.update();
      renderer.render(scene, camera);
      updateLabels();
      return needsMore;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const more = stepScene(now);
        const done = () => {
          renderBusy = false;
          if (renderDirty || more) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);

    // Raycasting for click & hover inspection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHover = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.locationId as string;
        const loc = CAMPUS_LOCATIONS.find((l) => l.id === id);
        if (loc) {
          onSelectRef.current(loc);
          return;
        }
      }
    };
    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHover < 65) return;
      lastHover = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.locationId as string;
        const loc = CAMPUS_LOCATIONS.find((l) => l.id === id);
        if (loc) {
          renderer.domElement.style.cursor = 'pointer';
          setHoveredInfo({ loc, x: e.clientX - rect.left, y: e.clientY - rect.top });
          return;
        }
      }
      renderer.domElement.style.cursor = 'grab';
      setHoveredInfo(null);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    const handleResize = () => {
      if (!container || disposed) return;
      const cw = container.clientWidth || 800;
      const ch = container.clientHeight || 600;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    sceneApiRef.current = {
      flyTo,
      updateAtmosphere,
      updateSelectionHighlight,
      updateRouteRibbon,
      updateCategoryVisibility,
      setBlueprintVisible: (visible: boolean) => {
        blueprintMesh.visible = visible;
        requestRender();
      },
      requestRender,
    };

    updateAtmosphere();
    updateSelectionHighlight();
    updateRouteRibbon();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      controls.dispose();
      tex.dispose();
      envTex.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, []);

  // React to state updates without recreating WebGL context
  useEffect(() => {
    sceneApiRef.current?.updateAtmosphere();
  }, [timeHour, weatherMode, weather?.current.weatherCode, darkMode, showLabels]);

  useEffect(() => {
    sceneApiRef.current?.setBlueprintVisible(showBlueprint);
  }, [showBlueprint]);

  useEffect(() => {
    sceneApiRef.current?.updateSelectionHighlight();
    if (selectedId) {
      const loc = CAMPUS_LOCATIONS.find((l) => l.id === selectedId);
      if (loc) {
        const dist = Math.max(loc.footprint.w, loc.footprint.d) * 1.9 + 18;
        sceneApiRef.current?.flyTo(
          [loc.pos3d.x + dist * 0.72, loc.footprint.h + dist * 0.56, loc.pos3d.z + dist * 0.78],
          [loc.pos3d.x, Math.max(2, loc.footprint.h * 0.35), loc.pos3d.z]
        );
      }
    }
  }, [selectedId]);

  useEffect(() => {
    sceneApiRef.current?.updateCategoryVisibility();
  }, [activeCategory, selectedId]);

  useEffect(() => {
    sceneApiRef.current?.updateRouteRibbon();
    if (activeRoute && activeRoute.nodes.length >= 2) {
      const mid = activeRoute.nodes[Math.floor(activeRoute.nodes.length / 2)];
      _tmpTarget.set(mid.x, 3, mid.z);
      sceneApiRef.current?.flyTo([mid.x + 48, 52, mid.z + 62], [mid.x, 2, mid.z]);
    }
  }, [activeRoute]);

  const handlePreset = (presetId: string) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePreset(presetId);
    sceneApiRef.current?.flyTo(preset.position, preset.target);
  };

  const formatHour = (val: number) => {
    const hh = Math.floor(val);
    const mm = Math.round((val - hh) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  };

  if (webglError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-100 dark:bg-slate-900">
        <h3 className="text-lg font-semibold mb-2">نمایشگر سه‌بعدی در این مرورگر فعال نشد</h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
          شتاب‌دهنده گرافیکی WebGL در دسترس نیست. لطفاً از تب «نقشه جغرافیایی» برای بررسی کامل
          موقعیت ماهواره‌ای و مکان‌های دانشگاه استفاده کنید.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* Dedicated WebGL container (never overlaid with CSS backdrop-filter) */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Projected semantic building name labels */}
      <div
        ref={labelLayerRef}
        className="absolute inset-0 pointer-events-none overflow-hidden z-10"
      />

      {/* Precision top-right cartographic coordinate bar */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-1.5 pointer-events-none">
        <div
          className="corner-ticks px-4 py-2 rounded-[3px] border border-[#14181F]/12 dark:border-white/15 shadow-lg text-xs flex items-center gap-3 pointer-events-auto"
          style={{
            backgroundColor: darkMode ? 'rgba(9, 12, 16, 0.9)' : 'rgba(255, 255, 255, 0.94)',
          }}
        >
          <span className="font-bold text-[#14181F] dark:text-[#ECEEF2] whitespace-nowrap">
            پردیس اصلی توحیدشهر
          </span>
          <span className="w-px h-3.5 bg-[#14181F]/15 dark:bg-white/15 shrink-0" aria-hidden="true" />
          <span className="font-mono-num text-[11px] text-[#5A6270] dark:text-[#9CA3AF] whitespace-nowrap">
            {HSU_CENTER.lat.toFixed(4)}°N, {HSU_CENTER.lng.toFixed(4)}°E
          </span>
          {weather && (
            <>
              <span className="hidden sm:block w-px h-3.5 bg-[#14181F]/15 dark:bg-white/15 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline font-mono-num text-[11px] font-semibold text-[#0B6E6E] dark:text-[#2DD4BF] whitespace-nowrap">
                {weather.current.temperature}°C
              </span>
            </>
          )}
        </div>
      </div>

      {/* Hover Tooltip */}
      {hoveredInfo && (
        <div
          className="corner-ticks absolute z-30 pointer-events-none px-3.5 py-2.5 rounded-[3px] shadow-xl border border-[#14181F]/15 dark:border-white/15 text-xs max-w-[250px]"
          style={{
            left: Math.min(hoveredInfo.x + 16, (mountRef.current?.clientWidth ?? 800) - 265),
            top: Math.max(12, hoveredInfo.y - 72),
            backgroundColor: darkMode ? 'rgba(9,12,16,0.95)' : 'rgba(255,255,255,0.97)',
          }}
        >
          <div className="font-bold text-[#14181F] dark:text-white leading-snug">
            {hoveredInfo.loc.name}
          </div>
          <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] mt-1 flex items-center gap-1.5">
            <span className="font-semibold text-[#0B6E6E] dark:text-[#2DD4BF]">
              {CATEGORY_META[hoveredInfo.loc.category].short}
            </span>
            <span aria-hidden="true">·</span>
            <span>{hoveredInfo.loc.zone}</span>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Architectural Console */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(980px,95vw)] pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-[3px] text-[11px] font-semibold border border-b-0 border-[#14181F]/12 dark:border-white/15 shadow-sm cursor-pointer transition-colors"
          style={{
            backgroundColor: darkMode ? 'rgba(9, 12, 16, 0.94)' : 'rgba(255, 255, 255, 0.96)',
            color: darkMode ? '#ECEEF2' : '#14181F',
          }}
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'جمع کردن پنل کنترل' : 'کنترل‌های نمای سه‌بعدی'}</span>
        </button>

        {dockOpen && (
          <div
            className="corner-ticks pointer-events-auto w-full rounded-[4px] border border-[#14181F]/12 dark:border-white/15 shadow-2xl px-4 py-3 flex flex-col gap-2.5"
            style={{
              backgroundColor: darkMode ? 'rgba(9, 12, 16, 0.94)' : 'rgba(255, 255, 255, 0.96)',
            }}
          >
            {/* Row 1: Camera Presets + Ground Map + Labels + Reset */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1 overflow-x-auto custom-scroll pb-0.5">
                {CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePreset(p.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-[3px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      activePreset === p.id
                        ? 'bg-[#0B6E6E] text-white dark:bg-[#2DD4BF] dark:text-[#090C10] font-semibold'
                        : 'text-[#5A6270] dark:text-[#9CA3AF] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowBlueprint((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    showBlueprint
                      ? 'bg-[#0B6E6E]/10 border-[#0B6E6E]/50 text-[#0B6E6E] dark:bg-[#2DD4BF]/12 dark:border-[#2DD4BF]/40 dark:text-[#2DD4BF]'
                      : 'border-[#D8D5CB] dark:border-white/12 text-[#5A6270] dark:text-[#9CA3AF] hover:text-[#14181F] dark:hover:text-white'
                  }`}
                >
                  <span>نقشه کف</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLabels((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    showLabels
                      ? 'border-[#14181F]/20 dark:border-white/20 text-[#14181F] dark:text-[#ECEEF2]'
                      : 'border-[#D8D5CB] dark:border-white/12 text-[#5A6270] dark:text-[#8C95A3]'
                  }`}
                >
                  {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>برچسب‌ها</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectLocation(null);
                    handlePreset('overview');
                  }}
                  title="بازنشانی دوربین"
                  className="inline-flex items-center justify-center p-1.5 rounded-[3px] border border-[#D8D5CB] dark:border-white/12 text-[#5A6270] dark:text-[#9CA3AF] hover:text-[#14181F] dark:hover:text-white cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Row 2: Solar Time Slider + Atmospheric Mode */}
            <div className="pt-2.5 border-t border-[#E2E0D8] dark:border-white/10 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3 flex-1 min-w-[230px]">
                <button
                  type="button"
                  onClick={() => setSyncLiveTime((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    syncLiveTime
                      ? 'bg-[#0B6E6E]/12 text-[#0B6E6E] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]'
                      : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{syncLiveTime ? 'ساعت زنده' : 'نور خورشید'}</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={23.75}
                  step={0.25}
                  value={timeHour}
                  onChange={(e) => {
                    setSyncLiveTime(false);
                    setTimeHour(Number(e.target.value));
                  }}
                  className="atlas-slider flex-1"
                  aria-label="ساعت روز برای نور خورشید"
                />
                <span className="font-mono-num text-xs font-semibold text-[#14181F] dark:text-[#ECEEF2] w-12 text-center shrink-0">
                  {formatHour(timeHour)}
                </span>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto custom-scroll">
                {(
                  [
                    { id: 'live', label: `زنده (${effectiveVisual === 'clear' ? 'صاف' : effectiveVisual === 'rain' ? 'باران' : effectiveVisual === 'snow' ? 'برف' : effectiveVisual === 'dust' ? 'غبار' : 'ابری'})`, icon: null },
                    { id: 'clear', label: 'آفتابی', icon: Sun },
                    { id: 'cloudy', label: 'ابری', icon: Cloud },
                    { id: 'rain', label: 'بارانی', icon: CloudRain },
                    { id: 'dust', label: 'غبار', icon: Wind },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setWeatherMode(item.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-[3px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        weatherMode === item.id
                          ? 'bg-[#14181F] text-white dark:bg-[#ECEEF2] dark:text-[#090C10] font-semibold'
                          : 'text-[#5A6270] dark:text-[#9CA3AF] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      {Icon && <Icon className="w-3 h-3" />}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
