import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Compass, Play, Pause, X, ArrowRight, Sparkles } from 'lucide-react';

const EXHIBITS = [
  {
    id: 'identidad',
    title: 'El Ojo Guardián',
    tag: 'Identidad & Simbolismo',
    image: '/assets/logo/VERSE LOGO FONDO.webp',
    accent: '#1ECFF8',
    side: -1,
    z: -10,
    desc: 'El origen visual de VERSE Estudio. Una síntesis entre la cosmovisión andina y el diseño contemporáneo que observa, protege y proyecta historias con propósito.',
    ctaLabel: 'Explorar el Estudio',
    ctaView: 'estudio'
  },
  {
    id: 'kusillo',
    title: 'Kusillo: Espíritu Andino',
    tag: 'Fotografía & Folklore',
    image: '/assets/portfolio/Kusillo -107.webp',
    accent: '#ed622e',
    side: 1,
    z: -18,
    desc: 'Documentación visual de la danza y simbolismo del Kusillo. Contraste dramático y narrativa viva desde el corazón de los Andes.',
    ctaLabel: 'Ver Experiencias',
    ctaView: 'experiencias'
  },
  {
    id: 'noche-museos',
    title: 'Noche de Museos',
    tag: 'Exhibición Inmersiva',
    image: '/assets/noche-de-museos/Noche de Museos-68.webp',
    accent: '#ffd213',
    side: -1,
    z: -26,
    desc: 'Instalaciones donde la fotografía, la música étnica experimental y la bioluminiscencia convergen para despertar los sentidos.',
    ctaLabel: 'Vivir Experiencias',
    ctaView: 'experiencias'
  },
  {
    id: 'cotapata',
    title: 'Cotapata: Tierra Sagrada',
    tag: 'Documental & Naturaleza',
    image: '/assets/portfolio/Cotapata -09.webp',
    accent: '#1ECFF8',
    side: 1,
    z: -34,
    desc: 'Exploración cinematográfica entre la niebla y las montañas bolivianas, capturando la conexión profunda entre territorio y memoria.',
    ctaLabel: 'Conocer el Estudio',
    ctaView: 'estudio'
  },
  {
    id: 'busca-la-luz',
    title: 'Busca la Luz',
    tag: 'Dirección Cinematográfica',
    image: '/assets/portfolio/Busca la Luz.webp',
    accent: '#ffd213',
    side: -1,
    z: -42,
    desc: 'Psicología del color, luz dorada y composición estratégica diseñada para transformar identidades en relatos que trascienden.',
    ctaLabel: 'Ver Estudio',
    ctaView: 'estudio'
  },
  {
    id: 'ses-dajornix',
    title: 'Ses. Dajornix',
    tag: 'Cultura & Performance',
    image: '/assets/portfolio/Ses.Dajornix-38.webp',
    accent: '#8723A1',
    side: 1,
    z: -50,
    desc: 'Colaboraciones escénicas y sesiones audiovisuales junto a músicos alternativos y artistas visuales emergentes.',
    ctaLabel: 'Ver Experiencias',
    ctaView: 'experiencias'
  },
  {
    id: 'portal-ancestral',
    title: 'El Relato del Tiempo',
    tag: 'Arte Contemporáneo',
    image: '/assets/noche-de-museos/Noche de Museos-71.webp',
    accent: '#1ECFF8',
    side: -1,
    z: -58,
    desc: 'Una ventana hacia la memoria colectiva: piezas que desafían la cultura del olvido a través de la imagen y el sonido.',
    ctaLabel: 'Explorar Tienda',
    ctaView: 'tienda'
  },
  {
    id: 'monolito',
    title: 'Monolito Art Toy',
    tag: 'Edición Limitada · Tienda',
    image: '/assets/noche-de-museos/Noche de Museos-70.webp',
    accent: '#ed622e',
    side: 1,
    z: -66,
    desc: 'Pieza coleccionable inspirada en la geometría sagrada de Tiwanaku. Pintada a mano y numerada por artesanos locales.',
    ctaLabel: 'Ir a la Tienda',
    ctaView: 'tienda'
  }
];

const Z_MAX = 4;
const Z_MIN = -74;

