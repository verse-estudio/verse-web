import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, MessageSquare, ArrowRight } from 'lucide-react';
import Button from '../components/Button';
import DynamicGalaxyScene from '../components/DynamicGalaxyScene';
import Corredor3DView from './Corredor3DView';
import CreemosAlgoJuntosSection from '../components/CreemosAlgoJuntosSection';

const CTA_HEADLINE_WORDS = ['¿Qué', 'historia', 'deseas', 'inmortalizar', 'en', 'el', 'tiempo?'];

const HomeView = ({ setView, onOpenContact }) => {
  const [quickMsg, setQuickMsg] = useState({ name: '', email: '', message: '' });
  const [quickSubmitted, setQuickSubmitted] = useState(false);
  const [ctaRevealed, setCtaRevealed] = useState(false);
  const ctaRef = useRef(null);

  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCtaRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleQuickSubmit = (e) => {
    e.preventDefault();
    if (!quickMsg.email) return;
    setQuickSubmitted(true);
    setTimeout(() => {
      setQuickSubmitted(false);
      setQuickMsg({ name: '', email: '', message: '' });
    }, 4000);
  };

  let globalCharIndex = 0;

  return (
    <div className="animate-fade-in relative overflow-x-clip bg-verse-bg">
      {/* Background bioluminescent ambient nebulas */}
      <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-verse-purple rounded-full mix-blend-screen filter blur-[150px] opacity-25 animate-blob pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 w-[650px] h-[650px] bg-verse-blue rounded-full mix-blend-screen filter blur-[160px] opacity-25 animate-blob animation-delay-2000 pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/3 w-[600px] h-[600px] bg-verse-cyan rounded-full mix-blend-screen filter blur-[150px] opacity-15 pointer-events-none animate-blob animation-delay-4000" />
      
      {/* Glowing tech grid overlay */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none z-0" />

      {/* ========================================================
          SECCIÓN 1: EL DESPERTAR (Hero Limpio + Galaxia Dinámica)
         ======================================================== */}
      <section className="relative min-h-[96vh] flex items-start justify-center overflow-hidden pt-14 sm:pt-16 pb-20 px-4 bg-[#010824]">
        <DynamicGalaxyScene />

        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-[#010824]/45 via-transparent to-verse-bg" />
          <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-[#010824] to-transparent" />
        </div>

        <div className="relative z-10 w-full max-w-4xl mx-auto text-center flex flex-col items-center px-4">
          {/* Espaciador calibrado para alojar el Rostro 3D y el logotipo blanco de VERSE sin superposición */}
          <div className="w-full h-[355px] sm:h-[420px] md:h-[465px] pointer-events-none flex items-center justify-center" />
          <h1 className="sr-only">VERSE</h1>

          {/* Eslogan Oficial de la Marca */}
          <h2 className="text-xs sm:text-sm md:text-base font-bold uppercase tracking-[0.25em] text-white/95 mb-2.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
            Narrando historias, conectando universos
          </h2>

          {/* Frase corta descriptiva */}
          <p className="text-xs sm:text-sm text-blue-100/85 font-light tracking-wide max-w-lg mb-8 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
            Estudio creativo de producción audiovisual y estrategias digitales.
          </p>

          {/* Acciones principales */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center w-full sm:w-auto">
            <Button 
              primary 
              onClick={() => {
                const el = document.getElementById('corredor-home-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
                else setView('corredor');
              }} 
              className="px-8 py-3.5 text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(237,98,46,0.45)]"
            >
              <span>Vivir la Experiencia</span>
              <ArrowRight size={16} />
            </Button>
            <Button 
              onClick={onOpenContact} 
              className="px-8 py-3.5 text-xs uppercase tracking-wider flex items-center justify-center gap-2 border-verse-blue/50 hover:border-verse-cyan bg-verse-navy/40 backdrop-blur-md"
            >
              <MessageSquare size={16} />
              <span>Conectar con el Estudio</span>
            </Button>
          </div>
        </div>
      </section>

      {/* ========================================================
          SECCIÓN 2: CORREDOR 3D - GALERÍA INMERSIVA (Scrollytelling Orgánico)
         ======================================================== */}
      <div id="corredor-home-section" className="relative z-10">
        <Corredor3DView setView={setView} embedded />
      </div>

      {/* ========================================================
          SECCIÓN 3: CREEMOS ALGO JUNTOS (Editorial Asimétrico sin Tarjetas)
         ======================================================== */}
      <CreemosAlgoJuntosSection onOpenContact={onOpenContact} />

      {/* ========================================================
          SECCIÓN 4: EL DESENLACE (Directo sobre el fondo + Split-Text Blur)
         ======================================================== */}
      <section ref={ctaRef} className="py-24 sm:py-32 px-4 relative z-10 text-center">
        <div className="relative max-w-4xl mx-auto">
          {/* Resplandor ambiental sutil detrás del texto */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-verse-orange/15 via-verse-yellow/15 to-verse-cyan/15 rounded-full blur-[110px] pointer-events-none" />

          <div className="relative z-10 space-y-6">
            {/* Título principal con animación Split-Text por letra y difuminado blur */}
            <h1
              aria-label="¿Qué historia deseas inmortalizar en el tiempo?"
              className="text-3xl sm:text-5xl lg:text-6xl font-black text-white font-sans leading-tight"
            >
              {CTA_HEADLINE_WORDS.map((word, wIdx) => {
                const chars = Array.from(word);
                return (
                  <span key={wIdx} className="inline-block whitespace-nowrap mr-[0.26em]">
                    {chars.map((ch, cIdx) => {
                      const idx = globalCharIndex++;
                      const isDecorativeStart = wIdx === 0 && (cIdx === 0 || cIdx === 1);
                      return (
                        <span
                          key={cIdx}
                          aria-hidden="true"
                          style={{ transitionDelay: `${idx * 22}ms` }}
                          className={`split-blur-char ${ctaRevealed ? 'is-revealed' : ''} ${
                            isDecorativeStart
                              ? 'font-decorative text-4xl sm:text-6xl lg:text-7xl text-verse-yellow font-normal'
                              : ''
                          }`}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                );
              })}
            </h1>

            {/* Copy resumido y directo */}
            <p className="text-gray-300 text-sm sm:text-base md:text-lg font-light leading-relaxed max-w-xl mx-auto">
              Hagamos realidad tu próximo proyecto audiovisual, fotográfico o de marca.
            </p>

            {/* Interacción rápida */}
            <div className="pt-4 max-w-lg mx-auto">
              {!quickSubmitted ? (
                <form onSubmit={handleQuickSubmit} className="flex flex-col sm:flex-row gap-3">
                  <input 
                    type="email" 
                    required
                    value={quickMsg.email}
                    onChange={(e) => setQuickMsg({ ...quickMsg, email: e.target.value })}
                    placeholder="Tu correo electrónico..."
                    className="flex-1 bg-verse-darkBlue/80 border border-white/15 rounded-full py-4 px-6 text-white text-sm focus:outline-none focus:border-verse-cyan focus:ring-1 focus:ring-verse-cyan transition-all placeholder:text-gray-400"
                  />
                  <Button 
                    type="submit"
                    primary 
                    className="px-8 py-4 whitespace-nowrap text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(237,98,46,0.6)]"
                  >
                    Comencemos ahora
                  </Button>
                </form>
              ) : (
                <div className="glass-panel p-4 rounded-full border border-verse-cyan/40 text-verse-cyan text-xs font-bold font-mono tracking-wider flex items-center justify-center gap-2 animate-fade-in">
                  <Sparkles size={16} className="text-verse-yellow animate-spin" />
                  <span>¡Conexión iniciada! Te contactaremos pronto.</span>
                </div>
              )}
              
              <p className="text-xs text-gray-400 mt-4 font-light">
                ¿Prefieres escribirnos directo?{' '}
                <button 
                  onClick={onOpenContact} 
                  className="text-verse-yellow font-bold underline hover:text-white transition-colors"
                >
                  Abre el contacto completo
                </button>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeView;
