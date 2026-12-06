import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function createPaperTexture(title: string, subtitle: string, tag: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fdfdfc';
  ctx.fillRect(0, 0, 512, 680);

  // Fine border
  ctx.strokeStyle = '#e5e7e2';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 676);

  // Header band
  ctx.fillStyle = '#f0f1ed';
  ctx.fillRect(28, 28, 456, 72);

  ctx.fillStyle = '#202321';
  ctx.font = 'bold 20px Inter, sans-serif';
  ctx.fillText(title, 44, 60);

  ctx.fillStyle = '#747a76';
  ctx.font = '14px monospace';
  ctx.fillText(subtitle, 44, 84);

  // Realistic document formatting lines
  ctx.fillStyle = '#e5e7e2';
  for (let y = 136; y < 520; y += 38) {
    ctx.fillRect(28, y, 260 + ((y * 19) % 180), 10);
    ctx.fillRect(28, y + 16, 160 + ((y * 11) % 140), 7);
  }

  // Subtle tag
  ctx.fillStyle = accent;
  ctx.fillRect(28, 575, 190, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(tag, 42, 601);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

interface DocEntity {
  group: THREE.Group;
  frontPage: THREE.Mesh;
  backPage: THREE.Mesh;
  layer: 'bg' | 'mid' | 'fg';
  speedX: number;
  speedY: number;
  rotSpeedY: number;
  rotSpeedX: number;
  phase: number;
  baseY: number;
  baseZ: number;
  flipping: boolean;
}

export const Hero3DCanvas: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglSupported(false);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 10.5);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dirLight = new THREE.DirectionalLight(0xf8f8f5, 0.7);
    dirLight.position.set(5, 8, 6);
    scene.add(dirLight);

    const docSpecs = [
      { title: 'INSTITUTIONAL CERT', sub: 'REF: INST-2026-01', tag: 'VERIFIED', accent: '#7889A8', layer: 'fg' as const, x: -4.2, y: 0.6, z: 2.2 },
      { title: 'AFFILIATION RECORD', sub: 'SCOPE: PROGRAMME', tag: 'SUPPORTED', accent: '#5c7c66', layer: 'fg' as const, x: 4.3, y: -0.5, z: 2.0 },
      { title: 'FACULTY ROSTER', sub: 'COUNT: 24 MEMBERS', tag: 'CONSISTENT', accent: '#7889A8', layer: 'mid' as const, x: -2.8, y: -1.8, z: -0.5 },
      { title: 'INFRASTRUCTURE PLAN', sub: 'CAMPUS: MAIN SITE', tag: 'EXTRACTED', accent: '#8b94b8', layer: 'mid' as const, x: 2.9, y: 1.9, z: -0.8 },
      { title: 'APPLICATION FORM', sub: 'CYCLE: 2026-27', tag: 'INTAKE: 120', accent: '#747A76', layer: 'bg' as const, x: -5.2, y: 2.2, z: -3.5 },
      { title: 'EVIDENCE SHEET', sub: 'BUILDING: BLOCK B', tag: 'OUT-OF-SCOPE', accent: '#9a7b6e', layer: 'bg' as const, x: 5.0, y: -2.1, z: -3.2 },
      { title: 'FIRE SAFETY NOC', sub: 'VALID: 2026-2027', tag: 'SCOPED', accent: '#5c7c66', layer: 'mid' as const, x: 0.2, y: 2.6, z: -1.8 },
      { title: 'BASELINE SNAPSHOT', sub: 'PRIOR: 2025-26', tag: 'ARCHIVED', accent: '#A5AFC4', layer: 'bg' as const, x: -0.6, y: -2.6, z: -3.8 },
    ];

    const entities: DocEntity[] = [];
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7e2, roughness: 0.7 });

    docSpecs.forEach((spec, idx) => {
      const scale = spec.layer === 'fg' ? 1.15 : spec.layer === 'mid' ? 0.88 : 0.65;
      const opacity = spec.layer === 'fg' ? 0.96 : spec.layer === 'mid' ? 0.82 : 0.55;

      const geo = new THREE.BoxGeometry(1.6 * scale, 2.15 * scale, 0.035 * scale);
      const tex = createPaperTexture(spec.title, spec.sub, spec.tag, spec.accent);
      const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, transparent: true, opacity });
      const backMat = new THREE.MeshStandardMaterial({ color: 0xf8f8f5, roughness: 0.6, transparent: true, opacity });
      const mats = [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat];

      const frontPage = new THREE.Mesh(geo, mats);
      const backPage = new THREE.Mesh(geo, [edgeMat, edgeMat, edgeMat, edgeMat, backMat, backMat]);
      backPage.position.z = -0.04 * scale;

      const group = new THREE.Group();
      group.add(frontPage);
      group.add(backPage);
      group.position.set(spec.x, spec.y, spec.z);

      scene.add(group);
      entities.push({
        group,
        frontPage,
        backPage,
        layer: spec.layer,
        speedX: (idx % 2 === 0 ? 1 : -1) * (0.0022 + (idx % 3) * 0.0012),
        speedY: (idx % 3 === 0 ? 1 : -1) * (0.001 + (idx % 2) * 0.0008),
        rotSpeedY: (idx % 2 === 0 ? 1 : -1) * (0.003 + (idx % 4) * 0.0015),
        rotSpeedX: 0.0012 * (idx % 2 === 0 ? 1 : -1),
        phase: idx * 1.1,
        baseY: spec.y,
        baseZ: spec.z,
        flipping: idx % 3 === 0,
      });
    });

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let t = 0;
    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!isVisible) return;

      if (!prefersReduced) {
        t += 0.016;
        entities.forEach((ent) => {
          // Continuous horizontal & vertical drift with wrap-around
          ent.group.position.x += ent.speedX;
          if (ent.group.position.x > 7.5) ent.group.position.x = -7.5;
          if (ent.group.position.x < -7.5) ent.group.position.x = 7.5;

          ent.group.position.y = ent.baseY + Math.sin(t * 0.7 + ent.phase) * 0.55;
          ent.group.position.z = ent.baseZ + Math.cos(t * 0.5 + ent.phase) * 0.4;

          // Continuous 3D rotation & occasional page separation
          ent.group.rotation.y += ent.rotSpeedY;
          ent.group.rotation.x = Math.sin(t * 0.6 + ent.phase) * (ent.flipping ? 0.35 : 0.14);

          const pageSplit = (Math.sin(t * 0.9 + ent.phase) + 1) * 0.12;
          ent.frontPage.position.z = pageSplit;
          ent.backPage.position.z = -pageSplit;
        });
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!webglSupported) {
    return (
      <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
        <div className="w-96 h-96 border border-[#E5E7E2] rounded-3xl bg-white" />
      </div>
    );
  }

  return <div ref={mountRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />;
};
