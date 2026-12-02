import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { GiftRecord } from '../types/gift';
import { THEMES } from '../themes/themeRegistry';
import { useAppearance } from '../context/AppearanceContext';
import { audioManager } from '../lib/audioManager';

interface SpatialStory3DProps {
  gift: GiftRecord;
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onWheelNavigate: (dir: 1 | -1) => void;
}

/**
 * True 3D Spatial Memory Corridor (Three.js + GSAP Camera Flight + Audio-Reactive Glow)
 * Used by Love, Birthday, Family, Gratitude, and Graduation themes.
 */
export const SpatialStory3D: React.FC<SpatialStory3DProps> = ({
  gift,
  activeIndex,
  onSelectIndex,
  onWheelNavigate,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const { mode } = useAppearance();
  const isLight = mode === 'light';
  const theme = THEMES[gift.themeId] ?? THEMES.love;

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const frameAnchorsRef = useRef<
    { camPos: THREE.Vector3; lookAt: THREE.Vector3; mesh: THREE.Mesh }[]
  >([]);
  const wheelLockRef = useRef(0);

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

      const scene = new THREE.Scene();
      const fogColor = new THREE.Color(isLight ? '#ffe9f0' : '#0b0812');
      scene.fog = new THREE.FogExp2(fogColor, isLight ? 0.022 : 0.028);

      const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 180);
      cameraRef.current = camera;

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

      const ambient = new THREE.AmbientLight(0xffffff, isLight ? 1.15 : 0.85);
      scene.add(ambient);

      const keyLight = new THREE.PointLight(
        new THREE.Color(isLight ? '#f472b6' : theme.primaryHex),
        2.4,
        60
      );
      keyLight.position.set(6, 8, 8);
      scene.add(keyLight);

      const scenes = gift.scenes;
      const spacingZ = 15;
      const curvePoints: THREE.Vector3[] = [];
      const anchors: { camPos: THREE.Vector3; lookAt: THREE.Vector3; mesh: THREE.Mesh }[] = [];
      const clickableMeshes: THREE.Mesh[] = [];
      const reactiveHalos: THREE.MeshBasicMaterial[] = [];
      let ribbonMatRef: THREE.MeshBasicMaterial | null = null;

      const texLoader = new THREE.TextureLoader();

      scenes.forEach((sc, idx) => {
        const z = -idx * spacingZ;
        const x = idx % 2 === 0 ? -2.2 : 2.2;
        const y = Math.sin(idx * 1.1) * 0.9;
        curvePoints.push(new THREE.Vector3(x * 0.55, y - 2.35, z));

        const group = new THREE.Group();
        group.position.set(x, y, z);
        group.rotation.y = idx % 2 === 0 ? 0.22 : -0.22;

        const frameGeo = new THREE.BoxGeometry(6.6, 4.95, 0.22);
        const frameMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(isLight ? '#f5b7c8' : '#e6c293'),
          metalness: 0.65,
          roughness: 0.28,
          emissive: new THREE.Color(isLight ? '#f472b6' : theme.primaryHex),
          emissiveIntensity: isLight ? 0.14 : 0.2,
        });
        group.add(new THREE.Mesh(frameGeo, frameMat));
        disposables.push(frameGeo, frameMat);

        const haloGeo = new THREE.PlaneGeometry(7.8, 6.1);
        const haloMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(isLight ? '#f472b6' : theme.primaryHex),
          transparent: true,
          opacity: isLight ? 0.16 : 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const haloMesh = new THREE.Mesh(haloGeo, haloMat);
        haloMesh.position.z = -0.18;
        group.add(haloMesh);
        reactiveHalos.push(haloMat);
        disposables.push(haloGeo, haloMat);

        let mediaTexture: THREE.Texture;
        if (sc.mediaType === 'video') {
          const video = document.createElement('video');
          video.src = sc.mediaUrl;
          video.crossOrigin = 'anonymous';
          video.loop = true;
          video.muted = true;
          video.playsInline = true;
          video.play().catch(() => {});
          hiddenVideos.push(video);
          mediaTexture = new THREE.VideoTexture(video);
          mediaTexture.colorSpace = THREE.SRGBColorSpace;
        } else {
          mediaTexture = texLoader.load(sc.mediaUrl);
          mediaTexture.colorSpace = THREE.SRGBColorSpace;
        }
        disposables.push(mediaTexture);

        const mediaGeo = new THREE.PlaneGeometry(6.2, 4.55);
        const mediaMat = new THREE.MeshBasicMaterial({ map: mediaTexture });
        const mediaMesh = new THREE.Mesh(mediaGeo, mediaMat);
        mediaMesh.position.z = 0.13;
        mediaMesh.userData = { sceneIndex: idx };
        group.add(mediaMesh);
        clickableMeshes.push(mediaMesh);
        disposables.push(mediaGeo, mediaMat);

        const ringGeo = new THREE.RingGeometry(1.1, 1.45, 36);
        const ringMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(isLight ? '#e11d74' : theme.secondaryHex),
          transparent: true,
          opacity: isLight ? 0.32 : 0.4,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, -3.1, 0);
        group.add(ring);
        disposables.push(ringGeo, ringMat);

        scene.add(group);

        const normal = new THREE.Vector3(0, 0, 1).applyEuler(group.rotation);
        const camDistance = width < 768 ? 10.6 : 8.4;
        const camPos = new THREE.Vector3(x, y + 0.15, z).addScaledVector(normal, camDistance);
        const lookAt = new THREE.Vector3(x, y - 0.15, z);
        anchors.push({ camPos, lookAt, mesh: mediaMesh });
      });

      frameAnchorsRef.current = anchors;

      if (curvePoints.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(curvePoints);
        const tubeGeo = new THREE.TubeGeometry(curve, Math.max(48, curvePoints.length * 24), 0.08, 12, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(isLight ? '#e11d74' : theme.secondaryHex),
          transparent: true,
          opacity: isLight ? 0.52 : 0.72,
        });
        scene.add(new THREE.Mesh(tubeGeo, tubeMat));
        ribbonMatRef = tubeMat;
        disposables.push(tubeGeo, tubeMat);
      }

      const depthSpan = Math.max(35, scenes.length * spacingZ + 30);
      const particleCount = width < 768 ? 900 : 2000;
      const pPositions = new Float32Array(particleCount * 3);
      const pColors = new Float32Array(particleCount * 3);
      const c1 = new THREE.Color(isLight ? '#e11d74' : theme.primaryHex);
      const c2 = new THREE.Color(isLight ? '#f472b6' : theme.secondaryHex);

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        pPositions[i3] = (Math.random() - 0.5) * 34;
        pPositions[i3 + 1] = (Math.random() - 0.5) * 20;
        pPositions[i3 + 2] = 12 - Math.random() * depthSpan;
        const col = c1.clone().lerp(c2, Math.random());
        pColors[i3] = col.r;
        pColors[i3 + 1] = col.g;
        pColors[i3 + 2] = col.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
      const pMat = new THREE.PointsMaterial({
        size: isLight ? 0.13 : 0.11,
        vertexColors: true,
        transparent: true,
        opacity: isLight ? 0.55 : 0.85,
        blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
        depthWrite: false,
      });
      const stars = new THREE.Points(pGeo, pMat);
      scene.add(stars);
      disposables.push(pGeo, pMat);

      const firstAnchor = anchors[Math.min(activeIndex, anchors.length - 1)];
      if (firstAnchor) {
        camera.position.copy(firstAnchor.camPos);
        lookTargetRef.current.copy(firstAnchor.lookAt);
        camera.lookAt(lookTargetRef.current);
      }

      const pointer = { x: 0, y: 0 };
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointer.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
      };

      const raycaster = new THREE.Raycaster();
      const onClick = (e: MouseEvent) => {
        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(clickableMeshes);
        if (hits.length > 0) {
          const hitIdx = hits[0].object.userData.sceneIndex;
          if (typeof hitIdx === 'number') onSelectIndex(hitIdx);
        }
      };

      const onWheel = (e: WheelEvent) => {
        if (Math.abs(e.deltaY) < 18) return;
        const now = performance.now();
        if (now - wheelLockRef.current < 650) return;
        wheelLockRef.current = now;
        onWheelNavigate(e.deltaY > 0 ? 1 : -1);
      };

      container.addEventListener('pointermove', onPointerMove, { passive: true });
      container.addEventListener('click', onClick);
      container.addEventListener('wheel', onWheel, { passive: true });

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
      let smoothEnergy = 0;
      const animate = () => {
        rafId = window.requestAnimationFrame(animate);
        if (document.hidden) return;
        const t = clock.getElapsedTime();

        const rawEnergy = audioManager.getEnergyLevel();
        smoothEnergy += (rawEnergy - smoothEnergy) * 0.14;
        const baseHalo = isLight ? 0.16 : 0.22;
        reactiveHalos.forEach((mat, i) => {
          mat.opacity = baseHalo + smoothEnergy * 0.32 + Math.sin(t * 2.2 + i) * 0.04;
        });
        if (ribbonMatRef) {
          ribbonMatRef.opacity = (isLight ? 0.48 : 0.65) + smoothEnergy * 0.35;
        }
        keyLight.intensity = 2.2 + smoothEnergy * 1.8;

        stars.rotation.z = t * 0.015;
        keyLight.position.z = camera.position.z + 4;

        const targetLook = lookTargetRef.current.clone();
        targetLook.x += pointer.x * 0.65;
        targetLook.y += pointer.y * 0.42;
        camera.lookAt(targetLook);

        renderer?.render(scene, camera);
      };
      animate();

      return () => {
        window.cancelAnimationFrame(rafId);
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('click', onClick);
        container.removeEventListener('wheel', onWheel);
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

  useEffect(() => {
    const camera = cameraRef.current;
    const anchor = frameAnchorsRef.current[activeIndex];
    if (!camera || !anchor) return;

    const tl = gsap.timeline();
    tl.to(
      camera.position,
      {
        x: anchor.camPos.x,
        y: anchor.camPos.y,
        z: anchor.camPos.z,
        duration: 1.45,
        ease: 'power3.inOut',
      },
      0
    ).to(
      lookTargetRef.current,
      {
        x: anchor.lookAt.x,
        y: anchor.lookAt.y,
        z: anchor.lookAt.z,
        duration: 1.45,
        ease: 'power3.inOut',
      },
      0
    );

    return () => {
      tl.kill();
    };
  }, [activeIndex]);

  if (fallbackMode) {
    const activeScene = gift.scenes[activeIndex];
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        {activeScene && (
          <img
            src={activeScene.mediaUrl}
            alt={activeScene.chapterTitle}
            className="max-h-[70dvh] rounded-2xl object-cover shadow-2xl"
          />
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="3D Spatial Memory Gallery"
    />
  );
};
