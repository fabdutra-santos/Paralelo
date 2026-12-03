import React, { useState } from 'react';

interface ArchVizImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export const ArchVizImage: React.FC<ArchVizImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle = 'PARALELO 3D',
  fallbackSubtitle = 'ArchViz Render',
  ...props
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-brand-surface via-brand-dark to-brand-black p-6 text-center select-none overflow-hidden ${className}`}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #232832 1px, transparent 1px), linear-gradient(to bottom, #232832 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <svg
          className="w-10 h-10 text-brand-muted/50 mb-3 relative z-10"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.2}
            d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"
          />
        </svg>
        <span className="text-xs font-mono tracking-widest text-white/80 uppercase relative z-10">
          {fallbackTitle}
        </span>
        <span className="text-[11px] text-brand-muted mt-1 relative z-10">
          {fallbackSubtitle}
        </span>
      </div>
    );
  }

  return (
    <>
      {!isLoaded && (
        <div
          className={`absolute inset-0 bg-brand-surface animate-pulse pointer-events-none`}
        />
      )}
      <img
        src={src}
        alt={alt || fallbackTitle}
        decoding="async"
        referrerPolicy="no-referrer"
        draggable={false}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        onContextMenu={(e) => {
          e.preventDefault();
          props.onContextMenu?.(e);
        }}
        onDragStart={(e) => {
          e.preventDefault();
          props.onDragStart?.(e);
        }}
        className={`select-none pointer-events-none ${className} ${isLoaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500`}
        {...props}
      />
    </>
  );
};
