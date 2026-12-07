import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Eye, EyeOff, RotateCw, Layers } from 'lucide-react';
import { ThreeDModelType } from '../types/marketplace';

interface ThreeProductStudioProps {
  activeModel: ThreeDModelType;
  onSelectModel?: (model: ThreeDModelType) => void;
  activeColorHex?: string;
  onSelectColorHex?: (hex: string) => void;
  heightClass?: string;
  compactMode?: boolean;
}

const STUDIO_MODELS: Array<{ id: ThreeDModelType; label: string; subtitle: string }> = [
  { id: 'headphones', label: 'Titan ANC', subtitle: 'Titanium Reference Audio' },
  { id: 'sneaker', label: 'Kinetic Arc', subtitle: 'Engineered Knit Runner' },
  { id: 'serum', label: 'Botanical Set', subtitle: 'Amber Glass & Ceramic' },
  { id: 'lamp', label: 'Solstice Lamp', subtitle: 'Alabaster & Spun Brass' },
  { id: 'tote', label: 'Atelier Tote', subtitle: 'Full-Grain Calfskin' },
  { id: 'laptop', label: 'AeroBook 14', subtitle: 'Anodized Workstation' },
  { id: 'watch', label: 'Meridian 40', subtitle: 'Automatic Chronograph' },
  { id: 'camera', label: 'Kyoto M-7', subtitle: 'Mirrorless Full-Frame' },
];

const FINISH_SWATCHES = [
  { name: 'Obsidian', hex: '#1E1E20' },
  { name: 'Titanium', hex: '#737880' },
  { name: 'Camel Gold', hex: '#B58952' },
  { name: 'Sandstone', hex: '#CFC6B8' },
  { name: 'Terracotta', hex: '#9A4426' },
];

type CameraPreset = 'hero' | 'front' | 'side' | 'top';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; label: string }> = {
  hero: { pos: [3.4, 2.2, 3.8], label: '3/4 Hero' },
  front: { pos: [0, 1.35, 4.4], label: 'Front' },
  side: { pos: [4.4, 1.35, 0], label: 'Side' },
  top: { pos: [0.01, 4.6, 1.2], label: 'Overhead' },
};

