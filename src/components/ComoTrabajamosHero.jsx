import React, { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

const TOTAL_FRAMES = 72;
const TITLE_WORDS = [
  { text: '¿Cómo', accent: false },
  { text: 'trabajamos?', accent: true }
];

function getFrameUrl(index) {
  return `/assets/video/machaca-frames/frame-${String(index + 1).padStart(3, '0')}.webp`;
}

export default function ComoTrabajamosHero() {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const wordRefs = useRef([]);
  const fadeRef = useRef(null);

  // Secuencia WebP de 72 fotogramas controlada por el scroll sobre <canvas> a 60fps
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const ctx = canvas.getContext('2d');
    const images = new Array(TOTAL_FRAMES).fill(null);
    let lastDrawnIndex = -1;
    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = null;
    let isVisible = true;
    let canvasW = 0;
    let canvasH = 0;

    const resize = () => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2);
      canvasW = w;
      canvasH = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDrawnIndex = -1; // Forzar redibujo en el siguiente frame
    };

    const drawCover = (img) => {
      if (!img || !img.complete || img.naturalWidth === 0 || canvasW === 0) return;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(canvasW / iw, canvasH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (canvasW - dw) * 0.5;
      const dy = (canvasH - dh) * 0.5;
      ctx.clearRect(0, 0, canvasW, canvasH);
      ctx.drawImage(img, dx, dy, dw, dh);
    };

    // Buscar el fotograma más cercano ya cargado si el exacto aún está descargando
    const findClosestLoaded = (idx) => {
      if (images[idx] && images[idx].complete && images[idx].naturalWidth > 0) return idx;
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const right = idx + offset;
        if (right < TOTAL_FRAMES && images[right]?.complete && images[right].naturalWidth > 0) return right;
        const left = idx - offset;
        if (left >= 0 && images[left]?.complete && images[left].naturalWidth > 0) return left;
      }
      return -1;
    };

    // Carga progresiva: primero fotograma 0, luego muestras espaciadas y el resto
    const loadOrder = [0];
    for (let step = 8; step >= 1; step = Math.floor(step / 2)) {
      for (let i = 0; i < TOTAL_FRAMES; i += step) {
        if (!loadOrder.includes(i)) loadOrder.push(i);
      }
      if (step === 1) break;
    }

    let cancelled = false;
    loadOrder.forEach((idx, orderPos) => {
      const delay = orderPos === 0 ? 0 : Math.floor(orderPos / 6) * 18;
      setTimeout(() => {
        if (cancelled) return;
        const img = new Image();
        img.decoding = 'async';
        img.src = getFrameUrl(idx);
        img.onload = () => {
          if (cancelled) return;
          if (idx === 0 && lastDrawnIndex === -1) {
            drawCover(img);
            lastDrawnIndex = 0;
          }
        };
        images[idx] = img;
      }, delay);
    });

    const updateTargetFromScroll = () => {
      const rect = wrapper.getBoundingClientRect();
      const scrollable = Math.max(1, wrapper.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      targetProgress = Math.max(0, Math.min(1, raw));
    };

    const tick = () => {
      if (!isVisible) {
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(tick);

      currentProgress += (targetProgress - currentProgress) * 0.14;
      const desiredIdx = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentProgress * (TOTAL_FRAMES - 1))));

      if (desiredIdx !== lastDrawnIndex) {
        const readyIdx = findClosestLoaded(desiredIdx);
        if (readyIdx !== -1 && readyIdx !== lastDrawnIndex) {
          drawCover(images[readyIdx]);
          lastDrawnIndex = readyIdx;
        }
      }

      // Fundido suave hacia el fondo negro de "Nosotros" en el tramo final
      if (fadeRef.current) {
        const fadeOut = Math.max(0, Math.min(1, (currentProgress - 0.78) / 0.22));
        fadeRef.current.style.opacity = String(fadeOut.toFixed(3));
      }
    };

    const visObserver = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !rafId) {
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.01 }
    );
    visObserver.observe(wrapper);

    resize();
    updateTargetFromScroll();
    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('resize', updateTargetFromScroll);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      visObserver.disconnect();
      window.removeEventListener('scroll', updateTargetFromScroll);
      window.removeEventListener('resize', resize);
      window.removeEventListener('resize', updateTargetFromScroll);
    };
  }, []);

  // Efecto 3D magnético por palabra al mover el mouse
  const handleMouseMove = (e) => {
    wordRefs.current.forEach((wordEl) => {
      if (!wordEl) return;
      const rect = wordEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < 360) {
        const strength = 1 - dist / 360;
        const tx = (dx / (dist || 1)) * strength * 18;
        const ty = (dy / (dist || 1)) * strength * 14;
        const rx = (-dy / 360) * strength * 16;
        const ry = (dx / 360) * strength * 18;
        wordEl.style.transform = `perspective(900px) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${(strength * 28).toFixed(1)}px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
      } else {
        wordEl.style.transform = 'perspective(900px) translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg)';
      }
    });
  };

  const handleMouseLeave = () => {
    wordRefs.current.forEach((wordEl) => {
      if (wordEl) {
        wordEl.style.transform = 'perspective(900px) translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg)';
      }
    });
  };

  return (
    <section
      ref={wrapperRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="¿Cómo trabajamos?"
      className="relative w-full h-[260vh] bg-black select-none"
    >
      <div className="sticky top-0 w-full h-screen min-h-[600px] overflow-hidden flex items-center justify-center">
        {/* Canvas con secuencia de 72 fotogramas WebP para scrubbing a 60fps */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
          aria-hidden="true"
        />

        {/* Viñeta cinematográfica para legibilidad */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/75 pointer-events-none" />

        {/* Título H1 monumental en TAN Headline con efecto 3D magnético */}
        <div className="relative z-10 px-4 text-center max-w-5xl mx-auto">
          <h1 className="font-tan text-4xl sm:text-6xl md:text-7xl lg:text-8xl text-white tracking-wide leading-[1.08] flex flex-wrap justify-center gap-x-4 sm:gap-x-7 gap-y-2 drop-shadow-[0_0_30px_rgba(30,207,248,0.45)]">
            {TITLE_WORDS.map((word, idx) => (
              <span
                key={word.text}
                ref={(el) => {
                  wordRefs.current[idx] = el;
                }}
                className="inline-block transition-transform duration-200 ease-out will-change-transform"
              >
                {word.text}
              </span>
            ))}
          </h1>

          <p className="mt-6 text-xs sm:text-sm uppercase tracking-[0.26em] text-white/75 font-light">
            Desliza hacia abajo para explorar nuestro proceso
          </p>
          <ChevronDown size={20} className="mx-auto mt-3 text-verse-cyan animate-bounce opacity-80" />
        </div>

        {/* Fundido suave hacia el negro puro de la sección Nosotros */}
        <div
          ref={fadeRef}
          style={{ opacity: 0 }}
          className="absolute inset-0 bg-black pointer-events-none z-20"
        />
      </div>
    </section>
  );
}
