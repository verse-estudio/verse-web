import React from 'react';
import { Instagram, Youtube, Music, Lock, Mail, Phone } from 'lucide-react';

const Footer = ({ setView, onOpenContact }) => {
  const navigateTo = (newView) => {
    setView(newView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-verse-darkBlue py-14 sm:py-16 px-6 border-t border-white/5 relative overflow-hidden mt-auto">
      {/* Bioluminescent footer background element */}
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-verse-orange rounded-full mix-blend-screen filter blur-[128px] opacity-15 pointer-events-none" />
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-verse-purple rounded-full mix-blend-screen filter blur-[128px] opacity-10 pointer-events-none" />

      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 lg:gap-12 items-start text-center md:text-left relative z-10">
        
        {/* About Column */}
        <div className="md:col-span-5 flex flex-col items-center md:items-start space-y-5">
          <div className="flex items-center gap-3.5 cursor-pointer group select-none" onClick={() => navigateTo('home')}>
            <div className="relative flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              <img 
                src="/assets/logo/official_isotipo_cara.webp" 
                alt="VERSE Cara Logo" 
                className="h-11 w-11 object-contain drop-shadow-[0_0_10px_rgba(30,207,248,0.3)]"
              />
            </div>
            <img 
              src="/assets/logo/official_logotipo_white.webp" 
              alt="VERSE" 
              className="h-5 object-contain opacity-95 group-hover:opacity-100 transition-opacity"
            />
          </div>
          
          <p className="text-gray-400 text-sm leading-relaxed max-w-sm font-light">
            Estudio creativo que fusiona arte, tecnología y misticismo para narrar historias mediante experiencias audiovisuales. Transformamos identidades en relatos que trascienden.
          </p>
          
          {/* Canales activos integrados */}
          <div className="space-y-2.5 w-full flex flex-col items-center md:items-start">
            <span className="text-[10px] uppercase font-mono text-gray-400 tracking-[0.22em]">
              Canales Activos · VERSE Estudio
            </span>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <a 
                href="https://instagram.com" 
                target="_blank" 
                rel="noreferrer" 
                aria-label="Instagram"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300 hover:text-white hover:border-verse-orange hover:bg-verse-orange/15 transition-all duration-300"
              >
                <Instagram size={15} className="text-verse-orange" />
                <span>Instagram</span>
              </a>
              <a 
                href="https://tiktok.com" 
                target="_blank" 
                rel="noreferrer" 
                aria-label="TikTok"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300 hover:text-white hover:border-verse-cyan hover:bg-verse-cyan/15 transition-all duration-300"
              >
                <Music size={15} className="text-verse-cyan" />
                <span>TikTok</span>
              </a>
              <a 
                href="https://youtube.com" 
                target="_blank" 
                rel="noreferrer" 
                aria-label="YouTube"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300 hover:text-white hover:border-verse-purple hover:bg-verse-purple/15 transition-all duration-300"
              >
                <Youtube size={15} className="text-verse-purple" />
                <span>YouTube</span>
              </a>
            </div>
          </div>
        </div>

        {/* Links Column */}
        <div className="md:col-span-3 flex flex-col items-center md:items-start">
          <h4 className="text-white font-bold text-sm tracking-widest uppercase mb-5 font-serif text-verse-cyan">UNIVERSOS</h4>
          <ul className="space-y-3 text-gray-400 text-sm font-light">
            <li>
              <button onClick={() => navigateTo('estudio')} className="hover:text-verse-yellow transition-colors md:hover:translate-x-1 duration-300">
                Verse Estudio
              </button>
            </li>
            <li>
              <button onClick={() => navigateTo('experiencias')} className="hover:text-verse-yellow transition-colors md:hover:translate-x-1 duration-300">
                Experiencias Verse
              </button>
            </li>
            <li>
              <button onClick={() => navigateTo('corredor')} className="hover:text-verse-yellow transition-colors md:hover:translate-x-1 duration-300">
                Corredor 3D
              </button>
            </li>
            <li>
              <button onClick={() => navigateTo('tienda')} className="hover:text-verse-yellow transition-colors md:hover:translate-x-1 duration-300">
                Tienda Verse
              </button>
            </li>
            <li>
              <button onClick={onOpenContact} className="hover:text-verse-yellow transition-colors md:hover:translate-x-1 duration-300">
                Contacto
              </button>
            </li>
          </ul>
        </div>

        {/* Contact Column */}
        <div className="md:col-span-4 flex flex-col items-center md:items-start">
          <h4 className="text-white font-bold text-sm tracking-widest uppercase mb-5 font-serif text-verse-orange">CONTACTO</h4>
          <ul className="space-y-3.5 text-gray-400 text-sm font-light flex flex-col items-center md:items-start">
            <li>La Paz, Bolivia</li>
            <li>
              <a
                href="mailto:conexion.verse@gmail.com"
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <Mail size={14} className="text-verse-orange shrink-0" />
                <span>conexion.verse@gmail.com</span>
              </a>
            </li>
            <li className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <a
                href="tel:+59168006660"
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <Phone size={14} className="text-verse-cyan shrink-0" />
                <span>+591 68006660</span>
              </a>
              <span className="text-gray-600">·</span>
              <a 
                href="https://wa.me/59168006660" 
                target="_blank" 
                rel="noreferrer" 
                className="text-verse-cyan hover:text-white transition-colors text-xs font-mono font-semibold"
                title="Chatear en WhatsApp"
              >
                WhatsApp
              </a>
            </li>
            <li className="text-xs text-gray-500 italic pt-3 border-t border-white/5 w-full max-w-xs md:max-w-none">
              “Si pudieras escribir un mensaje en el tiempo, ¿qué dirías?”
            </li>
          </ul>
        </div>

      </div>

      {/* Footer Bottom */}
      <div className="max-w-6xl mx-auto mt-12 pt-8 border-t border-white/10 text-center text-xs text-gray-500 flex flex-col sm:flex-row justify-between items-center gap-4 relative z-10">
        <p>© 2026 VERSE Estudio Creativo • Creado para conectar universos y trascender cada encuentro.</p>
        <p className="flex gap-4 text-xs items-center justify-center">
          <a href="#" className="hover:text-white transition-colors">Políticas de Privacidad</a>
          <span>|</span>
          <a href="#" className="hover:text-white transition-colors">Términos de Servicio</a>
          <span>|</span>
          <button 
            onClick={() => navigateTo('oficina')} 
            className="hover:text-verse-orange transition-all duration-300 flex items-center gap-1 group/lock opacity-20 hover:opacity-100 focus:outline-none"
            title="Consola de Socios"
          >
            <Lock size={10} className="group-hover/lock:scale-110 transition-transform" />
          </button>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
