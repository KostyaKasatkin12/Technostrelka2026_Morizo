import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars, Sparkles, Edges } from "@react-three/drei";
import { Suspense, useMemo, useRef, useState, useEffect } from "react";
import * as THREE from "three";
import { ThreeErrorBoundary } from "@/components/three-error-boundary";
import { isWebGLSupported } from "@/lib/webgl-support";
import { motion } from "framer-motion";

/** Build a stylized capital letter "M" as a 2D shape for extrusion. */
function buildMShape(): THREE.Shape {
  const s = new THREE.Shape();
  // Outer outline of the letter M (clockwise)
  s.moveTo(-1.55, -2.0);
  s.lineTo(-1.55, 2.0);
  s.lineTo(-0.85, 2.0);
  s.lineTo(0, 0.05);
  s.lineTo(0.85, 2.0);
  s.lineTo(1.55, 2.0);
  s.lineTo(1.55, -2.0);
  s.lineTo(0.95, -2.0);
  s.lineTo(0.95, 0.95);
  s.lineTo(0.18, -0.55);
  s.lineTo(-0.18, -0.55);
  s.lineTo(-0.95, 0.95);
  s.lineTo(-0.95, -2.0);
  s.lineTo(-1.55, -2.0);
  return s;
}

function CosmicLetterM() {
  const group = useRef<THREE.Group>(null!);
  const inner = useRef<THREE.Mesh>(null!);

  const geometry = useMemo(() => {
    const shape = buildMShape();
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.55,
      bevelEnabled: true,
      bevelSegments: 6,
      steps: 1,
      bevelSize: 0.07,
      bevelThickness: 0.08,
      curveSegments: 24,
    });
    geom.center();
    return geom;
  }, []);

  // Subtle floating spin, rocked by mouse position.
  useFrame((state, dt) => {
    if (!group.current) return;
    const t = state.clock.getElapsedTime();
    const targetY = state.pointer.x * 0.5 + Math.sin(t * 0.4) * 0.3;
    const targetX = -state.pointer.y * 0.25 + Math.sin(t * 0.6) * 0.05;
    group.current.rotation.y += (targetY - group.current.rotation.y) * 0.05;
    group.current.rotation.x += (targetX - group.current.rotation.x) * 0.05;
    group.current.position.y = Math.sin(t * 0.7) * 0.08;
    if (inner.current) {
      const mat = inner.current.material as THREE.MeshPhysicalMaterial;
      mat.emissiveIntensity = 0.22 + (Math.sin(t * 1.2) + 1) * 0.18;
    }
  });

  return (
    <group ref={group}>
      {/* Main glossy dark body */}
      <mesh ref={inner} geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#05060d"
          emissive="#1a0f3d"
          emissiveIntensity={0.28}
          metalness={0.95}
          roughness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.12}
          reflectivity={0.85}
        />
        <Edges threshold={20} color="#7c3aed" />
      </mesh>

      {/* Soft halo behind the letter */}
      <mesh position={[0, 0, -0.6]}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial
          color="#3b1d7a"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Floating sparkles around the letter */}
      <Sparkles
        count={70}
        scale={[6, 5, 3]}
        size={2.5}
        speed={0.4}
        opacity={0.9}
        color="#a78bfa"
      />
      <Sparkles
        count={40}
        scale={[5, 4, 2]}
        size={1.6}
        speed={0.6}
        opacity={0.7}
        color="#22d3ee"
      />
    </group>
  );
}

function CosmicScene() {
  return (
    <Float speed={1.1} rotationIntensity={0.25} floatIntensity={0.4}>
      <CosmicLetterM />
    </Float>
  );
}

/** Pure-CSS animated fallback when WebGL isn't available. */
function CssHeroFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Cosmic gradient background */}
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 70% 50%, rgba(124,58,237,0.35) 0%, rgba(34,211,238,0.18) 35%, transparent 60%)",
          filter: "blur(40px)",
        }}
        animate={{ opacity: [0.5, 0.85, 0.5] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Stars */}
      {Array.from({ length: 60 }).map((_, i) => {
        const left = (i * 137.5) % 100;
        const top = (i * 53) % 100;
        const size = 1 + (i % 3);
        return (
          <motion.div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: size,
              height: size,
              opacity: 0.5,
            }}
            animate={{ opacity: [0.2, 0.9, 0.2] }}
            transition={{
              duration: 2 + (i % 5),
              delay: (i % 7) * 0.3,
              repeat: Infinity,
            }}
          />
        );
      })}

      {/* Neon M */}
      <div className="absolute right-[6%] md:right-[12%] top-1/2 -translate-y-1/2 hidden sm:block">
        <motion.div
          className="text-[280px] md:text-[420px] leading-none font-black tracking-tighter select-none"
          style={{
            color: "#0a0a14",
            textShadow:
              "0 0 12px #7c3aed, 0 0 28px #7c3aed, 0 0 48px #22d3ee, 0 0 80px #c5ff2e",
            fontFamily: "ui-sans-serif, system-ui, sans-serif",
            WebkitTextStroke: "2px rgba(167,139,250,0.7)",
          }}
          animate={{
            textShadow: [
              "0 0 12px #7c3aed, 0 0 28px #7c3aed, 0 0 48px #22d3ee, 0 0 80px #c5ff2e",
              "0 0 18px #c5ff2e, 0 0 36px #22d3ee, 0 0 60px #7c3aed, 0 0 90px #ff2bd6",
              "0 0 12px #7c3aed, 0 0 28px #7c3aed, 0 0 48px #22d3ee, 0 0 80px #c5ff2e",
            ],
            rotateZ: [0, 1.5, -1.5, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          M
        </motion.div>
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
        <Canvas
          camera={{ position: [0, 0, 6.5], fov: 42 }}
          dpr={[1, 1.6]}
          gl={{ antialias: true, alpha: true }}
        >
          <color attach="background" args={["#040611"]} />
          <fog attach="fog" args={["#040611", 8, 20]} />

          {/* Key rim lights — neon palette from the reference */}
          <ambientLight intensity={0.18} />
          <pointLight position={[-4, 1.5, 2]} color="#22d3ee" intensity={6} distance={14} />
          <pointLight position={[4, -1.5, 2]} color="#c5ff2e" intensity={5} distance={14} />
          <pointLight position={[0, 3, -2]} color="#a78bfa" intensity={5} distance={12} />
          <pointLight position={[0, -3, 3]} color="#ff2bd6" intensity={3} distance={12} />
          <directionalLight position={[2, 4, 3]} intensity={0.4} color="#9ca3ff" />

          <Suspense fallback={null}>
            <Stars
              radius={50}
              depth={60}
              count={1200}
              factor={3}
              saturation={0.4}
              fade
              speed={0.4}
            />
            <CosmicScene />
          </Suspense>
        </Canvas>
      </ThreeErrorBoundary>
    </div>
  );
}
