import React, { useEffect, useRef, useState, useCallback } from 'react';
import { X, ChevronRight, ChevronLeft, ArrowUpRight } from 'lucide-react';
import { TEAM_EDITORIAL } from '../data/teamEditorial';

export default function QuienesSomosEditorial() {
  const stageRef = useRef(null);
  const waveCanvasRef = useRef(null);
  const stripRef = useRef(null);
  const cardImgRefs = useRef([]);
  const detailImgWrapRef = useRef(null);

  const [selectedIndex, setSelectedIndex] = useState(null);
  const [phase, setPhase] = useState('strip'); // 'strip' | 'opening' | 'open' | 'closing-text' | 'closing-photo'
  const [scrollProgress, setScrollProgress] = useState(0.33);
  const [flipTransform, setFlipTransform] = useState(null);

  // Drag-to-scroll state for horizontal strip
  const dragRef = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false });
  const savedOriginRectRef = useRef(null);

  const totalCount = TEAM_EDITORIAL.length;
  const totalStr = String(totalCount).padStart(2, '0');

  const updateScrollProgress = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 4) {
      setScrollProgress(1);
      return;
    }
    const ratio = el.scrollLeft / maxScroll;
    setScrollProgress(Math.max(0.2, Math.min(1, 0.2 + ratio * 0.8)));
  }, []);

  useEffect(() => {
    updateScrollProgress();
    window.addEventListener('resize', updateScrollProgress);
    return () => window.removeEventListener('resize', updateScrollProgress);
  }, [updateScrollProgress]);

  // Partículas bioluminiscentes ondeadas en morado místico (#8723A1) y azul profundo (#021E73) sobre fondo negro
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d');
    let animId = null;
    let isVisible = false;
    let w = 0;
    let h = 0;

    const palette = [
      { color: '#8723A1', glow: 'rgba(135, 35, 161, 0.75)' },
      { color: '#a338bf', glow: 'rgba(163, 56, 191, 0.65)' },
      { color: '#021E73', glow: 'rgba(2, 30, 115, 0.85)' },
      { color: '#1b47cc', glow: 'rgba(27, 71, 204, 0.7)' }
    ];

    const count = window.innerWidth < 768 ? 55 : 110;
    const dots = Array.from({ length: count }, (_, i) => {
      const band = i % 4;
      const swatch = palette[i % palette.length];
      return {
        xNorm: Math.random(),
        bandOffset: 0.18 + band * 0.21,
        amp: 26 + (i % 5) * 12,
        freq: 2.2 + (i % 3) * 0.85,
        speed: 0.00055 + (i % 4) * 0.00018,
        drift: 0.00004 + (i % 3) * 0.00002,
        phase: Math.random() * Math.PI * 2,
        radius: 1.4 + (i % 3) * 0.95,
        alpha: 0.35 + (i % 4) * 0.16,
        ...swatch
      };
    });

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      w = Math.max(320, rect.width);
      h = Math.max(480, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (now) => {
      if (!isVisible) {
        animId = null;
        return;
      }
      animId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        d.xNorm = (d.xNorm + d.drift) % 1;
        const x = d.xNorm * w;
        const waveY =
          h * d.bandOffset +
          Math.sin(d.xNorm * Math.PI * d.freq + now * d.speed + d.phase) * d.amp +
          Math.cos(now * d.speed * 0.6 + d.phase) * 14;

        ctx.beginPath();
        ctx.arc(x, waveY, d.radius, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.shadowColor = d.glow;
        ctx.shadowBlur = 14;
        ctx.globalAlpha = d.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !animId) {
          animId = requestAnimationFrame(draw);
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(stage);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Abrir perfil con medición FLIP desde la tarjeta en la tira horizontal
  const handleSelectProfile = useCallback((idx) => {
    if (dragRef.current.moved || phase !== 'strip') return;

    const cardImgEl = cardImgRefs.current[idx];
    const stageEl = stageRef.current;
    if (cardImgEl && stageEl) {
      const cardRect = cardImgEl.getBoundingClientRect();
      savedOriginRectRef.current = cardRect;
    } else {
      savedOriginRectRef.current = null;
    }

    setSelectedIndex(idx);
    setPhase('opening');
  }, [phase]);

  // Calcular inversión FLIP apenas se monta el contenedor de la foto principal en detalle
  useEffect(() => {
    if (phase !== 'opening') return;

    const targetEl = detailImgWrapRef.current;
    const originRect = savedOriginRectRef.current;

    if (targetEl && originRect) {
      const targetRect = targetEl.getBoundingClientRect();
      const dx = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2);
      const dy = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2);
      const sx = Math.max(0.25, originRect.width / (targetRect.width || 1));
      const sy = Math.max(0.25, originRect.height / (targetRect.height || 1));
      const scale = Math.min(sx, sy);

      setFlipTransform(`translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`);

      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlipTransform('translate3d(0px, 0px, 0) scale(1)');
          setPhase('open');
        });
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setFlipTransform('translate3d(0px, 0px, 0) scale(1)');
      setPhase('open');
    }
  }, [phase, selectedIndex]);

  // Cerrar perfil de forma reversible: primero texto/acento (200ms), luego foto regresa a su celda
  const handleCloseDetail = useCallback(() => {
    if (selectedIndex === null || phase === 'closing-text' || phase === 'closing-photo') return;

    setPhase('closing-text');

    setTimeout(() => {
      const idx = selectedIndex;
      const cardImgEl = cardImgRefs.current[idx];
      const targetEl = detailImgWrapRef.current;

      if (cardImgEl && targetEl) {
        const cardRect = cardImgEl.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const dx = cardRect.left + cardRect.width / 2 - (targetRect.left + targetRect.width / 2);
        const dy = cardRect.top + cardRect.height / 2 - (targetRect.top + targetRect.height / 2);
        const scale = Math.max(0.25, Math.min(cardRect.width / (targetRect.width || 1), cardRect.height / (targetRect.height || 1)));
        setFlipTransform(`translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`);
      }

      setPhase('closing-photo');

      setTimeout(() => {
        setSelectedIndex(null);
        setFlipTransform(null);
        setPhase('strip');
      }, 480);
    }, 200);
  }, [selectedIndex, phase]);

  // Navegación directa entre perfiles en Vista Detalle
  const handleStepProfile = useCallback((dir) => {
    if (selectedIndex === null) return;
    const nextIdx = (selectedIndex + dir + totalCount) % totalCount;
    savedOriginRectRef.current = null;
    setSelectedIndex(nextIdx);
    setPhase('open');
    setFlipTransform('translate3d(0px, 0px, 0) scale(1)');
  }, [selectedIndex, totalCount]);

  // Cerrar con tecla Esc y navegar con flechas
  useEffect(() => {
    const onKeyDown = (e) => {
      if (selectedIndex === null) return;
      if (e.key === 'Escape') handleCloseDetail();
      if (e.key === 'ArrowRight') handleStepProfile(1);
      if (e.key === 'ArrowLeft') handleStepProfile(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, handleCloseDetail, handleStepProfile]);

  // Drag horizontal suave y rueda del ratón en la tira
  const onStripPointerDown = (e) => {
    if (e.pointerType === 'touch' || !stripRef.current) return;
    dragRef.current.isDown = true;
    dragRef.current.moved = false;
    dragRef.current.startX = e.pageX - stripRef.current.offsetLeft;
    dragRef.current.scrollLeft = stripRef.current.scrollLeft;
  };

  const onStripPointerMove = (e) => {
    if (!dragRef.current.isDown || !stripRef.current) return;
    const x = e.pageX - stripRef.current.offsetLeft;
    const walk = (x - dragRef.current.startX) * 1.25;
    if (Math.abs(walk) > 8) dragRef.current.moved = true;
    stripRef.current.scrollLeft = dragRef.current.scrollLeft - walk;
  };

  const onStripPointerUp = () => {
    dragRef.current.isDown = false;
    setTimeout(() => {
      dragRef.current.moved = false;
    }, 30);
  };

  const onStripWheel = (e) => {
    const el = stripRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 4) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const atStart = el.scrollLeft <= 2 && e.deltaY < 0;
      const atEnd = el.scrollLeft >= maxScroll - 2 && e.deltaY > 0;
      if (!atStart && !atEnd) {
        e.preventDefault();
        el.scrollLeft += e.deltaY * 0.9;
      }
    }
  };

  const activeItem = selectedIndex !== null ? TEAM_EDITORIAL[selectedIndex] : null;
  const isDetailOpen = phase === 'open';
  const isDetailClosing = phase === 'closing-text' || phase === 'closing-photo';
  const isStripShifted = selectedIndex !== null && phase !== 'closing-photo';

  return (
    <section
      ref={stageRef}
      aria-label="Quiénes Somos · VERSE Estudio"
      className="relative w-full bg-black overflow-hidden"
    >
      {/* Fondo negro puro con ondas de partículas bioluminiscentes (morado místico y azul profundo) */}
      <canvas
        ref={waveCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
        aria-hidden="true"
      />
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute -top-24 right-0 w-[420px] h-[420px] bg-[#8723A1]/20 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 left-12 w-[460px] h-[460px] bg-[#021E73]/35 rounded-full blur-[150px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col md:flex-row min-h-[680px] lg:min-h-[780px]">
        {/* ============================================================
            ANCLA TIPOGRÁFICA VERTICAL IZQUIERDA (TAN Headline -90deg)
           ============================================================ */}
        <aside className="flex md:flex-col items-center justify-between px-5 py-4 md:py-12 md:px-4 lg:px-6 border-b md:border-b-0 md:border-r border-white/10 bg-black/40 shrink-0 md:w-20 lg:w-24 select-none">
          {/* Micro-manifiesto superior/vertical */}
          <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-verse-cyan md:[writing-mode:vertical-rl] md:rotate-180">
            Imaginar | Crear | Trascender
          </span>

          {/* Título monumental rotado -90deg en escritorio/tablet */}
          <div className="md:my-auto flex items-center justify-center">
            <h2 className="font-tan text-xl sm:text-2xl md:text-4xl lg:text-5xl tracking-[0.14em] text-white md:-rotate-90 whitespace-nowrap">
              NOSOTROS
            </h2>
          </div>

          {/* Indicador numérico editorial */}
          <span className="text-[11px] font-mono tracking-[0.22em] text-verse-orange font-semibold">
            {activeItem ? `${activeItem.number}/${totalStr}` : `01—${totalStr}`}
          </span>
        </aside>

        {/* ============================================================
            ÁREA PRINCIPAL: TIRA HORIZONTAL (ESTADO 1) ↔ DETALLE (ESTADO 2)
           ============================================================ */}
        <div className="relative flex-1 flex flex-col justify-between overflow-hidden">
          {/* ---------------- ESTADO 1: TIRA HORIZONTAL DE TARJETAS ---------------- */}
          <div
            className={`flex-1 flex flex-col justify-between p-5 sm:p-8 lg:p-12 transition-opacity duration-500 ${
              selectedIndex !== null && phase === 'open' ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {/* Cabecera sobria de la vista índice */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white leading-tight">
                  Mentes detrás del universo VERSE
                </h3>
                <p className="text-gray-300 text-xs sm:text-sm font-light mt-1.5 max-w-xl">
                  Selecciona un perfil para desplegar su historia completa, proceso creativo y visión dentro del estudio.
                </p>
              </div>
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-gray-400 shrink-0">
                Desliza o haz clic en un retrato →
              </span>
            </div>

            {/* Tira horizontal con snap en móvil y drag en escritorio */}
            <div
              ref={stripRef}
              onScroll={updateScrollProgress}
              onPointerDown={onStripPointerDown}
              onPointerMove={onStripPointerMove}
              onPointerUp={onStripPointerUp}
              onPointerLeave={onStripPointerUp}
              onWheel={onStripWheel}
              className="flex gap-6 sm:gap-8 lg:gap-10 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4 cursor-grab active:cursor-grabbing"
            >
              {TEAM_EDITORIAL.map((member, idx) => {
                // Desplazamiento lateral de tarjetas no seleccionadas al abrir
                let shiftStyle = 'translate3d(0px, 0px, 0)';
                let cardOpacity = 1;
                if (isStripShifted) {
                  if (idx < selectedIndex) {
                    shiftStyle = 'translate3d(-90px, 0px, 0)';
                    cardOpacity = 0;
                  } else if (idx > selectedIndex) {
                    shiftStyle = 'translate3d(90px, 0px, 0)';
                    cardOpacity = 0;
                  } else {
                    cardOpacity = 0;
                  }
                }

                return (
                  <article
                    key={member.id}
                    onClick={() => handleSelectProfile(idx)}
                    style={{
                      transform: shiftStyle,
                      opacity: cardOpacity,
                      transition: 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out'
                    }}
                    className="group snap-center shrink-0 w-[82vw] sm:w-[320px] lg:w-[340px] flex flex-col cursor-pointer will-change-transform"
                  >
                    {/* Fotografía limpia sin marco pesado */}
                    <div
                      ref={(el) => {
                        cardImgRefs.current[idx] = el;
                      }}
                      className="relative w-full h-[360px] sm:h-[390px] lg:h-[420px] overflow-hidden bg-[#021E73]"
                    >
                      <img
                        src={member.mainImage}
                        alt={member.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#010d36]/80 via-transparent to-transparent opacity-80 group-hover:opacity-55 transition-opacity" />

                      {/* Numeración esquina superior */}
                      <span className="absolute top-4 left-4 text-xs font-mono font-bold tracking-[0.22em] text-white/90 bg-[#010d36]/65 backdrop-blur-sm px-2.5 py-1">
                        {member.number}
                      </span>

                      {/* Botón sutil de apertura */}
                      <span className="absolute bottom-4 right-4 w-9 h-9 rounded-full bg-verse-orange text-white flex items-center justify-center opacity-90 group-hover:scale-110 transition-transform shadow-lg">
                        <ArrowUpRight size={16} />
                      </span>
                    </div>

                    {/* Pie editorial con descripción corta */}
                    <div className="pt-5 flex flex-col gap-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-verse-cyan font-semibold">
                        {member.role}
                      </span>
                      <h4 className="text-2xl font-serif font-bold text-white group-hover:text-verse-orange transition-colors">
                        {member.name}
                      </h4>
                      <p className="text-xs text-gray-300 font-light leading-relaxed mt-1 line-clamp-4">
                        {member.shortBio}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-verse-orange mt-2 group-hover:translate-x-1 transition-transform">
                        <span>Leer biografía completa</span>
                        <ChevronRight size={13} />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Línea de progreso minimalista + pie editorial */}
            <div className="pt-6 mt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="w-full sm:w-56 h-[2px] bg-white/10 overflow-hidden">
                <div
                  style={{ transform: `scaleX(${scrollProgress})`, transformOrigin: 'left center' }}
                  className="h-full w-full bg-verse-orange transition-transform duration-300 ease-out"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[11px] text-gray-400 font-light">
                <span>La Paz, Bolivia</span>
                <span className="text-white/20">·</span>
                <a href="mailto:conexion.verse@gmail.com" className="hover:text-verse-cyan transition-colors">
                  conexion.verse@gmail.com
                </a>
              </div>
            </div>
          </div>

          {/* ---------------- ESTADO 2: VISTA DETALLE (LOOKBOOK / BIO VIEW) ---------------- */}
          {activeItem && (
            <div className="absolute inset-0 z-20 bg-black/95 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
              {/* Columna Izquierda / Centro: Bloque de Acento + Biografía Larga + Foto Secundaria */}
              <div className="relative w-full lg:w-[48%] flex flex-col justify-between p-5 sm:p-8 lg:p-10 z-20 order-2 lg:order-1">
                <div>
                  {/* Bloque de Acento Editorial con clip-path de arriba hacia abajo */}
                  <div
                    style={{ backgroundColor: activeItem.accentBg }}
                    className={`editorial-accent-clip p-5 sm:p-6 border border-white/10 shadow-xl mb-6 ${
                      isDetailOpen ? 'is-open' : ''
                    } ${isDetailClosing ? 'is-closing' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-white/90 font-semibold">
                        {activeItem.number} / {totalStr} · {activeItem.specialty}
                      </span>
                    </div>
                    <h3 className="font-tan text-2xl sm:text-3xl lg:text-4xl text-white leading-tight tracking-wide">
                      {activeItem.name}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-white/95 mt-1 tracking-wide">
                      {activeItem.role}
                    </p>
                  </div>

                  {/* Biografía larga escalonada con enfoque óptico blur(6px) -> blur(0px) */}
                  <div className="space-y-4 pr-0 lg:pr-6">
                    {activeItem.longBio.map((paragraph, pIdx) => (
                      <p
                        key={pIdx}
                        style={{ transitionDelay: isDetailClosing ? '0ms' : `${180 + pIdx * 90}ms` }}
                        className={`editorial-blur-reveal text-xs sm:text-sm text-gray-200 font-light leading-relaxed ${
                          isDetailOpen ? 'is-open' : ''
                        } ${isDetailClosing ? 'is-closing' : ''}`}
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Fotografía secundaria de apoyo (proceso / making-of) */}
                <div
                  style={{ transitionDelay: isDetailClosing ? '0ms' : '280ms' }}
                  className={`editorial-blur-reveal mt-6 lg:mt-6 flex items-end gap-4 ${
                    isDetailOpen ? 'is-open' : ''
                  } ${isDetailClosing ? 'is-closing' : ''}`}
                >
                  <div className="w-36 sm:w-44 h-24 sm:h-28 overflow-hidden border border-white/15 shadow-2xl shrink-0 bg-[#021E73]">
                    <img
                      src={activeItem.secondaryImage}
                      alt={activeItem.secondaryCaption}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="pb-1">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-verse-cyan font-semibold">
                      Archivo de Proceso
                    </span>
                    <p className="text-xs text-gray-400 font-light mt-0.5 leading-snug max-w-[210px]">
                      {activeItem.secondaryCaption}
                    </p>
                  </div>
                </div>
              </div>

              {/* Columna Derecha (52%): Fotografía Principal Protagonista (FLIP Shared-Element) + Controles */}
              <div className="relative w-full h-[380px] sm:h-[460px] lg:h-auto lg:w-[52%] shrink-0 order-1 lg:order-2 overflow-hidden bg-[#010824]">
                <div
                  ref={detailImgWrapRef}
                  style={{
                    transform: flipTransform || 'translate3d(0px, 0px, 0) scale(1)',
                    transition:
                      phase === 'opening'
                        ? 'none'
                        : 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)'
                  }}
                  className="w-full h-full will-change-transform"
                >
                  <img
                    src={activeItem.mainImage}
                    alt={activeItem.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#010d36] via-transparent to-black/25 lg:bg-gradient-to-r lg:from-[#010d36]/75 lg:via-transparent lg:to-black/25" />
                </div>

                {/* Botón Cerrar (×) para volver a la tira horizontal */}
                <button
                  type="button"
                  onClick={handleCloseDetail}
                  aria-label="Cerrar ficha y volver a la galería"
                  className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 w-11 h-11 rounded-full bg-[#010d36]/80 hover:bg-verse-orange border border-white/20 text-white flex items-center justify-center transition-all shadow-xl"
                >
                  <X size={20} />
                </button>

                {/* Etiqueta vertical sutil sobre el margen derecho */}
                <span
                  className={`hidden sm:block absolute right-4 top-1/2 -translate-y-1/2 z-20 text-[10px] font-mono uppercase tracking-[0.28em] text-white/75 [writing-mode:vertical-rl] select-none transition-opacity duration-500 ${
                    isDetailOpen && !isDetailClosing ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {activeItem.verticalTag}
                </span>

                {/* Navegación directa entre perfiles (01 + flechas < >) */}
                <div
                  className={`absolute bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 flex items-center gap-2 bg-[#010d36]/85 backdrop-blur-md border border-white/15 px-3 py-2 rounded-full transition-opacity duration-300 ${
                    isDetailOpen && !isDetailClosing ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleStepProfile(-1)}
                    aria-label="Perfil anterior"
                    className="p-1.5 rounded-full hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-xs font-mono font-bold tracking-[0.2em] text-verse-orange px-1.5">
                    {activeItem.number} / {totalStr}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStepProfile(1)}
                    aria-label="Siguiente perfil"
                    className="p-1.5 rounded-full hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
