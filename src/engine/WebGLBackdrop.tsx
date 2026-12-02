import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThemeId } from '../types/gift';
import { THEMES } from '../themes/themeRegistry';
import { useAppearance } from '../context/AppearanceContext';
import { audioManager } from '../lib/audioManager';

interface WebGLBackdropProps {
  themeId: ThemeId;
  intensity?: 'calm' | 'climax';
  chargeProgress?: number; // 0..1 while user holds wax seal
  bursting?: boolean; // true during Hold-to-Bloom explosion
  className?: string;
}

const SILK_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Custom GLSL Liquid Silk & Aurora Fragment Shader (60fps GPU FBM noise)
const SILK_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uEnergy;
  uniform float uCharge;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    vec2 mouseOffset = (uMouse - 0.5) * 0.35;
    float t = uTime * 0.16;

    vec2 q = vec2(
      fbm(uv * 2.4 + vec2(t, -t * 0.6) + mouseOffset),
      fbm(uv * 2.4 + vec2(-t * 0.7, t * 0.9))
    );
    float f = fbm(uv * 2.8 + 1.6 * q + vec2(t * 0.4, uCharge * 0.8));

    vec3 col = mix(uColorA, uColorB, smoothstep(0.18, 0.78, f));
    col = mix(col, uColorC, smoothstep(0.52, 0.96, q.x * f * 1.45 + uEnergy * 0.28 + uCharge * 0.35));

    // Gentle luminous bloom at center when charging wax seal
    float dist = length(uv - vec2(0.5));
    float centerGlow = exp(-dist * 3.2) * (0.14 + uCharge * 0.45 + uEnergy * 0.18);
    col += uColorC * centerGlow;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const WebGLBackdrop: React.FC<WebGLBackdropProps> = ({
  themeId,
  intensity = 'calm',
  chargeProgress = 0,
  bursting = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const { mode } = useAppearance();
  const isLight = mode === 'light';
  const theme = THEMES[themeId] ?? THEMES.love;

  // Live refs so charge/burst updates smoothly at 60fps without rebuilding WebGL context
  const chargeRef = useRef(chargeProgress);
  const burstRef = useRef(bursting);
  chargeRef.current = chargeProgress;
  burstRef.current = bursting;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let frameId = 0;
    const disposables: { dispose: () => void }[] = [];

    try {
      const width = container.clientWidth || window.innerWidth || 1024;
      const height = container.clientHeight || window.innerHeight || 768;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 120);
      camera.position.z = 11;

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // 1. Background GLSL Liquid Silk / Aurora Shader Plane
      const bgScene = new THREE.Scene();
      const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const shaderUniforms = {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColorA: { value: new THREE.Color(isLight ? '#fff1f5' : '#09070f') },
        uColorB: { value: new THREE.Color(isLight ? '#ffd6e4' : '#1b0f22') },
        uColorC: { value: new THREE.Color(isLight ? '#f9a8d4' : theme.primaryHex) },
        uEnergy: { value: 0 },
        uCharge: { value: 0 },
      };
      const silkGeo = new THREE.PlaneGeometry(2, 2);
      const silkMat = new THREE.ShaderMaterial({
        vertexShader: SILK_VERTEX_SHADER,
        fragmentShader: SILK_FRAGMENT_SHADER,
        uniforms: shaderUniforms,
        depthWrite: false,
        depthTest: false,
      });
      bgScene.add(new THREE.Mesh(silkGeo, silkMat));
      disposables.push(silkGeo, silkMat);

      // 2. 3D Morphing Particle Cloud (supports Hold-to-Bloom Charge + Burst Explosion)
      const isMobile = width < 768;
      const count = isMobile ? 1200 : 3200;
      const positions = new Float32Array(count * 3);
      const basePositions = new Float32Array(count * 3);
      const burstDirs = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);

      const cPrimary = new THREE.Color(isLight ? '#e11d74' : theme.primaryHex);
      const cSecondary = new THREE.Color(isLight ? '#f472b6' : theme.secondaryHex);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const t = (i / count) * Math.PI * 2;
        let x = 0;
        let y = 0;
        let z = (Math.random() - 0.5) * 6;

        if (theme.particleShape === 'heart' && i < count * 0.62) {
          const u = Math.random() * Math.PI * 2;
          const spread = 0.74 + Math.random() * 0.36;
          x = 0.24 * 16 * Math.pow(Math.sin(u), 3) * spread;
          y =
            0.24 *
            (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) *
            spread;
          z = (Math.random() - 0.5) * 2.2;
        } else if (theme.particleShape === 'galaxy') {
          const branch = i % 3;
          const radius = Math.random() * 7.5;
          const angle = radius * 0.9 + (branch * Math.PI * 2) / 3;
          x = Math.cos(angle) * radius + (Math.random() - 0.5) * 0.8;
          y = (Math.random() - 0.5) * 2.4;
          z = Math.sin(angle) * radius + (Math.random() - 0.5) * 0.8;
        } else if (theme.particleShape === 'lotus') {
          const r = 1.6 + Math.abs(Math.sin(t * 6)) * 4.2 + Math.random() * 1.4;
          x = Math.cos(t) * r;
          y = Math.sin(t) * r * 0.82;
          z = (Math.random() - 0.5) * 3.5;
        } else {
          x = (Math.random() - 0.5) * 18;
          y = (Math.random() - 0.5) * 12;
          z = (Math.random() - 0.5) * 8;
        }

        positions[i3] = basePositions[i3] = x;
        positions[i3 + 1] = basePositions[i3 + 1] = y;
        positions[i3 + 2] = basePositions[i3 + 2] = z;

        const dir = new THREE.Vector3(x, y, z + 3).normalize();
        const power = 8 + Math.random() * 14;
        burstDirs[i3] = dir.x * power;
        burstDirs[i3 + 1] = dir.y * power;
        burstDirs[i3 + 2] = dir.z * power + 6;

        const mixed = cPrimary.clone().lerp(cSecondary, Math.random());
        colors[i3] = mixed.r;
        colors[i3 + 1] = mixed.g;
        colors[i3 + 2] = mixed.b;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const material = new THREE.PointsMaterial({
        size: isMobile ? 0.095 : 0.085,
        vertexColors: true,
        transparent: true,
        opacity: isLight
          ? intensity === 'climax'
            ? 0.68
            : 0.52
          : intensity === 'climax'
            ? 0.94
            : 0.8,
        blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
        depthWrite: false,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);
      disposables.push(geometry, material);

      const pointer = { x: 0, y: 0, nx: 0.5, ny: 0.5 };
      const onPointerMove = (e: PointerEvent) => {
        pointer.nx = e.clientX / (window.innerWidth || 1);
        pointer.ny = 1 - e.clientY / (window.innerHeight || 1);
        pointer.x = (pointer.nx - 0.5) * 1.4;
        pointer.y = (pointer.ny - 0.5) * 1.4;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = () => {
        if (!renderer || !container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      renderer.autoClear = false;
      const clock = new THREE.Clock();
      let burstAnim = 0;
      const prefersReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const animate = () => {
        frameId = window.requestAnimationFrame(animate);
        if (document.hidden || !renderer) return;

        const elapsed = clock.getElapsedTime();
        const energy = audioManager.getEnergyLevel();
        const charge = chargeRef.current;

        if (burstRef.current) {
          burstAnim = Math.min(1, burstAnim + 0.032);
        } else {
          burstAnim = Math.max(0, burstAnim - 0.05);
        }

        // Update GLSL Liquid Silk uniforms
        shaderUniforms.uTime.value = prefersReduced ? elapsed * 0.2 : elapsed;
        shaderUniforms.uMouse.value.lerp(new THREE.Vector2(pointer.nx, pointer.ny), 0.05);
        shaderUniforms.uEnergy.value += (energy - shaderUniforms.uEnergy.value) * 0.12;
        shaderUniforms.uCharge.value += (charge - shaderUniforms.uCharge.value) * 0.15;

        // Morph particle positions during Hold-to-Bloom Charge -> Explosion
        if (charge > 0.01 || burstAnim > 0.01) {
          const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          const squeeze = 1 - charge * 0.48;
          for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            arr[i3] = basePositions[i3] * squeeze + burstDirs[i3] * burstAnim;
            arr[i3 + 1] = basePositions[i3 + 1] * squeeze + burstDirs[i3 + 1] * burstAnim;
            arr[i3 + 2] = basePositions[i3 + 2] * squeeze + burstDirs[i3 + 2] * burstAnim;
          }
          posAttr.needsUpdate = true;
        }

        const speed = prefersReduced
          ? 0.02
          : intensity === 'climax'
            ? 0.22
            : 0.09 + charge * 0.65;

        points.rotation.y += 0.004 + speed * 0.012;
        points.rotation.x = Math.sin(elapsed * 0.25) * 0.12;

        camera.position.x += (pointer.x - camera.position.x) * 0.035;
        camera.position.y += (pointer.y - camera.position.y) * 0.035;
        camera.position.z += (11 - charge * 2.2 - burstAnim * 4.5 - camera.position.z) * 0.08;
        camera.lookAt(0, 0, 0);

        renderer.clear();
        renderer.render(bgScene, bgCam);
        renderer.clearDepth();
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        window.cancelAnimationFrame(frameId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        disposables.forEach((d) => d.dispose());
        renderer?.dispose();
        if (renderer?.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      setWebglFailed(true);
      return undefined;
    }
  }, [themeId, intensity, isLight, theme.primaryHex, theme.secondaryHex, theme.particleShape]);

  return (
    <div
      className={`pointer-events-none layer-backdrop fixed inset-0 overflow-hidden bg-gradient-to-b transition-colors duration-700 ${
        isLight ? 'from-[#fff2f6] via-[#ffe6ef] to-[#fff9fb]' : theme.bgGradient
      } ${className}`}
      aria-hidden="true"
    >
      {webglFailed && (
        <>
          <div
            className="absolute left-1/2 top-1/3 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[130px] opacity-35"
            style={{
              background: `radial-gradient(circle, ${isLight ? '#f9a8d4' : theme.primaryHex}, transparent 70%)`,
            }}
          />
          <div
            className="absolute right-1/4 bottom-1/4 h-[380px] w-[380px] rounded-full blur-[120px] opacity-30"
            style={{
              background: `radial-gradient(circle, ${isLight ? '#fbcfe8' : theme.secondaryHex}, transparent 70%)`,
            }}
          />
        </>
      )}
      {!webglFailed && <div ref={mountRef} className="h-full w-full" />}
    </div>
  );
};
