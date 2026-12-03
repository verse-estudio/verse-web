import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, X, Sparkles, Film, Camera, Layers, Mail, Phone, MessageSquare } from 'lucide-react';
import Button from './Button';

const SERVICES = [
  {
    id: 'audiovisual',
    number: '01',
    title: 'Producción Audiovisual',
    subtitle: 'Cine · Dirección · Postproducción',
    shortDesc: 'Rodajes cinematográficos, dirección creativa y piezas audiovisuales pensadas para emocionar y perdurar.',
    fullDesc:
      'Concebimos y ejecutamos producciones audiovisuales de principio a fin: desde el guion, la semiótica visual y la dirección de fotografía hasta el montaje, diseño sonoro y corrección de color cinematográfica.',
    deliverables: [
      'Dirección estratégica y guion narrativo',
      'Rodaje cinematográfico y diseño lumínico',
      'Edición, color grading y piezas para redes/cine'
    ],
    image: '/assets/corredor/17-busca-la-luz.webp',
    accent: 'text-verse-cyan',
    borderGlow: 'hover:border-verse-cyan/50 hover:shadow-[0_20px_60px_rgba(30,207,248,0.18)]',
    icon: Film,
    layoutClass: 'lg:col-span-4 lg:mt-0',
    imageHeight: 'h-48 sm:h-52 lg:h-56'
  },
  {
    id: 'fotografia',
    number: '02',
    title: 'Fotografía Conceptual',
    subtitle: 'Dirección de Arte · Retrato · Narrativa',
    shortDesc: 'Imágenes autorales cargadas de simbolismo, luz intencional y estética editorial.',
    fullDesc:
      'Diseñamos sesiones fotográficas conceptuales y editoriales donde cada encuadre cuenta una historia. Ideal para artistas, proyectos culturales, campañas visuales y marcas que buscan una estética inconfundible.',
    deliverables: [
      'Dirección de arte y moodboard conceptual',
      'Retrato autoral, editorial y documentación cultural',
      'Retoque fino y optimización para web e impresión'
    ],
    image: '/assets/corredor/01-no-existe-nada-mas.webp',
    accent: 'text-verse-orange',
    borderGlow: 'hover:border-verse-orange/50 hover:shadow-[0_20px_60px_rgba(237,98,46,0.2)]',
    icon: Camera,
    layoutClass: 'lg:col-span-4 lg:mt-7',
    imageHeight: 'h-48 sm:h-52 lg:h-56'
  },
  {
    id: 'branding',
    number: '03',
    title: 'Branding y Digitalización de Marca',
    subtitle: 'Identidad · Storytelling · Ecosistema Digital',
    shortDesc: 'Identidades visuales sólidas y experiencias digitales diseñadas para destacar en el universo actual.',
    fullDesc:
      'Construimos marcas con alma y coherencia estratégica: identidad visual, narrativa de marca, sistemas gráficos y presencia web moderna que convierte tu propósito en una experiencia digital memorable.',
    deliverables: [
      'Identidad visual, sistema gráfico y storytelling',
      'Estrategia de contenido y posicionamiento digital',
      'Diseño y desarrollo de experiencias web a medida'
    ],
    image: '/assets/corredor/24-verse-es-el-camino.webp',
    accent: 'text-verse-yellow',
    borderGlow: 'hover:border-verse-yellow/50 hover:shadow-[0_20px_60px_rgba(255,210,19,0.18)]',
    icon: Layers,
    layoutClass: 'lg:col-span-4 lg:mt-2',
    imageHeight: 'h-48 sm:h-52 lg:h-56'
  }
];

const HEADLINE_WORDS = [
  { text: 'Creemos', delay: '0s', accent: false },
  { text: 'algo', delay: '0.6s', accent: true },
  { text: 'juntos', delay: '1.2s', accent: false }
];