// Module-level reusable math helpers (zero GC in loop)
const _targetCamPos = new THREE.Vector3();

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.18)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWatchDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#18181B';
  ctx.fillRect(0, 0, 512, 512);
  ctx.translate(256, 256);
  for (let i = 0; i < 60; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 30);
    ctx.beginPath();
    ctx.strokeStyle = i % 5 === 0 ? '#E4E4E7' : '#71717A';
    ctx.lineWidth = i % 5 === 0 ? 5 : 2;
    ctx.moveTo(0, -218);
    ctx.lineTo(0, i % 5 === 0 ? -188 : -204);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KORA', 0, -90);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCompositeProduct(
  modelType: ThreeDModelType,
  primaryHex: string,
  isSoftwareGl: boolean
): { group: THREE.Group; explodeParts: Array<{ mesh: THREE.Object3D; basePos: THREE.Vector3; offset: THREE.Vector3 }> } {
  const group = new THREE.Group();
  const explodeParts: Array<{ mesh: THREE.Object3D; basePos: THREE.Vector3; offset: THREE.Vector3 }> = [];

  const registerPart = (obj: THREE.Object3D, offsetX: number, offsetY: number, offsetZ: number) => {
    explodeParts.push({
      mesh: obj,
      basePos: obj.position.clone(),
      offset: new THREE.Vector3(offsetX, offsetY, offsetZ),
    });
    group.add(obj);
  };

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(primaryHex),
    roughness: 0.32,
    metalness: 0.45,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });

  const brushedMetalMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2c5cc,
    roughness: 0.22,
    metalness: 0.92,
    anisotropy: 0.8,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8a25a,
    roughness: 0.2,
    metalness: 0.94,
    anisotropy: 0.75,
  });

  const matteDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1c1c1e,
    roughness: 0.78,
    metalness: 0.08,
  });

  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(primaryHex),
    roughness: 0.62,
    metalness: 0.05,
    sheen: 0.4,
    sheenRoughness: 0.7,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    roughness: 0.08,
    metalness: 0.02,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 1,
    ior: 1.52,
    thickness: 0.8,
    clearcoat: 1.0,
  });

  if (modelType === 'headphones') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.095, 20, 48, Math.PI * 1.08), leatherMat);
    band.position.set(0, 1.38, 0);
    band.rotation.z = -Math.PI * 0.04;
    registerPart(band, 0, 0.55, 0);

    const yokeL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.58, 16), brushedMetalMat);
    yokeL.position.set(-0.92, 1.08, 0);
    yokeL.rotation.z = 0.14;
    registerPart(yokeL, -0.35, 0.2, 0);

    const yokeR = yokeL.clone();
    yokeR.position.set(0.92, 1.08, 0);
    yokeR.rotation.z = -0.14;
    registerPart(yokeR, 0.35, 0.2, 0);

    const cupGeo = new THREE.CylinderGeometry(0.46, 0.42, 0.26, 32);
    const cupL = new THREE.Mesh(cupGeo, primaryMat);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.82, 0.66, 0);
    registerPart(cupL, -0.6, 0, 0);

    const cupR = cupL.clone();
    cupR.position.set(0.82, 0.66, 0);
    cupR.rotation.z = -Math.PI / 2;
    registerPart(cupR, 0.6, 0, 0);

    const padGeo = new THREE.TorusGeometry(0.36, 0.11, 18, 36);
    const padL = new THREE.Mesh(padGeo, matteDarkMat);
    padL.rotation.y = Math.PI / 2;
    padL.position.set(-0.62, 0.66, 0);
    registerPart(padL, -0.25, 0, 0);

    const padR = padL.clone();
    padR.position.set(0.62, 0.66, 0);
    registerPart(padR, 0.25, 0, 0);

    const ringGeo = new THREE.TorusGeometry(0.34, 0.02, 12, 32);
    const ringL = new THREE.Mesh(ringGeo, brassMat);
    ringL.rotation.y = Math.PI / 2;
    ringL.position.set(-0.95, 0.66, 0);
    registerPart(ringL, -0.82, 0, 0);

    const ringR = ringL.clone();
    ringR.position.set(0.95, 0.66, 0);
    registerPart(ringR, 0.82, 0, 0);
  } else if (modelType === 'sneaker') {
    const sole = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.26, 0.86), new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.72 }));
    sole.position.set(0, 0.16, 0);
    registerPart(sole, 0, -0.25, 0);

    const tread = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.08, 0.88), matteDarkMat);
    tread.position.set(0, 0.04, 0);
    registerPart(tread, 0, -0.45, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.15, 12, 24), leatherMat);
    upper.rotation.z = Math.PI / 2;
    upper.scale.set(0.95, 1.0, 1.08);
    upper.position.set(-0.08, 0.48, 0);
    registerPart(upper, 0, 0.2, 0);

    const heelCup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.56, 24, 1, false, -Math.PI * 0.55, Math.PI * 1.1), matteDarkMat);
    heelCup.rotation.y = -Math.PI / 2;
    heelCup.position.set(-0.62, 0.54, 0);
    registerPart(heelCup, -0.45, 0.15, 0);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.44), primaryMat);
    tongue.position.set(-0.18, 0.78, 0);
    tongue.rotation.z = 0.45;
    registerPart(tongue, 0, 0.55, 0);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.72), brassMat);
    plate.position.set(0, 0.28, 0);
    registerPart(plate, 0, -0.05, 0);
  } else if (modelType === 'serum') {
    const profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.42, 0),
      new THREE.Vector2(0.45, 0.08),
      new THREE.Vector2(0.45, 0.95),
      new THREE.Vector2(0.22, 1.18),
      new THREE.Vector2(0.2, 1.38),
      new THREE.Vector2(0, 1.38),
    ];
    const bottle = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), glassMat);
    bottle.position.set(-0.42, 0.02, 0);
    registerPart(bottle, -0.25, 0, 0);

    const innerLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.37, 0.82, 28),
      new THREE.MeshPhysicalMaterial({ color: 0xb45309, roughness: 0.18, metalness: 0.05 })
    );
    innerLiquid.position.set(-0.42, 0.46, 0);
    registerPart(innerLiquid, -0.25, 0.12, 0);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 28), brassMat);
    collar.position.set(-0.42, 1.48, 0);
    registerPart(collar, -0.25, 0.42, 0);

    const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 12, 24), new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.65 }));
    bulb.position.set(-0.42, 1.74, 0);
    registerPart(bulb, -0.25, 0.72, 0);

    const jarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.45, 0.56, 32), new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.78 }));
    jarBase.position.set(0.58, 0.28, 0.12);
    registerPart(jarBase, 0.35, 0, 0);

    const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.16, 32), primaryMat);
    jarLid.position.set(0.58, 0.64, 0.12);
    registerPart(jarLid, 0.35, 0.45, 0);
  } else if (modelType === 'lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.92, 36), brassMat);
    base.position.set(0, 0.46, 0);
    registerPart(base, 0, -0.15, 0);

    const coreGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: 0xf59e0b, emissiveIntensity: 1.5, roughness: 0.3 })
    );
    coreGlow.position.set(0, 1.05, 0);
    registerPart(coreGlow, 0, 0.12, 0);

    const shade = new THREE.Mesh(
      new THREE.SphereGeometry(0.86, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshPhysicalMaterial({
        color: 0xf6efe2,
        roughness: 0.35,
        metalness: 0.02,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.18,
        side: THREE.DoubleSide,
      })
    );
    shade.position.set(0, 0.96, 0);
    registerPart(shade, 0, 0.55, 0);

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 20), primaryMat);
    finial.position.set(0, 1.83, 0);
    registerPart(finial, 0, 0.85, 0);
  } else if (modelType === 'tote') {
    const shape = new THREE.Shape();
    shape.moveTo(-0.78, 0);
    shape.lineTo(0.78, 0);
    shape.lineTo(0.92, 1.28);
    shape.lineTo(-0.92, 1.28);
    shape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4 });
    bodyGeo.center();
    const body = new THREE.Mesh(bodyGeo, leatherMat);
    body.position.set(0, 0.72, 0);
    registerPart(body, 0, 0, 0);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.36, 1.24, 0.2),
      new THREE.Vector3(-0.32, 1.72, 0.2),
      new THREE.Vector3(0, 1.86, 0.2),
      new THREE.Vector3(0.32, 1.72, 0.2),
      new THREE.Vector3(0.36, 1.24, 0.2),
    ]);
    const handleFront = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 28, 0.04, 12, false), leatherMat);
    registerPart(handleFront, 0, 0.4, 0.25);

    const handleBack = handleFront.clone();
    handleBack.position.z = -0.4;
    registerPart(handleBack, 0, 0.4, -0.25);

    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.05), brassMat);
    clasp.position.set(0, 1.12, 0.29);
    registerPart(clasp, 0, 0.1, 0.4);
  } else if (modelType === 'laptop') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 1.45), brushedMetalMat);
    base.position.set(0, 0.06, 0.15);
    registerPart(base, 0, -0.2, 0);

    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.02, 0.65), matteDarkMat);
    keyboard.position.set(0, 0.11, -0.08);
    registerPart(keyboard, 0, -0.05, 0);

    const trackpad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.015, 0.42), primaryMat);
    trackpad.position.set(0, 0.11, 0.52);
    registerPart(trackpad, 0, -0.05, 0.2);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.12, -0.56);
    lidGroup.rotation.x = -0.26;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.05), brushedMetalMat);
    lid.position.set(0, 0.68, 0);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.96, 1.22),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x1e293b, emissiveIntensity: 0.7, roughness: 0.15 })
    );
    screen.position.set(0, 0.68, 0.03);
    lidGroup.add(lid, screen);
    registerPart(lidGroup, 0, 0.45, -0.35);
  } else if (modelType === 'watch') {
    const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.24, 48), brushedMetalMat);
    caseBody.rotation.x = Math.PI / 2;
    caseBody.position.set(0, 0.95, 0);
    registerPart(caseBody, 0, 0, -0.2);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 16, 48), primaryMat);
    bezel.position.set(0, 0.95, 0.11);
    registerPart(bezel, 0, 0, 0.25);

    const dialTex = createWatchDialTexture();
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.66, 48), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.35 }));
    dial.position.set(0, 0.95, 0.13);
    registerPart(dial, 0, 0, 0.05);

    const strapTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.1), leatherMat);
    strapTop.position.set(0, 1.85, -0.04);
    registerPart(strapTop, 0, 0.4, 0);

    const strapBot = strapTop.clone();
    strapBot.position.set(0, 0.25, -0.04);
    registerPart(strapBot, 0, -0.4, 0);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 18), brassMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(0.84, 0.95, 0);
    registerPart(crown, 0.35, 0, 0);
  } else {
    // camera
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.08, 0.56), matteDarkMat);
    body.position.set(0, 0.62, 0);
    registerPart(body, 0, 0, -0.2);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.22, 0.58), primaryMat);
    topPlate.position.set(0, 1.24, 0);
    registerPart(topPlate, 0, 0.35, 0);

    const barrelOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.65, 36), matteDarkMat);
    barrelOuter.rotation.x = Math.PI / 2;
    barrelOuter.position.set(0.08, 0.62, 0.55);
    registerPart(barrelOuter, 0, 0, 0.35);

    const focusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.18, 36), brassMat);
    focusRing.rotation.x = Math.PI / 2;
    focusRing.position.set(0.08, 0.62, 0.65);
    registerPart(focusRing, 0, 0, 0.6);

    const lensGlass = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.35), glassMat);
    lensGlass.rotation.x = Math.PI / 2;
    lensGlass.position.set(0.08, 0.62, 0.62);
    registerPart(lensGlass, 0, 0, 0.85);
  }

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = !isSoftwareGl;
      child.receiveShadow = !isSoftwareGl;
    }
  });

  return { group, explodeParts };
}

