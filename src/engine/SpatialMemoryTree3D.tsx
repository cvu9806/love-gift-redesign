import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GiftRecord } from '../types/gift';
import { THEMES } from '../themes/themeRegistry';
import { useAppearance } from '../context/AppearanceContext';
import { audioManager } from '../lib/audioManager';

interface SpatialMemoryTree3DProps {
  gift: GiftRecord;
  autoDrift: boolean;
  jumpTargetIndex: number | null;
  onJumpConsumed: () => void;
  onProgressChange: (progress: number, activeIndex: number) => void;
  onReachEnd: () => void;
  onSelectVideo: (idx: number) => void;
}

const MEMORY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uFocus;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(uv.y * 3.14159265) * uVelocity * 1.45;
    float breathe = sin(uv.x * 2.4 + uTime * 1.4) * (1.0 - uFocus) * 0.08;
    pos.z += wave + breathe;
    pos.y += sin(uv.x * 3.14159265) * uVelocity * 0.42;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const MEMORY_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uVelocity;
  uniform float uFocus;
  uniform float uEnergy;
  uniform vec3 uRimColor;

  void main() {
    vec2 uv = vUv;
    float shift = clamp(abs(uVelocity) * 0.018, 0.0, 0.022);
    float r = texture2D(uTexture, uv + vec2(0.0, shift)).r;
    float g = texture2D(uTexture, uv).g;
    float b = texture2D(uTexture, uv - vec2(0.0, shift)).b;
    vec3 color = vec3(r, g, b);

    float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
    float rim = (1.0 - smoothstep(0.0, 0.055, edge)) * (0.25 + uFocus * 0.45 + uEnergy * 0.35);
    color += uRimColor * rim;

    float brightness = mix(0.62, 1.04, uFocus);
    color *= brightness;

    vec2 cornerDist = max(abs(uv - 0.5) - vec2(0.46), 0.0);
    float mask = 1.0 - smoothstep(0.032, 0.04, length(cornerDist));

    gl_FragColor = vec4(color, mask * mix(0.74, 1.0, uFocus));
  }