export default function CreemosAlgoJuntosSection({ onOpenContact }) {
  const sectionRef = useRef(null);
  const innerRef = useRef(null);
  const canvasRef = useRef(null);
  const headlineRef = useRef(null);
  const wordRefs = useRef([]);

  const [inView, setInView] = useState(false);
  const [cardsVisible, setCardsVisible] = useState(false);
  const [activeService, setActiveService] = useState(null);

  const pointerRef = useRef({ x: -9999, y: -9999, active: false });

  // Efecto 3D parallax + zoom-in continuo al salir del corredor hacia esta sección
  useEffect(() => {
    const section = sectionRef.current;
    const inner = innerRef.current;
    if (!section || !inner) return;

    let rafId = null;
    const updateParallax = () => {
      rafId = null;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // p = 0 cuando la sección apenas entra abajo, p = 1 cuando se asienta en pantalla
      const raw = (vh - rect.top) / (vh * 0.72);
      const p = Math.max(0, Math.min(1, raw));
      const eased = 1 - Math.pow(1 - p, 2.4);
      const scale = 0.86 + eased * 0.14;
      const ty = (1 - eased) * 56;
      const rx = (1 - eased) * 7;
      inner.style.transform = `perspective(1200px) translate3d(0px, ${ty.toFixed(1)}px, 0px) rotateX(${rx.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      inner.style.opacity = String((0.25 + eased * 0.75).toFixed(3));
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Revelado secuencial: primero el título flotante, luego las 3 piezas editoriales
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let cardTimer = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          cardTimer = setTimeout(() => setCardsVisible(true), 280);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (cardTimer) clearTimeout(cardTimer);
    };
  }, []);

  // Partículas con interacción magnética hacia el cursor (pausa fuera de viewport)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = headlineRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    let animId = null;
    let isVisible = false;
    let width = 0;
    let height = 0;

    const colors = ['#1ECFF8', '#003FF6', '#ed622e', '#ffffff'];
    const PARTICLE_COUNT = window.innerWidth < 768 ? 34 : 62;

    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * 800,
      y: Math.random() * 260,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      size: Math.random() * 2.1 + 0.9,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: Math.random() * 0.55 + 0.25
    }));

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(300, rect.width);
      height = Math.max(200, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles.forEach((p) => {
        if (p.x > width) p.x = Math.random() * width;
        if (p.y > height) p.y = Math.random() * height;
      });
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      if (!isVisible) return;
      animId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, width, height);

      const ptr = pointerRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Atracción magnética suave hacia el cursor
        if (ptr.active) {
          const dx = ptr.x - p.x;
          const dy = ptr.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8 && dist < 170) {
            const force = (1 - dist / 170) * 0.28;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        // Fricción y deriva flotante
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.x += p.vx + Math.sin(performance.now() * 0.0007 + i) * 0.12;
        p.y += p.vy + Math.cos(performance.now() * 0.0006 + i) * 0.12;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const visObserver = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !animId) {
          animId = requestAnimationFrame(draw);
        } else if (!isVisible && animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      },
      { threshold: 0.05 }
    );
    visObserver.observe(container);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      visObserver.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Magnetismo suave de las palabras flotantes del título con el cursor
  const handleHeadlineMouseMove = (e) => {
    const container = headlineRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true
    };

    wordRefs.current.forEach((wordEl) => {
      if (!wordEl) return;
      const wRect = wordEl.getBoundingClientRect();
      const cx = wRect.left + wRect.width / 2;
      const cy = wRect.top + wRect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 260) {
        const pull = (1 - dist / 260) * 16;
        const tx = (dx / (dist || 1)) * pull;
        const ty = (dy / (dist || 1)) * pull;
        wordEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      } else {
        wordEl.style.transform = 'translate3d(0px, 0px, 0)';
      }
    });
  };

  const handleHeadlineMouseLeave = () => {
    pointerRef.current.active = false;
    wordRefs.current.forEach((wordEl) => {
      if (wordEl) wordEl.style.transform = 'translate3d(0px, 0px, 0)';
    });
  };

  // Cerrar modal de servicio con ESC y bloquear scroll mientras esté abierto
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveService(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!activeService) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeService]);

  return (
    <section
      ref={sectionRef}
      className="py-16 sm:py-20 px-4 sm:px-6 relative z-10 border-t border-white/5 bg-verse-navy/35 overflow-hidden"
    >
      <div ref={innerRef} className="max-w-6xl mx-auto will-change-transform origin-top">
        {/* 1. ENCABEZADO FLOTANTE MAGNÉTICO CON PARTÍCULAS (APARECE PRIMERO) */}
        <div
          ref={headlineRef}
          onMouseMove={handleHeadlineMouseMove}
          onMouseLeave={handleHeadlineMouseLeave}
          className={`relative py-8 sm:py-10 mb-8 sm:mb-10 flex flex-col items-center text-center transition-all duration-700 ease-out ${
            inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          />

          <h2 className="relative z-10 flex flex-wrap justify-center items-baseline gap-x-4 sm:gap-x-6 gap-y-2 text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-none select-none">
            {HEADLINE_WORDS.map((word, idx) => (
              <span
                key={word.text}
                ref={(el) => {
                  wordRefs.current[idx] = el;
                }}
                className="inline-block transition-transform duration-300 ease-out will-change-transform"
              >
                <span
                  style={{ animationDelay: word.delay }}
                  className={`inline-block animate-float ${
                    word.accent
                      ? 'font-tan font-normal text-verse-cyan drop-shadow-[0_0_28px_rgba(30,207,248,0.45)]'
                      : 'text-white drop-shadow-[0_12px_30px_rgba(0,0,0,0.65)]'
                  }`}
                >
                  {word.text}
                </span>
              </span>
            ))}
          </h2>

          <p className="relative z-10 text-gray-300 font-light text-xs sm:text-sm md:text-base max-w-xl mt-4 leading-relaxed">
            Una curaduría de servicios audiovisuales, fotográficos y de marca diseñados para transformar tu visión en un universo con identidad propia.
          </p>
        </div>

        {/* 2. GRID EDITORIAL ASIMÉTRICO COMPACTO: LAS 3 OPCIONES EN UN MISMO PANEL */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {SERVICES.map((service, idx) => {
            const Icon = service.icon;
            return (
              <article
                key={service.id}
                onClick={() => setActiveService(service)}
                style={{ transitionDelay: `${idx * 120}ms` }}
                className={`group cursor-pointer relative rounded-[28px] overflow-hidden border border-white/10 bg-[#020f3a]/70 backdrop-blur-md transition-all duration-700 ease-out ${service.layoutClass} ${service.borderGlow} ${
                  cardsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                }`}
              >
                {/* Fotografía editorial */}
                <div className={`relative w-full overflow-hidden ${service.imageHeight}`}>
                  <img
                    src={service.image}
                    alt={`${service.title} — ${service.subtitle} | VERSE Estudio`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#010b2c] via-[#010b2c]/35 to-transparent" />

                  {/* Número editorial superior izquierdo */}
                  <div className="absolute top-5 left-5 flex items-center gap-2.5">
                    <span className="px-3 py-1 rounded-full bg-[#01081f]/75 backdrop-blur-md border border-white/15 text-[11px] font-mono tracking-widest text-white">
                      {service.number}
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#01081f]/75 backdrop-blur-md border border-white/15 flex items-center justify-center">
                      <Icon size={15} className={service.accent} />
                    </span>
                  </div>

                  {/* Indicador de ventana emergente */}
                  <div className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition-all duration-300 group-hover:bg-verse-orange group-hover:border-verse-orange group-hover:scale-110">
                    <ArrowUpRight size={17} />
                  </div>
                </div>

                {/* Pie editorial de la tarjeta */}
                <div className="p-5 sm:p-6 flex flex-col gap-1.5">
                  <span className={`text-[10px] font-mono uppercase tracking-[0.2em] font-bold ${service.accent}`}>
                    {service.subtitle}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-serif font-bold text-white leading-tight group-hover:text-verse-cyan transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-gray-300 text-xs font-light leading-relaxed mt-0.5">
                    {service.shortDesc}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* VENTANA EMERGENTE DE COTIZACIÓN Y CONTACTO (Portal en document.body) */}
      {activeService &&
        createPortal(
          <div
            onClick={() => setActiveService(null)}
            className="fixed inset-0 z-50 bg-[#01081f]/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-verse-cyan/35 bg-[#02113e]/95 shadow-[0_30px_90px_rgba(0,0,0,0.85)] grid md:grid-cols-12"
            >
              <button
                type="button"
                onClick={() => setActiveService(null)}
                aria-label="Cerrar ventana de cotización"
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/45 hover:bg-white/15 text-white transition-colors"
              >
                <X size={18} />
              </button>

              <div className="md:col-span-5 h-52 md:h-auto relative">
                <img
                  src={activeService.image}
                  alt={`${activeService.title} — ${activeService.subtitle} | VERSE Estudio`}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#02113e] via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#02113e]/75" />
              </div>

              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
                <span className={`text-[11px] font-mono uppercase tracking-[0.22em] font-bold mb-1.5 ${activeService.accent}`}>
                  Cotización · {activeService.number} · {activeService.subtitle}
                </span>
                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-3">
                  {activeService.title}
                </h3>
                <p className="text-sm text-gray-300 font-light leading-relaxed mb-4">
                  {activeService.fullDesc}
                </p>

                <ul className="space-y-2 mb-6">
                  {activeService.deliverables.map((item) => (
                    <li key={item} className="text-xs text-blue-100/85 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-verse-orange shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4 border-t border-white/10 space-y-3">
                  <Button
                    primary
                    onClick={() => {
                      setActiveService(null);
                      if (onOpenContact) onOpenContact();
                    }}
                    className="w-full py-3 text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <MessageSquare size={15} />
                    <span>Enviar un mensaje</span>
                  </Button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={`https://wa.me/59168006660?text=${encodeURIComponent(`Hola VERSE, quiero cotizar el servicio de ${activeService.title}.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-verse-cyan/15 border border-white/10 hover:border-verse-cyan/40 text-xs text-gray-200 hover:text-white flex items-center justify-center gap-2 transition-all"
                    >
                      <Phone size={14} className="text-verse-cyan shrink-0" />
                      <span>WhatsApp · +591 68006660</span>
                    </a>
                    <a
                      href={`mailto:conexion.verse@gmail.com?subject=${encodeURIComponent(`Cotización: ${activeService.title}`)}`}
                      className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-verse-orange/15 border border-white/10 hover:border-verse-orange/40 text-xs text-gray-200 hover:text-white flex items-center justify-center gap-2 transition-all"
                    >
                      <Mail size={14} className="text-verse-orange shrink-0" />
                      <span>conexion.verse@gmail.com</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
