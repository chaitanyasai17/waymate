import React, { useEffect, useRef, useState } from 'react';

export function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${Math.min(delay, 240)}ms` }}
      className={`reveal-base ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

/* Signature WayMate detail: quiet route line with hollow origin and filled destination stop */
export function RouteLine({ className = '', compact = false }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
      <span className="h-1.5 w-1.5 rounded-full border border-[#164e3b] bg-transparent flex-shrink-0" />
      <span className={`h-px bg-[#1b1917]/20 ${compact ? 'w-5' : 'w-8'}`} />
      <span className="h-1.5 w-1.5 rounded-full bg-[#164e3b] flex-shrink-0" />
    </span>
  );
}
