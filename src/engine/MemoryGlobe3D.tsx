import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { StoryScene } from '../types/gift';
import { useAppearance } from '../context/AppearanceContext';

interface MemoryGlobe3DProps {
  scenes: StoryScene[];
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
}

const GLOBE_RADIUS = 3.2;

function latLngToVec3(lat: number, lng: number, radius = GLOBE_RADIUS): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/**
 * Interactive 3D Love Globe (Three.js + GSAP Spherical Rotation)
 * Places glowing pins at real geographic coordinates and links them with luminous 3D flight arcs.
 */
export const MemoryGlobe3D: React.FC<MemoryGlobe3DProps> = ({
  scenes,
  activeIndex,
  onSelectIndex,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const globeGroupRef = useRef<THREE.Group | null>(null);
  const { mode } = useAppearance();
  const isLight = mode === 'light';

  const normalizedPins = scenes.map((sc, idx) => ({
    lat: sc.lat ?? 21.0285 - idx * 4.5,
    lng: sc.lng ?? 105.8542 + idx * 14,
    index: idx,
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;
    const disposables: { dispose: () => void }[] = [];

    try {
      const width = container.clientWidth || window.innerWidth || 960;
      const height = container.clientHeight || window.innerHeight || 640;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
      camera.position.set(0, 0.4, width < 768 ? 10.6 : 8.8);

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const globeGroup = new THREE.Group();
      globeGroupRef.current = globeGroup;
      scene.add(globeGroup);

      // Core dark/blush translucent sphere
      const sphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 48, 48);
      const sphereMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(isLight ? '#ffdce8' : '#0f1b38'),
        transparent: true,
        opacity: isLight ? 0.65 : 0.78,
      });
      globeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));
      disposables.push(sphereGeo, sphereMat);

      // Delicate lat/lng glowing wireframe grid
      const wireGeo = new THREE.SphereGeometry(GLOBE_RADIUS + 0.02, 28, 20);
      const wireMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(isLight ? '#db2777' : '#38bdf8'),
        wireframe: true,
        transparent: true,
        opacity: isLight ? 0.22 : 0.24,
      });
      globeGroup.add(new THREE.Mesh(wireGeo, wireMat));
      disposables.push(wireGeo, wireMat);

      // Atmospheric halo shell
      const haloGeo = new THREE.SphereGeometry(GLOBE_RADIUS + 0.22, 32, 32);
      const haloMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(isLight ? '#f472b6' : '#38bdf8'),
        transparent: true,
        opacity: isLight ? 0.12 : 0.14,
        side: THREE.BackSide,
      });
      globeGroup.add(new THREE.Mesh(haloGeo, haloMat));
      disposables.push(haloGeo, haloMat);

      // Memory Pins & Luminous 3D Arcs
      const pinVecs: THREE.Vector3[] = [];
      const clickablePins: THREE.Mesh[] = [];

      normalizedPins.forEach((p, idx) => {
        const pos = latLngToVec3(p.lat, p.lng, GLOBE_RADIUS + 0.06);
        pinVecs.push(pos);

        const pinGeo = new THREE.SphereGeometry(idx === activeIndex ? 0.15 : 0.11, 16, 16);
        const pinMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(idx === activeIndex ? '#fbbf24' : '#f472b6'),
        });
        const pinMesh = new THREE.Mesh(pinGeo, pinMat);
        pinMesh.position.copy(pos);
        pinMesh.userData = { pinIndex: idx };
        globeGroup.add(pinMesh);
        clickablePins.push(pinMesh);
        disposables.push(pinGeo, pinMat);

        // Beacon ring
        const ringGeo = new THREE.RingGeometry(0.16, 0.24, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(isLight ? '#e11d74' : '#fde68a'),
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(pos.clone().multiplyScalar(1.01));
        ring.lookAt(pos.clone().multiplyScalar(2));
        globeGroup.add(ring);
        disposables.push(ringGeo, ringMat);
      });

      // Luminous Flight Arcs connecting consecutive pins
      for (let i = 0; i < pinVecs.length - 1; i++) {
        const a = pinVecs[i];
        const b = pinVecs[i + 1];
        const mid = a
          .clone()
          .add(b)
          .multiplyScalar(0.5)
          .normalize()
          .multiplyScalar(GLOBE_RADIUS + Math.min(1.6, a.distanceTo(b) * 0.36));

        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        const arcGeo = new THREE.TubeGeometry(curve, 44, 0.032, 8, false);
        const arcMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(isLight ? '#e11d74' : '#f472b6'),
          transparent: true,
          opacity: 0.85,
        });
        globeGroup.add(new THREE.Mesh(arcGeo, arcMat));
        disposables.push(arcGeo, arcMat);
      }

      // Outer starfield
      const sCount = 900;
      const sPos = new Float32Array(sCount * 3);
      for (let i = 0; i < sCount; i++) {
        const r = 10 + Math.random() * 18;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        sPos[i * 3 + 1] = r * Math.cos(phi);
        sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      const sMat = new THREE.PointsMaterial({
        size: 0.08,
        color: isLight ? '#db2777' : '#e0f2fe',
        transparent: true,
        opacity: isLight ? 0.38 : 0.7,
      });
      const starPoints = new THREE.Points(sGeo, sMat);
      scene.add(starPoints);
      disposables.push(sGeo, sMat);

      // Drag to rotate globe freely
      let dragging = false;
      let prevX = 0;
      let prevY = 0;
      let dragDist = 0;
      const onDown = (e: PointerEvent) => {
        dragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
        dragDist = 0;
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        dragDist += Math.abs(dx) + Math.abs(dy);
        prevX = e.clientX;
        prevY = e.clientY;
        globeGroup.rotation.y += dx * 0.006;
        globeGroup.rotation.x = Math.max(-1.1, Math.min(1.1, globeGroup.rotation.x + dy * 0.006));
      };
      const onUp = () => {
        dragging = false;
      };

      const raycaster = new THREE.Raycaster();
      const onClick = (e: MouseEvent) => {
        if (dragDist > 8) return;
        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(clickablePins);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.pinIndex;
          if (typeof idx === 'number') onSelectIndex(idx);
        }
      };

      container.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp);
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

      const animate = () => {
        rafId = window.requestAnimationFrame(animate);
        if (document.hidden || !renderer) return;
        starPoints.rotation.y += 0.0005;
        if (!dragging) {
          globeGroup.rotation.y += 0.0012;
        }
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        window.cancelAnimationFrame(rafId);
        container.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        container.removeEventListener('click', onClick);
        window.removeEventListener('resize', onResize);
        disposables.forEach((d) => d.dispose());
        renderer?.dispose();
        if (renderer?.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      setFallback(true);
      return undefined;
    }
  }, [scenes, isLight, activeIndex]);

  // Smooth GSAP globe rotation to face the active city pin toward the camera
  useEffect(() => {
    const group = globeGroupRef.current;
    const target = normalizedPins[activeIndex];
    if (!group || !target) return;
    const targetRotY = -(target.lng + 90) * (Math.PI / 180);
    const targetRotX = target.lat * (Math.PI / 180) * 0.72;
    const tween = gsap.to(group.rotation, {
      y: targetRotY,
      x: targetRotX,
      duration: 1.35,
      ease: 'power3.inOut',
    });
    return () => {
      tween.kill();
    };
  }, [activeIndex]);

  if (fallback) {
    return (
      <div className="flex h-full w-full items-center justify-center text-xs text-amber-200">
        🌍 3D Globe Ready
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
      aria-label="3D Love Globe Map"
    />
  );
};
