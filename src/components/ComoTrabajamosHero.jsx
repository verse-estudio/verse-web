import React, { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

const TITLE_WORDS = [
  { text: '¿Cómo', accent: false },
  { text: 'trabajamos?', accent: true }
];

export default function ComoTrabajamosHero() {
  const wrapperRef = useRef(null);
  const videoRef = useRef(null);
  const wordRefs = useRef([]);
  const fadeRef = useRef(null);

  // Reproducción frame a frame ligada al scroll con interpolación suave
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const video = videoRef.current;
    if (!wrapper || !video) return;

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = null;
    let isVisible = true;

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

      currentProgress += (targetProgress - currentProgress) * 0.1;

      if (video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
        const targetTime = currentProgress * Math.max(0.05, video.duration - 0.05);
        if (Math.abs(video.currentTime - targetTime) > 0.016) {
          video.currentTime = targetTime;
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

    updateTargetFromScroll();
    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', updateTargetFromScroll);
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      visObserver.disconnect();
      window.removeEventListener('scroll', updateTargetFromScroll);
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
        {/* Video principal controlado por el scroll */}
        <video
          ref={videoRef}
          src="/assets/video/machaca.mp4"
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 w-full h-full object-cover"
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
