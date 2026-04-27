import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Stars } from "@react-three/drei";
import { Suspense, useRef, useState, useEffect } from "react";
import * as THREE from "three";
import { ThreeErrorBoundary } from "@/components/three-error-boundary";
import { isWebGLSupported } from "@/lib/webgl-support";
import { motion } from "framer-motion";

function FloatingCity() {
  const group = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.12;
  });

  const buildings = Array.from({ length: 14 }).map((_, i) => {
    const angle = (i / 14) * Math.PI * 2;
    const r = 2.5 + (i % 3) * 0.4;
    const h = 0.8 + ((i * 13) % 17) / 10;
    return {
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      h,
      color: i % 3 === 0 ? "#c5ff2e" : i % 3 === 1 ? "#ff2bd6" : "#7c3aed",
    };
  });

  return (
    <group ref={group}>
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2 - 1.4, b.z]} castShadow>
          <boxGeometry args={[0.4, b.h, 0.4]} />
          <meshStandardMaterial
            color={b.color}
            emissive={b.color}
            emissiveIntensity={0.45}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.4, 0]}>
        <ringGeometry args={[2.0, 3.4, 64]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#c5ff2e"
          emissiveIntensity={0.18}
          opacity={0.18}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function CenterOrb() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.x += dt * 0.4;
      ref.current.rotation.y -= dt * 0.25;
    }
  });
  return (
    <Float speed={1.4} rotationIntensity={0.6} floatIntensity={0.9}>
      <mesh ref={ref}>
        <icosahedronGeometry args={[0.95, 1]} />
        <MeshDistortMaterial
          color="#c5ff2e"
          emissive="#7c3aed"
          emissiveIntensity={0.5}
          metalness={0.7}
          roughness={0.15}
          distort={0.35}
          speed={2}
        />
      </mesh>
    </Float>
  );
}

/** Pure-CSS animated fallback when WebGL isn't available. */
function CssHeroFallback() {
  const dots = Array.from({ length: 18 }).map((_, i) => i);
  return (
    <div className="absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute inset-0 opacity-50"
        style={{
          background:
            "conic-gradient(from 0deg at 60% 50%, hsl(var(--primary)/0.4), hsl(var(--secondary)/0.3), hsl(var(--accent)/0.4), hsl(var(--primary)/0.4))",
          filter: "blur(60px)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
      />
      <div className="absolute right-[10%] top-1/2 -translate-y-1/2 w-[340px] h-[340px] hidden md:block">
        {dots.map((i) => {
          const a = (i / dots.length) * Math.PI * 2;
          const r = 130 + (i % 3) * 14;
          return (
            <motion.div
              key={i}
              className="absolute h-3 w-3 rounded-full bg-primary shadow-[0_0_20px_currentColor]"
              style={{
                left: `calc(50% + ${Math.cos(a) * r}px)`,
                top: `calc(50% + ${Math.sin(a) * r}px)`,
                color: i % 3 === 0 ? "#c5ff2e" : i % 3 === 1 ? "#ff2bd6" : "#7c3aed",
                background: "currentColor",
              }}
              animate={{
                y: [0, -8, 0],
                opacity: [0.6, 1, 0.6],
              }}
              transition={{
                duration: 2 + (i % 4) * 0.4,
                delay: i * 0.1,
                repeat: Infinity,
              }}
            />
          );
        })}
        <motion.div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-32 w-32 rounded-full"
          style={{
            background:
              "radial-gradient(circle, hsl(var(--primary)) 0%, hsl(var(--secondary)/0.6) 50%, transparent 80%)",
            boxShadow: "0 0 80px hsl(var(--primary))",
          }}
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
    </div>
  );
}

export function Hero3D() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(isWebGLSupported());
  }, []);

  if (!enabled) {
    return (
      <div className="absolute inset-0 -z-0 pointer-events-none">
        <CssHeroFallback />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 -z-0 pointer-events-none">
      <ThreeErrorBoundary fallback={<CssHeroFallback />}>
        <Canvas camera={{ position: [0, 1, 6], fov: 45 }} dpr={[1, 1.6]} shadows>
          <ambientLight intensity={0.5} />
          <directionalLight position={[4, 5, 4]} intensity={1.1} />
          <pointLight position={[-4, 2, -3]} color="#ff2bd6" intensity={1.6} />
          <pointLight position={[4, -2, 3]} color="#c5ff2e" intensity={1.2} />
          <Suspense fallback={null}>
            <Stars
              radius={30}
              depth={40}
              count={600}
              factor={2}
              saturation={0}
              fade
              speed={0.6}
            />
            <CenterOrb />
            <FloatingCity />
          </Suspense>
        </Canvas>
      </ThreeErrorBoundary>
    </div>
  );
}
