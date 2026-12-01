import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { X, ArrowRight } from 'lucide-react';
import { CORRIDOR_EXHIBITS } from '../data/corridorExhibits';

const TUNNEL_SEGMENTS = 140;
const HALF_W = 4.6;
const HALF_H = 2.9;
const GRID_W = 8;
const GRID_H = 5;

function getStableFrame(curve, t) {
  const clampedT = Math.max(0.0001, Math.min(0.9999, t));
  const pos = curve.getPointAt(clampedT);
  const tangent = curve.getTangentAt(clampedT).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(tangent, worldUp).normalize();
  const up = new THREE.Vector3().crossVectors(right, tangent).normalize();
  return { pos, tangent, right, up };
}

function buildWindingWireframeGeometry(curve) {
  const positions = [];
  const rings = [];

  for (let i = 0; i <= TUNNEL_SEGMENTS; i++) {
    const t = i / TUNNEL_SEGMENTS;
    const { pos, right, up } = getStableFrame(curve, t);
    const ringPts = [];

    // Bottom (left -> right)
    for (let s = 0; s < GRID_W; s++) {
      const u = -1 + (2 * s) / GRID_W;
      ringPts.push(pos.clone().addScaledVector(right, u * HALF_W).addScaledVector(up, -HALF_H));
    }
    // Right (bottom -> top)
    for (let s = 0; s < GRID_H; s++) {
      const v = -1 + (2 * s) / GRID_H;
      ringPts.push(pos.clone().addScaledVector(right, HALF_W).addScaledVector(up, v * HALF_H));
    }
    // Top (right -> left)
    for (let s = 0; s < GRID_W; s++) {
      const u = 1 - (2 * s) / GRID_W;
      ringPts.push(pos.clone().addScaledVector(right, u * HALF_W).addScaledVector(up, HALF_H));
    }
    // Left (top -> bottom)
    for (let s = 0; s < GRID_H; s++) {
      const v = 1 - (2 * s) / GRID_H;
      ringPts.push(pos.clone().addScaledVector(right, -HALF_W).addScaledVector(up, v * HALF_H));
    }

    rings.push(ringPts);
  }

  const ptsPerRing = rings[0].length;
  for (let i = 0; i <= TUNNEL_SEGMENTS; i++) {
    const ring = rings[i];
    // Ring perimeter segments
    for (let j = 0; j < ptsPerRing; j++) {
      const a = ring[j];
      const b = ring[(j + 1) % ptsPerRing];
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    // Longitudinal segments connecting to next ring
    if (i < TUNNEL_SEGMENTS) {
      const nextRing = rings[i + 1];
      for (let j = 0; j < ptsPerRing; j++) {
        const a = ring[j];
        const b = nextRing[j];
        positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return { geometry, totalVertices: positions.length / 3 };
}

export default function Corredor3DView({ setView }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraRef = useRef(null);
  const exhibitMeshesRef = useRef([]);
  const curveRef = useRef(null);

  const navRef = useRef({
    targetT: 0.02,
    currentT: 0.02,
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    moved: false,
    touchStartX: 0,
    touchStartY: 0,
    touchMoved: false,
    keys: new Set(),
    selectedIndex: -1
  });

  const [nearestIndex, setNearestIndex] = useState(0);
  const [selectedExhibit, setSelectedExhibit] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [peelOrigin, setPeelOrigin] = useState(null);

  const openExhibit = useCallback((idx) => {
    const item = CORRIDOR_EXHIBITS[idx];
    if (!item) return;

    // Calcular posición proyectada en pantalla de la foto en la pared 3D para animar el despegue
    const mesh = exhibitMeshesRef.current[idx];
    const cam = cameraRef.current;
    const stage = stageRef.current;
    if (mesh && cam && stage) {
      const rect = stage.getBoundingClientRect();
      const center = mesh.position.clone().project(cam);
      const x = (center.x * 0.5 + 0.5) * rect.width;
      const y = (-center.y * 0.5 + 0.5) * rect.height;
      setPeelOrigin({ x, y });
    } else {
      setPeelOrigin(null);
    }

    navRef.current.selectedIndex = idx;
    navRef.current.targetT = Math.max(0.01, item.t - 0.032);
    navRef.current.targetYaw = item.surface === 'left' ? 0.22 : item.surface === 'right' ? -0.22 : 0;
    navRef.current.targetPitch = item.surface === 'ceiling' ? 0.25 : 0;
    setNearestIndex(idx);
    setSelectedExhibit(item);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setModalVisible(true));
    });
  }, []);

  const closeExhibit = useCallback(() => {
    setModalVisible(false);
    navRef.current.selectedIndex = -1;
    setTimeout(() => {
      if (navRef.current.selectedIndex === -1) {
        setSelectedExhibit(null);
      }
    }, 280);
  }, []);

  const jumpToExhibit = useCallback((idx) => {
    const item = CORRIDOR_EXHIBITS[idx];
    if (!item) return;
    closeExhibit();
    navRef.current.targetT = Math.max(0.01, item.t - 0.035);
    navRef.current.targetYaw = 0;
    navRef.current.targetPitch = 0;
    setNearestIndex(idx);
  }, [closeExhibit]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') closeExhibit();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [closeExhibit]);

  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // 1. Escena en azul abismal #01081f
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#01081f');
    scene.fog = new THREE.FogExp2('#01081f', 0.024);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 120);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // 2. Trayectoria serpenteante suave
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(2.8, 0.4, -22),
      new THREE.Vector3(-4.2, -0.3, -45),
      new THREE.Vector3(3.5, 0.5, -70),
      new THREE.Vector3(-3.8, -0.2, -96),
      new THREE.Vector3(2.6, 0.3, -122),
      new THREE.Vector3(-1.5, 0, -148)
    ]);
    curveRef.current = curve;

    // 3. Retícula 3D envolvente exclusivamente en azul eléctrico brillante
    const { geometry: wireGeo, totalVertices } = buildWindingWireframeGeometry(curve);
    wireGeo.setDrawRange(0, 0);
    const wireMat = new THREE.LineBasicMaterial({
      color: '#1a75ff',
      transparent: true,
      opacity: 0.85
    });
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    scene.add(wireMesh);

    // 4. Fotografías sin marco en las paredes/techo con lazy loading
    const textureLoader = new THREE.TextureLoader();
    const loadedTextures = [];
    const planeGeo = new THREE.PlaneGeometry(3.4, 2.25);

    const exhibitEntries = CORRIDOR_EXHIBITS.map((exhibit, idx) => {
      const { pos, right, up, tangent } = getStableFrame(curve, exhibit.t);
      const basePos = pos.clone();
      const lookTarget = pos.clone();

      if (exhibit.surface === 'left') {
        basePos.addScaledVector(right, -(HALF_W - 0.14));
        lookTarget.copy(basePos).add(right);
      } else if (exhibit.surface === 'right') {
        basePos.addScaledVector(right, HALF_W - 0.14);
        lookTarget.copy(basePos).sub(right);
      } else {
        basePos.addScaledVector(up, HALF_H - 0.14);
        lookTarget.copy(basePos).sub(up);
      }

      const mat = new THREE.MeshBasicMaterial({
        color: '#0b246b',
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.copy(basePos);
      if (exhibit.surface === 'ceiling') {
        mesh.up.copy(tangent);
      } else {
        mesh.up.copy(up);
      }
      mesh.lookAt(lookTarget);

      const baseQuat = mesh.quaternion.clone();
      mesh.userData = {
        exhibitIndex: idx,
        t: exhibit.t,
        basePos,
        baseQuat,
        tangent: tangent.clone(),
        loaded: false
      };

      scene.add(mesh);
      return mesh;
    });
    exhibitMeshesRef.current = exhibitEntries;

    const ensureLazyTextures = (currentT) => {
      exhibitEntries.forEach((mesh, idx) => {
        if (mesh.userData.loaded) return;
        if (Math.abs(mesh.userData.t - currentT) < 0.24) {
          mesh.userData.loaded = true;
          const imgPath = encodeURI(CORRIDOR_EXHIBITS[idx].image);
          textureLoader.load(imgPath, (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            loadedTextures.push(tex);
            mesh.material.map = tex;
            mesh.material.color.set('#ffffff');
            mesh.material.needsUpdate = true;
          });
        }
      });
    };
    ensureLazyTextures(navRef.current.currentT);

    // 5. Eventos de interacción (Desktop + Mobile Swipe)
    const raycaster = new THREE.Raycaster();

    const pickExhibitAt = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(exhibitEntries);
      if (hits.length > 0) {
        openExhibit(hits[0].object.userData.exhibitIndex);
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      if (navRef.current.selectedIndex !== -1) return;
      navRef.current.targetT = Math.max(0.01, Math.min(0.97, navRef.current.targetT + e.deltaY * 0.00018));
    };

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch') return;
      navRef.current.isDragging = true;
      navRef.current.moved = false;
      navRef.current.lastX = e.clientX;
      navRef.current.lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch' || !navRef.current.isDragging) return;
      const dx = e.clientX - navRef.current.lastX;
      const dy = e.clientY - navRef.current.lastY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) navRef.current.moved = true;
      navRef.current.lastX = e.clientX;
      navRef.current.lastY = e.clientY;
      navRef.current.targetYaw = Math.max(-0.75, Math.min(0.75, navRef.current.targetYaw - dx * 0.003));
      navRef.current.targetPitch = Math.max(-0.4, Math.min(0.45, navRef.current.targetPitch - dy * 0.003));
    };

    const onPointerUp = (e) => {
      if (e.pointerType === 'touch') return;
      if (navRef.current.isDragging && !navRef.current.moved) {
        pickExhibitAt(e.clientX, e.clientY);
      }
      navRef.current.isDragging = false;
    };

    // Gestos táctiles dedicados: Swipe up avanza, Swipe down retrocede, Horizontal rota cámara
    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      navRef.current.touchStartX = t.clientX;
      navRef.current.touchStartY = t.clientY;
      navRef.current.lastX = t.clientX;
      navRef.current.lastY = t.clientY;
      navRef.current.touchMoved = false;
    };

    const onTouchMove = (e) => {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      const t = e.touches[0];
      const dx = t.clientX - navRef.current.lastX;
      const dy = t.clientY - navRef.current.lastY;
      navRef.current.lastX = t.clientX;
      navRef.current.lastY = t.clientY;

      if (Math.abs(t.clientX - navRef.current.touchStartX) > 8 || Math.abs(t.clientY - navRef.current.touchStartY) > 8) {
        navRef.current.touchMoved = true;
      }

      if (Math.abs(dy) >= Math.abs(dx)) {
        // Swipe arriba (dy < 0) avanza hacia adelante; Swipe abajo (dy > 0) retrocede
        if (navRef.current.selectedIndex === -1) {
          navRef.current.targetT = Math.max(0.01, Math.min(0.97, navRef.current.targetT - dy * 0.00055));
        }
      } else {
        navRef.current.targetYaw = Math.max(-0.75, Math.min(0.75, navRef.current.targetYaw - dx * 0.004));
      }
    };

    const onTouchEnd = (e) => {
      if (!navRef.current.touchMoved && e.changedTouches.length === 1) {
        const t = e.changedTouches[0];
        pickExhibitAt(t.clientX, t.clientY);
      }
    };

    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'w', 'W', 's', 'S'].includes(e.key)) {
        navRef.current.keys.add(e.key.toLowerCase());
      }
    };

    const onKeyUp = (e) => {
      navRef.current.keys.delete(e.key.toLowerCase());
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
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    // 6. Loop principal + animación de construcción inicial
    let animId = null;
    const startTime = performance.now();
    const BUILD_DURATION = 2200;
    let lastNearest = 0;

    const camLookMatrix = new THREE.Matrix4();
    const baseCamQuat = new THREE.Quaternion();
    const offsetEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    const offsetQuat = new THREE.Quaternion();
    const peeledPos = new THREE.Vector3();
    const peeledQuat = new THREE.Quaternion();

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const elapsed = now - startTime;
      const s = navRef.current;

      // Animación de construcción inicial (trazado progresivo + parpadeo eléctrico)
      if (elapsed < BUILD_DURATION) {
        const progress = Math.min(1, elapsed / BUILD_DURATION);
        const eased = 1 - Math.pow(1 - progress, 2.2);
        wireGeo.setDrawRange(0, Math.floor(totalVertices * eased));
        const flicker = Math.sin(elapsed * 0.045) * 0.22;
        wireMat.opacity = Math.max(0.28, Math.min(0.95, 0.72 + flicker));
      } else {
        wireGeo.setDrawRange(0, totalVertices);
        wireMat.opacity += (0.85 - wireMat.opacity) * 0.08;
      }

      // Teclado W/S o flechas
      if (s.selectedIndex === -1) {
        if (s.keys.has('arrowup') || s.keys.has('w')) {
          s.targetT = Math.min(0.97, s.targetT + 0.0022);
        }
        if (s.keys.has('arrowdown') || s.keys.has('s')) {
          s.targetT = Math.max(0.01, s.targetT - 0.0022);
        }
      }

      s.currentT += (s.targetT - s.currentT) * 0.08;
      s.currentYaw += (s.targetYaw - s.currentYaw) * 0.08;
      s.currentPitch += (s.targetPitch - s.currentPitch) * 0.08;

      const { pos: camPos, tangent, up } = getStableFrame(curve, s.currentT);
      camera.position.copy(camPos);

      camLookMatrix.lookAt(camPos, camPos.clone().add(tangent), up);
      baseCamQuat.setFromRotationMatrix(camLookMatrix);
      offsetEuler.set(s.currentPitch, s.currentYaw, 0, 'YXZ');
      offsetQuat.setFromEuler(offsetEuler);
      camera.quaternion.copy(baseCamQuat).multiply(offsetQuat);

      ensureLazyTextures(s.currentT);

      // Despegue fluido de la obra seleccionada
      exhibitEntries.forEach((mesh, idx) => {
        if (idx === s.selectedIndex) {
          mesh.visible = false;
        } else {
          mesh.visible = true;
          mesh.position.lerp(mesh.userData.basePos, 0.1);
          mesh.quaternion.slerp(mesh.userData.baseQuat, 0.1);
        }
      });

      // Índice de obra más cercana
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < CORRIDOR_EXHIBITS.length; i++) {
        const d = Math.abs(CORRIDOR_EXHIBITS[i].t - s.currentT);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx !== lastNearest) {
        lastNearest = bestIdx;
        setNearestIndex(bestIdx);
      }

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      container.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      wireGeo.dispose();
      wireMat.dispose();
      planeGeo.dispose();
      exhibitEntries.forEach((m) => m.material.dispose());
      loadedTextures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [openExhibit]);

  const activeExhibit = CORRIDOR_EXHIBITS[nearestIndex] || CORRIDOR_EXHIBITS[0];
  const indexLabel = `${String(nearestIndex + 1).padStart(2, '0')} / ${String(CORRIDOR_EXHIBITS.length).padStart(2, '0')}`;

  return (
    <section className="relative w-full h-screen min-h-[600px] bg-[#01081f] overflow-hidden select-none">
      <div ref={stageRef} className="relative w-full h-full">
        <canvas ref={canvasRef} className="block w-full h-full cursor-grab active:cursor-grabbing touch-none" />

        {/* Indicador minimalista lateral en líneas horizontales naranjas */}
        <nav
          aria-label="Progreso del corredor"
          className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-2"
        >
          {CORRIDOR_EXHIBITS.map((ex, idx) => {
            const isActive = idx === nearestIndex;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => jumpToExhibit(idx)}
                title={ex.title}
                aria-label={`Ir a ${ex.title}`}
                className="group py-1 pl-3 flex items-center justify-end cursor-pointer"
              >
                <span
                  className={`block h-[2px] rounded-full bg-verse-orange transition-all duration-300 ${
                    isActive
                      ? 'w-7 opacity-100 shadow-[0_0_8px_rgba(237,98,46,0.9)]'
                      : 'w-3 opacity-40 group-hover:w-5 group-hover:opacity-80'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Título discreto inferior izquierdo estilo galería */}
        <div className="pointer-events-none fixed bottom-5 left-5 sm:bottom-8 sm:left-8 z-20 max-w-md">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-verse-orange mb-1">
            {indexLabel}
          </p>
          <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white tracking-tight leading-none mb-2">
            {activeExhibit.title}
          </h2>
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-blue-200/60">
            Scroll o desliza para recorrer · Toca una obra para ampliar
          </p>
        </div>

        {/* Backdrop Blur (~45% intensidad) + Foto despegada + Pop-up de texto */}
        {selectedExhibit && (
          <div
            onClick={closeExhibit}
            className={`fixed inset-0 z-40 transition-opacity duration-300 ease-out bg-[#01081f]/25 backdrop-blur-[5px] ${
              modalVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {/* Escritorio / Tablet: Fotografía despegada aparte del pop-up de texto */}
            <div
              onClick={(e) => e.stopPropagation()}
              style={
                !modalVisible && peelOrigin
                  ? {
                      transform: `translate3d(${peelOrigin.x - window.innerWidth * 0.34}px, ${peelOrigin.y - window.innerHeight * 0.5}px, 0) scale(0.32)`,
                      opacity: 0.2
                    }
                  : undefined
              }
              className={`hidden md:flex fixed left-8 lg:left-14 top-1/2 -translate-y-1/2 w-[calc(100vw-460px)] max-w-[680px] max-h-[78vh] items-center justify-center pointer-events-auto transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                modalVisible ? 'translate-x-0 opacity-100 scale-100' : ''
              }`}
            >
              <img
                src={selectedExhibit.image}
                alt={selectedExhibit.title}
                className="w-full max-h-[76vh] object-contain drop-shadow-[0_30px_70px_rgba(0,0,0,0.85)] rounded-lg"
              />
            </div>

            {/* Pop-up de texto (en móvil incluye imagen centrada; en escritorio/tablet solo texto) */}
            <article
              onClick={(e) => e.stopPropagation()}
              className={`fixed left-4 right-4 top-1/2 md:left-auto md:right-10 md:top-[53%] md:w-[370px] max-h-[80vh] overflow-y-auto rounded-2xl border border-[#1a75ff]/35 bg-[#010c2b]/88 p-5 sm:p-6 shadow-[0_25px_70px_rgba(0,0,0,0.75)] transition-all duration-300 ease-out will-change-transform ${
                modalVisible
                  ? 'opacity-100 -translate-y-1/2 scale-100'
                  : 'opacity-0 -translate-y-[46%] scale-95'
              }`}
            >
              <button
                type="button"
                onClick={closeExhibit}
                aria-label="Cerrar fotografía"
                className="absolute top-3.5 right-3.5 p-2 rounded-full bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>

              <div className="md:hidden w-full overflow-hidden rounded-xl mb-4 bg-[#01081f]">
                <img
                  src={selectedExhibit.image}
                  alt={selectedExhibit.title}
                  className="w-full max-h-[40vh] object-contain mx-auto"
                />
              </div>

              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-verse-orange mb-1.5">
                {selectedExhibit.tag}
              </span>
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-white mb-2 pr-8">
                {selectedExhibit.title}
              </h3>
              <p className="text-xs sm:text-sm text-blue-100/85 leading-relaxed mb-5">
                {selectedExhibit.desc}
              </p>

              <button
                type="button"
                onClick={() => setView(selectedExhibit.ctaView)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-verse-orange text-white font-semibold text-xs uppercase tracking-wider hover:brightness-110 transition-all"
              >
                <span>{selectedExhibit.ctaLabel}</span>
                <ArrowRight size={14} />
              </button>
            </article>
          </div>
        )}
      </div>
    </section>
  );
}
