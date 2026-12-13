'use client';
import { useRef, useState } from 'react';

/** The 60-second tour in a phone frame: plays muted on its own, tap for sound. */
export function TourVideo() {
  const v = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const toggle = () => {
    const el = v.current; if (!el) return;
    if (muted) { el.currentTime = 0; el.muted = false; el.play(); } else el.muted = true;
    setMuted(!muted);
  };
  return (
    <div className="L-tour" onClick={toggle}>
      <video ref={v} src="/landing/tour.mp4" poster="/landing/tour.webp" autoPlay muted loop playsInline preload="metadata" />
      <button type="button" aria-label={muted ? 'Play with sound' : 'Mute'}>{muted ? '🔊 Tap for sound' : '🔇 Mute'}</button>
    </div>
  );
}
