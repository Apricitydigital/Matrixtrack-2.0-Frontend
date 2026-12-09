import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DemoBadge } from '../../components/layout/DemoBadge';

const RATE = 0.5; // the source clip is 10 s; half speed gives viewers time to read each scene

export function DemoVideo() {
  const { t } = useTranslation();
  const [reduced] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return (
    <section aria-label={t('video.label')} className="overflow-hidden rounded-card border border-line bg-hero">
      <div className="relative p-4 pt-12 sm:p-8 sm:pt-12">
        <span className="absolute top-3 left-3">
          <DemoBadge />
        </span>
        <video
          src={`${import.meta.env.BASE_URL}demo-video.mp4`}
          aria-label={t('video.label')}
          className="mx-auto aspect-video w-full max-w-4xl rounded-card shadow"
          autoPlay={!reduced}
          muted
          loop
          playsInline
          controls
          preload="metadata"
          // playbackRate resets whenever the media loads, so set it here rather than once
          onLoadedMetadata={(e) => (e.currentTarget.playbackRate = RATE)}
        />
      </div>
    </section>
  );
}
