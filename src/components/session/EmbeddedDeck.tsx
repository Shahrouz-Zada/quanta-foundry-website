'use client';
// =============================================================================
// EmbeddedDeck — Learning Sessions Prototype
// Stays dark (navy/emerald) — it's a screen/presentation surface, not paper
// SECURITY: Only accepts same-domain relative paths starting with "/"
// =============================================================================

import { useState, useRef, useCallback, useEffect } from 'react';
import { Maximize2, Minimize2, AlertCircle, Presentation } from 'lucide-react';
import { useTx } from '@/lib/i18n';

interface Props {
  src?: string;
  title: string;
}

function isSameDomain(src: string): boolean {
  return src.startsWith('/') && !src.startsWith('//');
}

export default function EmbeddedDeck({ src, title }: Props) {
  const tx = useTx();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasError, setHasError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const safeSrc = src && isSameDomain(src) ? src : undefined;

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen not supported — silently ignore
    }
  }, []);

  useEffect(() => {
    const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl border border-[#18242B]/15 overflow-hidden shadow-sm"
    >
      {/* Toolbar — navy chrome */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#08212C] border-b border-white/8">
        <div className="flex items-center gap-2 text-xs">
          <Presentation size={13} className="text-[#D4AF37]" />
          <span className="text-white/70 font-medium">{title}</span>
          {!safeSrc && (
            <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-semibold border border-amber-500/20">
              {tx('Placeholder — deck not yet uploaded')}
            </span>
          )}
        </div>
        {safeSrc && (
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? tx('Exit full screen') : tx('Full screen')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/50 hover:text-white hover:bg-white/8 transition-all duration-200"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            {isFullscreen ? tx('Exit full screen') : tx('Full screen')}
          </button>
        )}
      </div>

      {/* 16:9 iframe container */}
      <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
        {safeSrc && !hasError ? (
          <iframe
            src={`${safeSrc}?embed=true`}
            title={title}
            allowFullScreen
            onError={() => setHasError(true)}
            className="absolute inset-0 w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-presentation"
          />
        ) : (
          /* Placeholder / error state — deep emerald surface */
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#0E3B35]">
            <div className="w-16 h-16 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/20 flex items-center justify-center">
              {hasError ? (
                <AlertCircle size={28} className="text-amber-400" />
              ) : (
                <Presentation size={28} className="text-[#D4AF37]" />
              )}
            </div>
            <div className="text-center px-8">
              <p className="text-white font-semibold text-sm mb-1">
                {hasError ? tx('Unable to load deck') : tx('Teaching deck not yet uploaded')}
              </p>
              <p className="text-xs text-white/40 leading-relaxed max-w-sm">
                {hasError
                  ? tx('The deck file could not be loaded. Please check the file path.')
                  : tx('Place the HTML presentation at /public/courses/finance-data-ai/session-01/deck.html and it will appear here automatically.')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