`;

/**
 * Active Theory–inspired 3D Chronological Memory Tree (Past -> Present)
 * Dedicated exclusively to the `timeline` theme.
 */
export const SpatialMemoryTree3D: React.FC<SpatialMemoryTree3DProps> = ({
  gift,
  autoDrift,
  jumpTargetIndex,
  onJumpConsumed,
  onProgressChange,
  onReachEnd,
  onSelectVideo,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const { mode } = useAppearance();
  const isLight = mode === 'light';
  const theme = THEMES[gift.themeId] ?? THEMES.timeline;

  const autoDriftRef = useRef(autoDrift);
  autoDriftRef.current = autoDrift;

  const onProgressRef = useRef(onProgressChange);
  onProgressRef.current = onProgressChange;

  const onReachEndRef = useRef(onReachEnd);
  onReachEndRef.current = onReachEnd;

  const onSelectVideoRef = useRef(onSelectVideo);
  onSelectVideoRef.current = onSelectVideo;

  const targetScrollRef = useRef(0);
  const currentScrollRef = useRef(0);
  const reachedEndNotifiedRef = useRef(false);

  useEffect(() => {
    if (jumpTargetIndex === null) return;
    const count = Math.max(1, gift.scenes.length);
    targetScrollRef.current = count === 1 ? 0 : jumpTargetIndex / (count - 1);
    reachedEndNotifiedRef.current = false;
    onJumpConsumed();
  }, [jumpTargetIndex, gift.scenes.length, onJumpConsumed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;
    const disposables: { dispose: () => void }[] = [];
    const hiddenVideos: HTMLVideoElement[] = [];

    try {
      const width = container.clientWidth || window.innerWidth || 1024;
      const height = container.clientHeight || window.innerHeight || 720;
      const isMobile = width < 768;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(
        new THREE.Color(isLight ? '#ffeef3' : '#09070f'),
        isLight ? 0.026 : 0.032
      );

      const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 140);
      camera.position.set(0, 0, isMobile ? 11.5 : 9.4);

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scenes = gift.scenes;
      const spacingY = isMobile ? 7.6 : 7.2;
      const totalHeight = Math.max(spacingY, (scenes.length - 1) * spacingY);

      // 1. Glowing Central Chronological Tree Trunk (Past at Y=0 -> Present at Y=-totalHeight)
      const trunkPoints: THREE.Vector3[] = [];
      const trunkSteps = Math.max(12, scenes.length * 6);
      for (let i = 0; i <= trunkSteps; i++) {
        const frac = i / trunkSteps;
        const y = 2.5 - frac * (totalHeight + 5);
        const x = Math.sin(frac * Math.PI * 2.5) * (isMobile ? 0.35 : 0.65);
        const z = -1.1 + Math.cos(frac * Math.PI * 2) * 0.45;
        trunkPoints.push(new THREE.Vector3(x, y, z));
      }
      const trunkCurve = new THREE.CatmullRomCurve3(trunkPoints);
      const trunkGeo = new THREE.TubeGeometry(trunkCurve, 96, 0.055, 10, false);
      const trunkMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(isLight ? '#e11d74' : theme.secondaryHex),
        transparent: true,
        opacity: isLight ? 0.58 : 0.78,
      });
      scene.add(new THREE.Mesh(trunkGeo, trunkMat));
      disposables.push(trunkGeo, trunkMat);

      // 2. Branching Memory Nodes (Photos & Videos with GLSL Velocity-Bend Shader)
      const texLoader = new THREE.TextureLoader();
      const rimColor = new THREE.Color(isLight ? '#f472b6' : theme.primaryHex);

      interface NodeEntry {
        y: number;
        shaderMat: THREE.ShaderMaterial;
        ringMesh: THREE.Mesh;
        cardMesh: THREE.Mesh;
        index: number;
      }

      const nodes: NodeEntry[] = [];
      const clickableMeshes: THREE.Mesh[] = [];

      scenes.forEach((sc, idx) => {
        const y = -idx * spacingY;
        const side = idx % 2 === 0 ? -1 : 1;
        const cardX = isMobile ? side * 0.45 : side * 2.65;
        const cardZ = 0.2;

        const spineT = scenes.length <= 1 ? 0.5 : idx / (scenes.length - 1);
        const spinePoint = trunkCurve.getPoint(Math.min(1, Math.max(0, spineT)));
        spinePoint.y = y;

        const dotGeo = new THREE.SphereGeometry(0.16, 18, 18);
        const dotMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(isLight ? '#e11d74' : '#fff0d4'),
        });
        const nodeSphere = new THREE.Mesh(dotGeo, dotMat);
        nodeSphere.position.copy(spinePoint);
        scene.add(nodeSphere);
        disposables.push(dotGeo, dotMat);

        const ringGeo = new THREE.RingGeometry(0.24, 0.34, 28);
        const ringMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(isLight ? '#f472b6' : theme.primaryHex),
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.copy(spinePoint);
        scene.add(ringMesh);
        disposables.push(ringGeo, ringMat);

        const branchCurve = new THREE.QuadraticBezierCurve3(
          spinePoint.clone(),
          new THREE.Vector3((spinePoint.x + cardX) * 0.5, y + 0.35, -0.45),
          new THREE.Vector3(cardX - side * (isMobile ? 0.8 : 2.1), y, cardZ - 0.1)
        );
        const branchGeo = new THREE.TubeGeometry(branchCurve, 20, 0.024, 8, false);
        const branchMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(isLight ? '#ec4899' : theme.secondaryHex),
          transparent: true,
          opacity: isLight ? 0.45 : 0.62,
        });
        scene.add(new THREE.Mesh(branchGeo, branchMat));
        disposables.push(branchGeo, branchMat);

        let tex: THREE.Texture;
        if (sc.mediaType === 'video') {
          const video = document.createElement('video');
          video.src = sc.mediaUrl;
          video.crossOrigin = 'anonymous';
          video.loop = true;
          video.muted = true;
          video.playsInline = true;
          video.play().catch(() => {});
          hiddenVideos.push(video);
          tex = new THREE.VideoTexture(video);
          tex.colorSpace = THREE.SRGBColorSpace;
        } else {
          tex = texLoader.load(sc.mediaUrl);
          tex.colorSpace = THREE.SRGBColorSpace;
        }
        disposables.push(tex);

        const cardW = isMobile ? 4.6 : 5.2;
        const cardH = cardW * 0.72;
        const planeGeo = new THREE.PlaneGeometry(cardW, cardH, 28, 28);
        const shaderMat = new THREE.ShaderMaterial({
          vertexShader: MEMORY_VERTEX_SHADER,
          fragmentShader: MEMORY_FRAGMENT_SHADER,
          transparent: true,
          uniforms: {
            uTexture: { value: tex },
            uVelocity: { value: 0 },
            uTime: { value: 0 },
            uFocus: { value: idx === 0 ? 1 : 0.2 },
            uEnergy: { value: 0 },
            uRimColor: { value: rimColor },
          },
        });

        const cardMesh = new THREE.Mesh(planeGeo, shaderMat);
        cardMesh.position.set(cardX, y, cardZ);
        cardMesh.rotation.y = isMobile ? 0 : side * -0.14;
        cardMesh.userData = { sceneIndex: idx, mediaType: sc.mediaType };
        scene.add(cardMesh);
        clickableMeshes.push(cardMesh);
        disposables.push(planeGeo, shaderMat);

        nodes.push({ y, shaderMat, ringMesh, cardMesh, index: idx });
      });

      // 3. Ambient Floating Light Dust
      const pCount = isMobile ? 650 : 1400;
      const pPos = new Float32Array(pCount * 3);
      const pCol = new Float32Array(pCount * 3);
      const cA = new THREE.Color(isLight ? '#e11d74' : theme.primaryHex);
      const cB = new THREE.Color(isLight ? '#f472b6' : theme.secondaryHex);

      for (let i = 0; i < pCount; i++) {
        const i3 = i * 3;
        pPos[i3] = (Math.random() - 0.5) * 24;
        pPos[i3 + 1] = 6 - Math.random() * (totalHeight + 16);
        pPos[i3 + 2] = (Math.random() - 0.5) * 14 - 2;
        const mixC = cA.clone().lerp(cB, Math.random());
        pCol[i3] = mixC.r;
        pCol[i3 + 1] = mixC.g;
        pCol[i3 + 2] = mixC.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const pMat = new THREE.PointsMaterial({
        size: isLight ? 0.11 : 0.095,
        vertexColors: true,
        transparent: true,
        opacity: isLight ? 0.48 : 0.8,
        blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
        depthWrite: false,
      });
      const dust = new THREE.Points(pGeo, pMat);
      scene.add(dust);
      disposables.push(pGeo, pMat);

      const pointer = { x: 0, y: 0 };
      let isDragging = false;
      let lastDragY = 0;
      let dragDistance = 0;

      const onWheel = (e: WheelEvent) => {
        const delta = e.deltaY * 0.00055;
        targetScrollRef.current = Math.min(1.04, Math.max(0, targetScrollRef.current + delta));
      };

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        lastDragY = e.clientY;
        dragDistance = 0;
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointer.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
        if (isDragging) {
          const dy = lastDragY - e.clientY;
          dragDistance += Math.abs(dy);
          lastDragY = e.clientY;
          targetScrollRef.current = Math.min(
            1.04,
            Math.max(0, targetScrollRef.current + dy * 0.0014)
          );
        }
      };

      const onPointerUp = () => {
        isDragging = false;
      };

      const raycaster = new THREE.Raycaster();
      const onClick = (e: MouseEvent) => {
        if (dragDistance > 10) return;
        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(clickableMeshes);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.sceneIndex as number;
          const mType = hits[0].object.userData.mediaType as 'image' | 'video';
          if (scenes.length > 1) {
            targetScrollRef.current = idx / (scenes.length - 1);
          }
          if (mType === 'video') {
            onSelectVideoRef.current(idx);
          }
        }
      };

      container.addEventListener('wheel', onWheel, { passive: true });
      container.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', onPointerUp);
      container.addEventListener('click', onClick);

      const onResize = () => {
        if (!renderer || !container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();
      let lastReportedIndex = -1;
      let lastReportTime = 0;
      let smoothEnergy = 0;

      const animate = () => {
        rafId = window.requestAnimationFrame(animate);
        if (document.hidden || !renderer) return;

        const dt = Math.min(0.05, clock.getDelta());
        const elapsed = clock.getElapsedTime();

        if (autoDriftRef.current && !isDragging && scenes.length > 1) {
          const driftSpeed = 1 / Math.max(14, (scenes.length - 1) * 6.5);
          targetScrollRef.current = Math.min(1.03, targetScrollRef.current + driftSpeed * dt);
        }

        const prevScroll = currentScrollRef.current;
        currentScrollRef.current += (targetScrollRef.current - currentScrollRef.current) * 0.068;
        const velocity = (currentScrollRef.current - prevScroll) * 42;

        const clampedProgress = Math.min(1, Math.max(0, currentScrollRef.current));
        const cameraY = -clampedProgress * totalHeight;

        camera.position.y = cameraY + pointer.y * 0.35;
        camera.position.x += (pointer.x * 0.85 - camera.position.x) * 0.05;
        camera.lookAt(pointer.x * 0.25, cameraY - 0.15, 0);

        const rawEnergy = audioManager.getEnergyLevel();
        smoothEnergy += (rawEnergy - smoothEnergy) * 0.14;
        trunkMat.opacity = (isLight ? 0.5 : 0.72) + smoothEnergy * 0.28;

        let nearestIdx = 0;
        let nearestDist = Infinity;

        nodes.forEach((n) => {
          const dist = Math.abs(n.y - cameraY);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestIdx = n.index;
          }
          const focus = Math.max(0, 1 - dist / (spacingY * 0.92));
          n.shaderMat.uniforms.uVelocity.value = velocity;
          n.shaderMat.uniforms.uTime.value = elapsed;
          n.shaderMat.uniforms.uFocus.value = focus;
          n.shaderMat.uniforms.uEnergy.value = smoothEnergy;

          const scale = 0.9 + focus * 0.14;
          n.cardMesh.scale.set(scale, scale, 1);

          const pulse = 1 + focus * 0.45 + Math.sin(elapsed * 3 + n.index) * 0.1;
          n.ringMesh.scale.set(pulse, pulse, 1);
        });

        dust.rotation.y = elapsed * 0.015;

        const now = performance.now();
        if (nearestIdx !== lastReportedIndex || now - lastReportTime > 90) {
          lastReportedIndex = nearestIdx;
          lastReportTime = now;
          onProgressRef.current(clampedProgress, nearestIdx);
        }

        if (currentScrollRef.current >= 1.015 && !reachedEndNotifiedRef.current) {
          reachedEndNotifiedRef.current = true;
          onReachEndRef.current();
        }

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        window.cancelAnimationFrame(rafId);
        container.removeEventListener('wheel', onWheel);
        container.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        container.removeEventListener('click', onClick);
        window.removeEventListener('resize', onResize);
        hiddenVideos.forEach((v) => {
          v.pause();
          v.src = '';
        });
        disposables.forEach((d) => d.dispose());
        renderer?.dispose();
        if (renderer?.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      setFallbackMode(true);
      return undefined;
    }
  }, [gift.id, gift.scenes, isLight, theme.primaryHex, theme.secondaryHex]);

  if (fallbackMode) {
    const first = gift.scenes[0];
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        {first && (
          <img
            src={first.mediaUrl}
            alt={first.chapterTitle}
            className="max-h-[70dvh] rounded-2xl object-cover shadow-2xl"
          />
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
      aria-label="3D Chronological Memory Tree"
    />
  );
};
