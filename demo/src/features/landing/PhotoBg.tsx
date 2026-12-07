import type { Landmark } from '../../data/landmarks';

/** Blurred landmark photo behind a section, with a tint so text on top keeps at least 4.5:1.
 * The parent needs `relative isolate`. The tint alone is the fallback while the photo loads. */
export function PhotoBg({ photo, tone }: { photo: Landmark; tone: 'dark' | 'light' }) {
  return (
    <div aria-hidden="true" className={`absolute inset-0 -z-10 overflow-hidden ${tone === 'dark' ? 'bg-navy' : 'bg-page'}`}>
      <img src={photo.file} alt="" loading="lazy" decoding="async" className="parallax size-full scale-110 object-cover blur-[6px]" />
      <div className={`absolute inset-0 ${tone === 'dark' ? 'bg-[#0f2230]/75' : 'bg-page/90'}`} />
    </div>
  );
}
