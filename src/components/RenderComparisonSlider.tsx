import React from 'react';
import { ArchVizImage } from './ArchVizImage';
import { Language } from '../data/projects';

interface RenderComparisonSliderProps {
  lang?: Language;
}

export const RenderComparisonSlider: React.FC<
  RenderComparisonSliderProps
> = () => {
  const imageUrl = '/assets/aistudio/Head08_b523b4c3.jpg';

  return (
    <div className="h-full font-body">
      <div
        data-protected-media="true"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className="overflow-hidden rounded-2xl border border-brand-border relative bg-brand-surface h-[260px] sm:h-[320px] lg:h-[clamp(280px,47vh,460px)] w-full select-none"
      >
        <ArchVizImage
          src={imageUrl}
          alt="Residencial Popular"
          fallbackTitle="Residencial Popular"
          fallbackSubtitle="Escada, PE"
          className="w-full h-full object-cover"
          draggable={false}
        />
        <div className="absolute inset-0 z-10" aria-hidden="true" />
      </div>
    </div>
  );
};
