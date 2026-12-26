import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Pause, Play } from "lucide-react";
import {
  ACESFilmicToneMapping,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Vector2,
} from "three";

type Grain = { x: number; y: number; z: number; size: number; turn: number; shade: number };

function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function RiceTop() {
  const meshRef = useRef<InstancedMesh>(null);
  const grainGeometry = useMemo(() => new SphereGeometry(0.055, 7, 5), []);
  const riceMaterial = useMemo(() => new MeshStandardMaterial({ color: "#fff1d2", roughness: 0.72 }), []);
  const grains = useMemo<Grain[]>(() => Array.from({ length: 880 }, (_, index) => {
    const radius = Math.sqrt(noise(index + 1)) * 0.93;
    const angle = noise(index + 901) * Math.PI * 2;
    return {
      x: Math.cos(angle) * radius,
      y: 0.49 + (1 - radius) * 0.12 + noise(index + 1801) * 0.035,
      z: Math.sin(angle) * radius,
      size: 0.52 + noise(index + 2701) * 0.46,
      turn: noise(index + 3601) * Math.PI,
      shade: Math.floor(noise(index + 4501) * 4),
    };
  }), []);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const grain = new Object3D();
    const shades = ["#fff5dc", "#ffe7ac", "#f4cc77", "#fff9ea"];
    grains.forEach((point, index) => {
      grain.position.set(point.x, point.y, point.z);
      grain.rotation.set(0, point.turn, 0.18);
      grain.scale.set(1.65 * point.size, 0.38 * point.size, 0.6 * point.size);
      grain.updateMatrix();
      mesh.setMatrixAt(index, grain.matrix);
      const shade = shades[point.shade];
      if (shade) mesh.setColorAt(index, new Color(shade));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [grains]);

  return <instancedMesh ref={meshRef} args={[grainGeometry, riceMaterial, grains.length]} castShadow receiveShadow />;
}

function BiryaniHandi({ spinning }: { spinning: boolean }) {
  const dishRef = useRef<Group>(null);
  const profile = useMemo(() => new LatheGeometry([
    new Vector2(0, -0.5),
    new Vector2(0.68, -0.48),
    new Vector2(1.0, -0.31),
    new Vector2(1.17, -0.02),
    new Vector2(1.16, 0.26),
    new Vector2(1.27, 0.42),
    new Vector2(1.13, 0.47),
  ], 64), []);
  const copper = useMemo(() => new MeshStandardMaterial({ color: "#a95032", metalness: 0.68, roughness: 0.31, side: DoubleSide }), []);
  const brass = useMemo(() => new MeshStandardMaterial({ color: "#d8a04a", metalness: 0.72, roughness: 0.29 }), []);

  useFrame((_, delta) => {
    if (dishRef.current && spinning) dishRef.current.rotation.y += delta * 0.12;
  });

  return (
    <group ref={dishRef} position={[0, 0.1, 0]}>
      <mesh position={[0, -0.62, 0]} castShadow receiveShadow><cylinderGeometry args={[1.62, 1.7, 0.14, 64]} /><meshStandardMaterial color="#f3dfc5" roughness={0.28} /></mesh>
      <mesh position={[0, -0.53, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.54, 0.035, 12, 72]} /><meshStandardMaterial color="#d5a257" metalness={0.45} roughness={0.34} /></mesh>
      <mesh geometry={profile} material={copper} castShadow receiveShadow />
      <mesh position={[0, 0.43, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[1.2, 0.065, 14, 72]} /><primitive object={brass} attach="material" /></mesh>
      <mesh position={[0, 0.42, 0]} scale={[1.08, 0.12, 0.86]} castShadow receiveShadow><sphereGeometry args={[1, 40, 28]} /><meshStandardMaterial color="#e4c67f" roughness={0.82} /></mesh>
      <RiceTop />
      <group position={[0, 0.74, 0]}>
        <mesh position={[-0.31, 0.015, 0.05]} rotation={[0.2, 0.3, 0.4]} scale={[0.22, 0.045, 0.095]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#4c8b45" roughness={0.72} /></mesh>
        <mesh position={[0.22, 0.035, -0.2]} rotation={[-0.2, -0.7, -0.28]} scale={[0.18, 0.035, 0.075]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#568f3f" roughness={0.68} /></mesh>
        <mesh position={[0.16, 0.02, 0.17]} rotation={[0.2, 0.3, 0.4]} scale={[0.19, 0.035, 0.072]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#438343" roughness={0.72} /></mesh>
        <mesh position={[-0.05, 0.06, -0.08]} rotation={[0.15, 0.3, 0.1]}><boxGeometry args={[0.18, 0.08, 0.12]} /><meshStandardMaterial color="#b8422f" roughness={0.48} /></mesh>
        <mesh position={[0.43, 0.045, 0.02]} rotation={[0.1, 0.7, -0.2]}><boxGeometry args={[0.16, 0.07, 0.12]} /><meshStandardMaterial color="#e07731" roughness={0.48} /></mesh>
        <mesh position={[-0.48, 0.025, -0.12]} rotation={[0.3, -0.4, 0.1]}><boxGeometry args={[0.15, 0.06, 0.11]} /><meshStandardMaterial color="#bd4e34" roughness={0.54} /></mesh>
      </group>
    </group>
  );
}

export function Food3DScene() {
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setSpinning(!motionPreference.matches);
    const syncMotion = (event: MediaQueryListEvent) => setSpinning(!event.matches);
    motionPreference.addEventListener("change", syncMotion);
    return () => motionPreference.removeEventListener("change", syncMotion);
  }, []);

  return (
    <div className="food-scene-shell">
      <div className="food-scene" role="img" aria-label="Interactive three-dimensional copper handi filled with vegetable dum biryani. Drag to rotate the dish.">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 2.05, 5.2], fov: 36, near: 0.1, far: 30 }}
          gl={{ antialias: true, alpha: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
          fallback={<div className="scene-fallback" aria-hidden="true">🍛</div>}
        >
          <Suspense fallback={null}>
            <Environment resolution={256} frames={1}>
              <Lightformer form="rect" intensity={3.5} position={[0, 5, 2]} scale={[7, 5, 1]} color="#fff0d6" />
              <Lightformer form="rect" intensity={2.2} position={[-4, 2, -2]} rotation-y={Math.PI / 2} scale={[5, 4, 1]} color="#ffe0bd" />
              <Lightformer form="rect" intensity={1.6} position={[4, 1, -3]} rotation-y={-Math.PI / 3} scale={[4, 3, 1]} color="#ffd99f" />
            </Environment>
          </Suspense>
          <directionalLight castShadow position={[4, 7, 5]} intensity={2.2} color="#fff1dc" shadow-mapSize={[1024, 1024]} shadow-normalBias={0.04} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-far={18} />
          <BiryaniHandi spinning={spinning} />
          <ContactShadows position={[0, -0.76, 0]} opacity={0.42} scale={4.6} blur={2.4} far={1.8} resolution={256} />
          <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={1.08} maxPolarAngle={1.62} rotateSpeed={0.72} />
        </Canvas>
      </div>
      <div className="scene-control-row">
        <span><span className="drag-indicator" aria-hidden="true">↻</span> Drag to turn your dish</span>
        <button className="scene-motion-button" type="button" onClick={() => setSpinning((value) => !value)} aria-label={spinning ? "Pause dish rotation" : "Resume dish rotation"}>
          {spinning ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
          {spinning ? "Pause spin" : "Spin dish"}
        </button>
      </div>
    </div>
  );
}