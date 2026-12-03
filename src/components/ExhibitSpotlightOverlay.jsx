import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowRight } from 'lucide-react';

export default function ExhibitSpotlightOverlay({
  exhibit,
  indexLabel,
  peelOrigin,
  isClosing,
  onRequestClose,
  onNavigate
}) {
  const [photoSettled, setPhotoSettled] = useState(false);
  const [textVisible, setTextVisible] = useState(false);
  const [parallax, setParallax] = useState({ rx: 0, ry: 0 });
  const [swipeOffsetY, setSwipeOffsetY] = useState(0);

  const touchStartYRef = useRef(0);
  const isSwipingRef = useRef(false);

  // Bloquear scroll de la página mientras la fotografía está ampliada
  useEffect(() => {
    if (!exhibit) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [exhibit]);

  // Sincronización de entrada: 0ms foto + backdrop, ~150ms inicio de blur-fade tipográfico
  useEffect(() => {
    if (!exhibit) return;
    setPhotoSettled(false);
    setTextVisible(false);
    setSwipeOffsetY(0);

    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPhotoSettled(true);
      });
    });

    const textTimer = setTimeout(() => {
      setTextVisible(true);
    }, 150);

    return () => {
      cancelAnimationFrame(raf1);
      clearTimeout(textTimer);
    };
  }, [exhibit]);

  // Sincronización de salida: texto primero (0ms -> 200ms), luego foto regresa (140ms)
  useEffect(() => {
    if (!isClosing) return;
    setTextVisible(false);
    const photoReturnTimer = setTimeout(() => {
      setPhotoSettled(false);
    }, 140);
    return () => clearTimeout(photoReturnTimer);
  }, [isClosing]);

  // Parallax sutil con el cursor en escritorio (>= 1024px)
  const handleDesktopMouseMove = (e) => {
    if (window.innerWidth < 1024 || isClosing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({
      rx: -ny * 4.5,
      ry: nx * 5.5
    });
  };

  const resetParallax = () => setParallax({ rx: 0, ry: 0 });

  // Gesto swipe down en móvil para cerrar
  const handleTouchStart = (e) => {
    if (window.innerWidth >= 768 || e.touches.length !== 1) return;
    touchStartYRef.current = e.touches[0].clientY;
    isSwipingRef.current = true;
  };

  const handleTouchMove = (e) => {
    if (!isSwipingRef.current || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - touchStartYRef.current;
    if (dy > 0) {
      setSwipeOffsetY(Math.min(dy * 0.6, 140));
    }
  };

  const handleTouchEnd = () => {
    if (!isSwipingRef.current) return;
    isSwipingRef.current = false;
    if (swipeOffsetY > 55) {
      onRequestClose();
    } else {
      setSwipeOffsetY(0);
    }
  };

  if (!exhibit) return null;

  // Origen proyectado en la pared 3D para la transición espacial
  const originDx = peelOrigin ? peelOrigin.x - window.innerWidth * (window.innerWidth >= 768 ? 0.27 : 0.5) : 0;
  const originDy = peelOrigin ? peelOrigin.y - window.innerHeight * (window.innerWidth >= 768 ? 0.5 : 0.28) : 0;
  const originTilt = exhibit.surface === 'left' ? 38 : exhibit.surface === 'right' ? -38 : 0;

  const photoTransform = photoSettled
    ? `perspective(1200px) translate3d(0px, ${swipeOffsetY}px, 0px) rotateX(${parallax.rx}deg) rotateY(${parallax.ry}deg) scale(1)`
    : `perspective(1200px) translate3d(${originDx}px, ${originDy}px, 0px) rotateY(${originTilt}deg) scale(0.32)`;

  const textClass = (delayMs) => ({
    className: `blur-fade-item ${textVisible && !isClosing ? 'is-visible' : ''} ${isClosing ? 'is-exiting' : ''}`,
    style: { transitionDelay: isClosing ? '0ms' : `${delayMs}ms` }
  });

  const tagProps = textClass(0);
  const titleProps = textClass(70);
  const descProps = textClass(140);
  const metaProps = textClass(210);

  return createPortal(
    <div
      onClick={onRequestClose}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`fixed inset-0 z-50 flex flex-col md:portrait:flex-col md:landscape:flex-row lg:flex-row items-center justify-center px-4 py-5 md:px-8 lg:px-14 transition-[opacity,backdrop-filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] bg-[#01081f]/40 ${
        photoSettled ? 'opacity-100 backdrop-blur-[8px] md:backdrop-blur-[14px]' : 'opacity-0 backdrop-blur-none'
      }`}
    >
      {/* Botón cerrar (área táctil ampliada en móvil/tablet) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRequestClose();
        }}
        aria-label="Cerrar obra"
        className={`fixed top-5 right-5 md:top-20 md:right-8 z-50 p-3 md:p-2.5 rounded-full border border-white/15 bg-[#010c2b]/70 hover:bg-white/15 text-white transition-all duration-300 ${
          photoSettled && !isClosing ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
        }`}
      >
        <X size={20} />
      </button>

      {/* Bloque 1: Fotografía desplegada en primer plano (clic en la foto para cerrar y volver a la pared) */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          onRequestClose();
        }}
        onMouseMove={handleDesktopMouseMove}
        onMouseLeave={resetParallax}
        title="Haz clic en la fotografía para cerrar"
        className="w-full h-[44vh] md:portrait:h-[45vh] md:landscape:w-[45%] md:landscape:h-[75vh] lg:w-1/2 lg:h-[75vh] flex items-center justify-center md:pr-4 lg:pr-10 cursor-pointer"
      >
        <img
          src={exhibit.image}
          alt={`${exhibit.title} — ${exhibit.tag} | VERSE Estudio`}
          loading="lazy"
          decoding="async"
          style={{
            transform: photoTransform,
            opacity: photoSettled ? 1 : 0.12,
            transition: isSwipingRef.current
              ? 'none'
              : isClosing
                ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease-in'
                : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease-out'
          }}
          className="max-w-full max-h-[42vh] md:portrait:max-h-[42vh] md:landscape:max-h-[72vh] lg:max-h-[75vh] object-contain rounded-lg shadow-[0_32px_80px_rgba(0,0,0,0.85)] will-change-transform select-none"
        />
      </div>

      {/* Bloque 2: Tipografía con Blur-Fade Reveal */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[46vh] md:portrait:h-[48vh] md:landscape:w-[55%] md:landscape:h-auto lg:w-1/2 lg:h-auto overflow-y-auto md:overflow-visible flex flex-col justify-start md:justify-center pt-4 md:pt-0 md:pl-4 lg:pl-10 text-left max-w-xl"
      >
        <span
          className={`block text-[11px] font-semibold uppercase tracking-[0.24em] text-verse-orange mb-2 ${tagProps.className}`}
          style={tagProps.style}
        >
          {exhibit.tag}
        </span>

        <h3
          className={`font-tan text-3xl sm:text-4xl lg:text-5xl text-white tracking-wide leading-[1.08] mb-4 ${titleProps.className}`}
          style={titleProps.style}
        >
          {exhibit.title}
        </h3>

        <p
          className={`text-sm sm:text-base text-blue-100/85 font-light leading-relaxed mb-6 ${descProps.className}`}
          style={descProps.style}
        >
          {exhibit.desc}
        </p>

        <div
          className={`flex flex-wrap items-center gap-4 ${metaProps.className} ${
            textVisible && !isClosing ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
          style={metaProps.style}
        >
          <button
            type="button"
            onClick={() => onNavigate(exhibit.ctaView)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-verse-orange text-white font-semibold text-xs uppercase tracking-wider hover:brightness-110 transition-all shadow-[0_10px_25px_rgba(237,98,46,0.35)]"
          >
            <span>{exhibit.ctaLabel}</span>
            <ArrowRight size={14} />
          </button>

          <span className="text-[11px] uppercase tracking-[0.2em] text-blue-200/60">
            Obra {indexLabel} · VERSE Estudio
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