export const ThreeProductStudio: React.FC<ThreeProductStudioProps> = ({
  activeModel,
  onSelectModel,
  activeColorHex = '#1E1E20',
  onSelectColorHex,
  heightClass = 'h-[540px]',
  compactMode = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [explode, setExplode] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);
  const [preset, setPreset] = useState<CameraPreset>('hero');
  const [hudHidden, setHudHidden] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Mutable refs so React controls drive WebGL smoothly without tearing down the renderer
  const stateRef = useRef({
    model: activeModel,
    colorHex: activeColorHex,
    explode: 0,
    autoSpin: true,
    preset: 'hero' as CameraPreset,
    presetDirty: false,
  });

  const rebuildSceneRef = useRef<(() => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const modelChanged = stateRef.current.model !== activeModel;
    const colorChanged = stateRef.current.colorHex !== activeColorHex;
    stateRef.current.model = activeModel;
    stateRef.current.colorHex = activeColorHex;
    if ((modelChanged || colorChanged) && rebuildSceneRef.current) {
      rebuildSceneRef.current();
    }
  }, [activeModel, activeColorHex]);

  useEffect(() => {
    stateRef.current.explode = explode;
    requestRenderRef.current?.();
  }, [explode]);

  useEffect(() => {
    stateRef.current.autoSpin = autoSpin;
    requestRenderRef.current?.();
  }, [autoSpin]);

  const handlePresetClick = (nextPreset: CameraPreset) => {
    setPreset(nextPreset);
    stateRef.current.preset = nextPreset;
    stateRef.current.presetDirty = true;
    requestRenderRef.current?.();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141413);
    scene.fog = new THREE.FogExp2(0x141413, 0.06);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-point studio rig
    const hemi = new THREE.HemisphereLight(0xdce6f5, 0x2a241d, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9cb8d9, 1.15);
    rimLight.position.set(-4, 3.2, -4);
    scene.add(rimLight);

    // Architectural studio pedestal + contact shadow plane
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.82, 0.14, 64),
      new THREE.MeshStandardMaterial({ color: 0x22211f, roughness: 0.72, metalness: 0.15 })
    );
    pedestal.position.y = -0.08;
    pedestal.receiveShadow = !isSoftwareGl;
    scene.add(pedestal);

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.7 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.005;
    scene.add(shadowPlane);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.85, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.enablePan = false;
    controls.update();

    controls.addEventListener('start', () => {
      stateRef.current.presetDirty = false;
      stateRef.current.autoSpin = false;
      setAutoSpin(false);
    });

    let activeGroup: THREE.Group | null = null;
    let activeExplodeParts: Array<{ mesh: THREE.Object3D; basePos: THREE.Vector3; offset: THREE.Vector3 }> = [];
    let currentExplode = 0;

    const disposeGroup = (g: THREE.Group) => {
      g.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    };

    const rebuildProduct = () => {
      if (activeGroup) {
        scene.remove(activeGroup);
        disposeGroup(activeGroup);
      }
      const built = buildCompositeProduct(stateRef.current.model, stateRef.current.colorHex, isSoftwareGl);
      activeGroup = built.group;
      activeExplodeParts = built.explodeParts;
      scene.add(activeGroup);
      requestRender();
    };
    rebuildSceneRef.current = rebuildProduct;

    let frameId = 0;
    let lastTime = performance.now();
    let renderBusy = false;
    let renderDirty = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAndRender() {
      const now = performance.now();
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let keepAnimating = false;

      if (activeGroup && stateRef.current.autoSpin && !isSoftwareGl) {
        activeGroup.rotation.y += delta * 0.35;
        keepAnimating = true;
      }

      // Smoothly damp exploded view
      const targetExplode = stateRef.current.explode;
      if (Math.abs(currentExplode - targetExplode) > 0.002) {
        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7, delta);
        keepAnimating = true;
      } else {
        currentExplode = targetExplode;
      }

      for (const part of activeExplodeParts) {
        part.mesh.position.set(
          part.basePos.x + part.offset.x * currentExplode,
          part.basePos.y + part.offset.y * currentExplode,
          part.basePos.z + part.offset.z * currentExplode
        );
      }

      // Smooth camera preset transition
      if (stateRef.current.presetDirty) {
        const p = CAMERA_PRESETS[stateRef.current.preset].pos;
        _targetCamPos.set(p[0], p[1], p[2]);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 6, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 6, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 6, delta);
        if (camera.position.distanceTo(_targetCamPos) < 0.02) {
          camera.position.copy(_targetCamPos);
          stateRef.current.presetDirty = false;
        } else {
          keepAnimating = true;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      return keepAnimating;
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const more = stepAndRender();
        const done = () => {
          renderBusy = false;
          if (renderDirty || more) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    rebuildProduct();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, entry.contentRect.width);
        const h = Math.max(280, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      if (activeGroup) disposeGroup(activeGroup);
      envTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentMeta = STUDIO_MODELS.find((m) => m.id === activeModel) || STUDIO_MODELS[0];

  return (
    <div className={`relative w-full ${heightClass} bg-[#141413] rounded-xl overflow-hidden border border-white/10 select-none`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#141413] text-[#FAFAF8] text-sm">
          Restoring 3D studio viewport...
        </div>
      )}

      {/* Minimal Top-Left Studio Header */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-0.5">
        <span className="text-[11px] uppercase tracking-[0.14em] text-[#A8A29E] font-medium">
          360° Interactive WebGL Studio
        </span>
        <span className="font-display text-2xl text-[#FAFAF8] tracking-tight">
          {currentMeta.label} — {currentMeta.subtitle}
        </span>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion, no backdrop-filter over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(900px,94%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudHidden((h) => !h)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#1F1F1D] border border-white/15 text-[11px] font-medium text-[#E7E5E4] hover:bg-[#292926] transition-colors whitespace-nowrap"
        >
          {hudHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          {hudHidden ? 'Show 3D Controls' : 'Hide Controls'}
        </button>

        {!hudHidden && (
          <div className="w-full rounded-xl bg-[#1C1C1A]/95 border border-white/15 p-3 shadow-xl flex flex-col gap-2.5 text-[#FAFAF8]">
            {!compactMode && onSelectModel && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {STUDIO_MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectModel(m.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      activeModel === m.id
                        ? 'bg-[#FAFAF8] text-[#141413]'
                        : 'bg-[#292926] text-[#D6D3D1] hover:bg-[#363632]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Finish Swatches */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#A8A29E] uppercase tracking-wider">Finish</span>
                <div className="flex items-center gap-1.5">
                  {FINISH_SWATCHES.map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      title={s.name}
                      aria-label={`Select ${s.name} finish`}
                      onClick={() => onSelectColorHex?.(s.hex)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        activeColorHex.toLowerCase() === s.hex.toLowerCase()
                          ? 'border-[#FAFAF8] scale-110'
                          : 'border-white/25 hover:scale-105'
                      }`}
                      style={{ backgroundColor: s.hex }}
                    />
                  ))}
                </div>
              </div>

              {/* Exploded View Slider */}
              <label className="flex items-center gap-2 text-xs text-[#D6D3D1]">
                <Layers className="w-3.5 h-3.5 text-[#A8A29E]" />
                <span className="whitespace-nowrap">Explode</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={explode}
                  onChange={(e) => setExplode(parseFloat(e.target.value))}
                  className="w-24 accent-[#D97706] cursor-pointer"
                />
              </label>

              {/* Camera Presets & Auto-Spin */}
              <div className="flex items-center gap-1.5">
                {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handlePresetClick(key)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                      preset === key
                        ? 'bg-[#B45309] text-white'
                        : 'bg-[#292926] text-[#D6D3D1] hover:bg-[#363632]'
                    }`}
                  >
                    {CAMERA_PRESETS[key].label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAutoSpin((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                    autoSpin ? 'bg-[#FAFAF8] text-[#141413]' : 'bg-[#292926] text-[#D6D3D1]'
                  }`}
                >
                  <RotateCw className="w-3 h-3" />
                  Spin
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