export default function Corredor3DView({ setView }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);

  const stateRef = useRef({
    targetZ: 2,
    currentZ: 2,
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
    autoTour: false,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    moved: false,
    keys: new Set()
  });

  const [depthPct, setDepthPct] = useState(0);
  const [autoTour, setAutoTour] = useState(false);
  const [activeStation, setActiveStation] = useState(0);
  const [selectedExhibit, setSelectedExhibit] = useState(null);

  const focusExhibit = useCallback((idx) => {
    const item = EXHIBITS[idx];
    if (!item) return;
    stateRef.current.autoTour = false;
    setAutoTour(false);
    stateRef.current.targetZ = Math.min(Z_MAX, Math.max(Z_MIN, item.z + 4.8));
    stateRef.current.targetYaw = item.side * -0.46;
    stateRef.current.targetPitch = 0.03;
    setActiveStation(idx + 1);
    setSelectedExhibit(item);
  }, []);

  const jumpToStart = useCallback(() => {
    stateRef.current.autoTour = false;
    setAutoTour(false);
    stateRef.current.targetZ = 2;
    stateRef.current.targetYaw = 0;
    stateRef.current.targetPitch = 0;
    setActiveStation(0);
    setSelectedExhibit(null);
  }, []);

  const jumpToMonolith = useCallback(() => {
    stateRef.current.autoTour = false;
    setAutoTour(false);
    stateRef.current.targetZ = Z_MIN + 3;
    stateRef.current.targetYaw = 0;
    stateRef.current.targetPitch = 0.05;
    setActiveStation(EXHIBITS.length + 1);
    setSelectedExhibit(null);
  }, []);

  const toggleAutoTour = useCallback(() => {
    setAutoTour((prev) => {
      const next = !prev;
      stateRef.current.autoTour = next;
      if (next) setSelectedExhibit(null);
      return next;
    });
  }, []);

  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#010c30');
    scene.fog = new THREE.FogExp2('#010c30', 0.02);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 150);
    camera.position.set(0, 1.75, stateRef.current.currentZ);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const raycaster = new THREE.Raycaster();
    const interactiveMeshes = [];
    const loadedTextures = [];

    // Iluminación
    scene.add(new THREE.AmbientLight('#8fb8ff', 0.8));

    const cyanLight = new THREE.PointLight('#1ECFF8', 2.4, 50);
    cyanLight.position.set(0, 4.5, -18);
    scene.add(cyanLight);

    const orangeLight = new THREE.PointLight('#ed622e', 2.2, 50);
    orangeLight.position.set(0, 4.5, -46);
    scene.add(orangeLight);

    const goldLight = new THREE.PointLight('#ffd213', 3.0, 40);
    goldLight.position.set(0, 3.8, -76);
    scene.add(goldLight);

    // Piso y cuadrícula
    const floorGeo = new THREE.PlaneGeometry(16, 100);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#021247', roughness: 0.35, metalness: 0.65 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -38);
    scene.add(floor);

    const grid = new THREE.GridHelper(100, 50, '#1ECFF8', '#1d368a');
    grid.position.set(0, 0.01, -38);
    scene.add(grid);

    const pathGeo = new THREE.PlaneGeometry(1.8, 86);
    const pathMat = new THREE.MeshBasicMaterial({ color: '#1ECFF8', transparent: true, opacity: 0.12 });
    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    pathMesh.rotation.x = -Math.PI / 2;
    pathMesh.position.set(0, 0.02, -38);
    scene.add(pathMesh);

    // Arcos geométricos
    const archColors = ['#1ECFF8', '#8723A1', '#ed622e', '#ffd213'];
    const pillarGeo = new THREE.BoxGeometry(0.18, 5.2, 0.18);
    const topGeo = new THREE.BoxGeometry(10.58, 0.18, 0.18);

    for (let i = 0; i < 14; i++) {
      const zPos = -4 - i * 5.5;
      const color = archColors[i % archColors.length];
      const archGroup = new THREE.Group();
      archGroup.position.set(0, 0, zPos);

      const pillarMat = new THREE.MeshStandardMaterial({
        color: '#061a5c',
        emissive: color,
        emissiveIntensity: 0.55,
        roughness: 0.3
      });

      const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
      leftPillar.position.set(-5.2, 2.6, 0);
      archGroup.add(leftPillar);

      const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
      rightPillar.position.set(5.2, 2.6, 0);
      archGroup.add(rightPillar);

      const topBeam = new THREE.Mesh(topGeo, pillarMat);
      topBeam.position.set(0, 5.2, 0);
      archGroup.add(topBeam);

      scene.add(archGroup);
    }

    // Obras WebP interactivas
    const textureLoader = new THREE.TextureLoader();
    const frameGeo = new THREE.BoxGeometry(3.5, 2.3, 0.14);
    const artGeo = new THREE.PlaneGeometry(3.2, 2.0);

    EXHIBITS.forEach((exhibit, idx) => {
      const group = new THREE.Group();
      group.position.set(exhibit.side * 4.4, 2.25, exhibit.z);
      group.rotation.y = -exhibit.side * (Math.PI / 2 - 0.18);

      const frameMat = new THREE.MeshStandardMaterial({
        color: '#031242',
        emissive: exhibit.accent,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.7
      });
      group.add(new THREE.Mesh(frameGeo, frameMat));

      const tex = textureLoader.load(encodeURI(exhibit.image));
      tex.colorSpace = THREE.SRGBColorSpace;
      loadedTextures.push(tex);

      const artMat = new THREE.MeshBasicMaterial({ map: tex });
      const artMesh = new THREE.Mesh(artGeo, artMat);
      artMesh.position.z = 0.08;
      artMesh.userData = { exhibitIndex: idx };
      group.add(artMesh);

      interactiveMeshes.push(artMesh);
      scene.add(group);
    });

    // Monolito y Portal al final del corredor
    const monolithGroup = new THREE.Group();
    monolithGroup.position.set(0, 0, -78);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.9, 0.6, 8),
      new THREE.MeshStandardMaterial({ color: '#041247', emissive: '#8723A1', emissiveIntensity: 0.35, metalness: 0.8, roughness: 0.2 })
    );
    pedestal.position.y = 0.3;
    monolithGroup.add(pedestal);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({ color: '#ffd213', emissive: '#ed622e', emissiveIntensity: 0.65, metalness: 0.5, roughness: 0.15 })
    );
    crystal.position.y = 2.25;
    crystal.scale.set(0.75, 1.45, 0.75);
    monolithGroup.add(crystal);

    const portalRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.7, 0.06, 16, 64),
      new THREE.MeshBasicMaterial({ color: '#1ECFF8' })
    );
    portalRing.position.y = 2.4;
    monolithGroup.add(portalRing);

    scene.add(monolithGroup);

    // Partículas cósmicas
    const particleCount = 460;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = Math.random() * 5.5 + 0.2;
      positions[i * 3 + 2] = Math.random() * -82 + 5;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ color: '#1ECFF8', size: 0.08, transparent: true, opacity: 0.7 })
    );
    scene.add(particles);

    // Eventos
    const onWheel = (e) => {
      e.preventDefault();
      stateRef.current.autoTour = false;
      setAutoTour(false);
      stateRef.current.targetZ = Math.min(Z_MAX, Math.max(Z_MIN, stateRef.current.targetZ - e.deltaY * 0.012));
    };

    const onPointerDown = (e) => {
      stateRef.current.isDragging = true;
      stateRef.current.moved = false;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (!stateRef.current.isDragging) return;
      const dx = e.clientX - stateRef.current.lastX;
      const dy = e.clientY - stateRef.current.lastY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) stateRef.current.moved = true;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
      stateRef.current.targetYaw = Math.max(-0.85, Math.min(0.85, stateRef.current.targetYaw - dx * 0.0035));
      stateRef.current.targetPitch = Math.max(-0.35, Math.min(0.45, stateRef.current.targetPitch - dy * 0.003));
    };

    const onPointerUp = (e) => {
      if (stateRef.current.isDragging && !stateRef.current.moved) {
        const rect = canvas.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes);
        if (hits.length > 0) {
          focusExhibit(hits[0].object.userData.exhibitIndex);
        }
      }
      stateRef.current.isDragging = false;
    };

    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'w', 'W', 's', 'S'].includes(e.key)) {
        stateRef.current.keys.add(e.key.toLowerCase());
        stateRef.current.autoTour = false;
        setAutoTour(false);
      }
    };

    const onKeyUp = (e) => {
      stateRef.current.keys.delete(e.key.toLowerCase());
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    let animId = null;
    let lastReportedPct = -1;

    const animate = (time) => {
      animId = requestAnimationFrame(animate);
      const s = stateRef.current;

      if (s.keys.has('arrowup') || s.keys.has('w')) {
        s.targetZ = Math.max(Z_MIN, s.targetZ - 0.18);
      }
      if (s.keys.has('arrowdown') || s.keys.has('s')) {
        s.targetZ = Math.min(Z_MAX, s.targetZ + 0.18);
      }

      if (s.autoTour) {
        s.targetZ -= 0.045;
        if (s.targetZ <= Z_MIN + 1) s.targetZ = Z_MAX;
        s.targetYaw = Math.sin(time * 0.0005) * 0.22;
        s.targetPitch = 0.02;
      }

      s.currentZ += (s.targetZ - s.currentZ) * 0.08;
      s.currentYaw += (s.targetYaw - s.currentYaw) * 0.08;
      s.currentPitch += (s.targetPitch - s.currentPitch) * 0.08;

      camera.position.z = s.currentZ;
      camera.rotation.order = 'YXZ';
      camera.rotation.y = s.currentYaw;
      camera.rotation.x = s.currentPitch;

      const pct = Math.max(0, Math.min(100, Math.round(((Z_MAX - s.currentZ) / (Z_MAX - Z_MIN)) * 100)));
      if (pct !== lastReportedPct) {
        lastReportedPct = pct;
        setDepthPct(pct);
      }

      crystal.rotation.y = time * 0.0008;
      crystal.position.y = 2.25 + Math.sin(time * 0.002) * 0.15;
      portalRing.rotation.z = time * 0.0004;
      particles.rotation.z = Math.sin(time * 0.0002) * 0.06;

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      container.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      loadedTextures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [focusExhibit]);

  return (
    <section className="relative w-full h-screen min-h-[600px] bg-verse-bg overflow-hidden animate-fade-in">
      <div ref={stageRef} className="relative w-full h-full">
        <canvas ref={canvasRef} className="block w-full h-full cursor-grab active:cursor-grabbing touch-none" />

        {/* HUD Superior */}
        <div className="absolute top-20 left-4 right-4 sm:top-6 sm:left-24 sm:right-6 flex flex-wrap justify-between items-start gap-3 pointer-events-none z-20">
          <div className="pointer-events-auto glass-panel-heavy border border-verse-cyan/30 rounded-2xl px-4 py-3 shadow-2xl">
            <div className="flex items-center gap-2 text-verse-cyan text-xs font-bold uppercase tracking-widest mb-0.5">
              <Compass size={14} />
              <span>Corredor 3D · Galería Inmersiva</span>
            </div>
            <p className="text-xs text-gray-300">
              Recorrido: <strong className="text-white">{depthPct}%</strong> · Haz clic en cualquier obra
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap gap-1.5 glass-panel-heavy border border-white/10 rounded-full p-1.5 shadow-xl">
            <button
              type="button"
              onClick={jumpToStart}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                activeStation === 0 ? 'bg-verse-cyan text-verse-bg' : 'text-gray-300 hover:text-white'
              }`}
            >
              Inicio
            </button>
            {EXHIBITS.map((ex, i) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => focusExhibit(i)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                  activeStation === i + 1 ? 'bg-verse-cyan text-verse-bg' : 'text-gray-300 hover:text-white'
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={jumpToMonolith}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                activeStation === EXHIBITS.length + 1 ? 'bg-verse-yellow text-verse-bg' : 'text-gray-300 hover:text-white'
              }`}
            >
              Monolito
            </button>
          </div>
        </div>

        {/* Panel de Información de Obra */}
        {selectedExhibit && (
          <aside className="absolute right-4 sm:right-6 bottom-20 w-[min(380px,calc(100%-2rem))] glass-panel-heavy border border-verse-cyan/40 rounded-3xl p-6 shadow-2xl z-30 animate-fade-in">
            <button
              type="button"
              onClick={() => setSelectedExhibit(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              aria-label="Cerrar detalle"
            >
              <X size={16} />
            </button>
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest mb-2"
              style={{ color: selectedExhibit.accent }}
            >
              <Sparkles size={12} />
              {selectedExhibit.tag}
            </span>
            <h3 className="text-2xl font-serif font-bold text-white mb-2">{selectedExhibit.title}</h3>
            <p className="text-sm text-gray-300 leading-relaxed mb-5">{selectedExhibit.desc}</p>
            <button
              type="button"
              onClick={() => setView(selectedExhibit.ctaView)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-verse-orange to-verse-yellow text-verse-bg font-bold text-xs uppercase tracking-wider hover:scale-105 transition-transform"
            >
              <span>{selectedExhibit.ctaLabel}</span>
              <ArrowRight size={14} />
            </button>
          </aside>
        )}

        {/* HUD Inferior */}
        <div className="absolute bottom-5 left-4 right-4 sm:left-6 sm:right-6 flex justify-between items-center gap-3 pointer-events-none z-20">
          <div className="hidden md:block glass-panel-heavy border border-white/10 rounded-full px-4 py-2 text-xs text-gray-300">
            Scroll o ↑/↓ para avanzar · Arrastra para mirar · Clic en una obra para inspeccionar
          </div>
          <button
            type="button"
            onClick={toggleAutoTour}
            className={`pointer-events-auto ml-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full border text-xs font-bold uppercase tracking-wider transition-all ${
              autoTour
                ? 'bg-verse-cyan text-verse-bg border-verse-cyan shadow-[0_0_20px_rgba(30,207,248,0.45)]'
                : 'glass-panel-heavy text-verse-cyan border-verse-cyan/60 hover:bg-verse-cyan/15'
            }`}
          >
            {autoTour ? <Pause size={14} /> : <Play size={14} />}
            <span>{autoTour ? 'Pausar Tour' : 'Tour Automático'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
