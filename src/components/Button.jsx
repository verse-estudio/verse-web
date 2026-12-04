import React, { useEffect, useState } from 'react';

// Shared passive scroll detector for mobile speedramp border animation
const scrollSubscribers = new Set();
let scrollTimer = null;
let listenerAttached = false;

function notifyScrollRamp(active) {
  scrollSubscribers.forEach((cb) => cb(active));
}

function attachGlobalScrollRamp() {
  if (listenerAttached || typeof window === 'undefined') return;
  listenerAttached = true;
  window.addEventListener(
    'scroll',
    () => {
      notifyScrollRamp(true);
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => notifyScrollRamp(false), 380);
    },
    { passive: true }
  );
}

const Button = ({ children, primary, mystic, onClick, className = '', type = 'button' }) => {
  const [isScrollRamping, setIsScrollRamping] = useState(false);

  useEffect(() => {
    attachGlobalScrollRamp();
    scrollSubscribers.add(setIsScrollRamping);
    return () => {
      scrollSubscribers.delete(setIsScrollRamping);
    };
  }, []);

  const baseStyle =
    'verse-btn-futuristic px-6 py-3 rounded-full font-bold transform hover:scale-105 active:scale-95 focus:outline-none cursor-pointer tracking-wider text-xs uppercase';

  const variantClass = primary || mystic ? 'verse-btn-primary' : '';
  const mysticPadding = mystic ? 'px-8 py-4 text-sm' : '';
  const scrollRampClass = isScrollRamping ? 'is-scroll-ramp' : '';

  return (
    <button
      type={type}
      onClick={onClick}
      className={`${baseStyle} ${variantClass} ${mysticPadding} ${scrollRampClass} ${className}`}
    >
      {children}
    </button>
  );
};

export default Button;
