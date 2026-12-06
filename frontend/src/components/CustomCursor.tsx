import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

export const CustomCursor: React.FC = () => {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (prefersReduced || isTouch || !cursorRef.current) return;

    const el = cursorRef.current;
    const move = (e: MouseEvent) => {
      gsap.to(el, {
        x: e.clientX,
        y: e.clientY,
        duration: 0.18,
        ease: 'power3.out',
      });
    };

    const grow = () => gsap.to(el, { scale: 2.0, duration: 0.2, ease: 'power2.out' });
    const shrink = () => gsap.to(el, { scale: 1, duration: 0.2, ease: 'power2.out' });

    window.addEventListener('mousemove', move);
    const interactives = document.querySelectorAll('a, button, [data-cursor="hover"]');
    interactives.forEach((node) => {
      node.addEventListener('mouseenter', grow);
      node.addEventListener('mouseleave', shrink);
    });

    return () => {
      window.removeEventListener('mousemove', move);
      interactives.forEach((node) => {
        node.removeEventListener('mouseenter', grow);
        node.removeEventListener('mouseleave', shrink);
      });
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      className="fixed top-0 left-0 w-4 h-4 -ml-2 -mt-2 rounded-full border border-indigo-500/60 bg-indigo-500/10 pointer-events-none z-[9999] hidden md:block"
    />
  );
};
