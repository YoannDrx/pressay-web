import type { CSSProperties } from "react";
import { PlatformGlyph } from "@/components/landing/glyphs";
import { MotionToggle } from "@/components/landing/motion";
import { copy, type LandingCopy, type Locale, type Platform } from "@/lib/content";

/**
 * Cinematic opening: the promise in very large type, two floating keycaps and
 * the voice field (WebGL, started on the first gesture). Scrolling through
 * the hero turns the waveform into the mantra, written in dots, before the
 * story takes over. A CSS dotted mantra stands in when WebGL is unavailable.
 */
export function Hero({ locale, text, platform, windowsAvailable }: {
  locale: Locale;
  text: LandingCopy["hero"];
  platform: Platform;
  windowsAvailable: boolean;
}) {
  // Never offer a Windows download before a release ships its installers.
  const primary: Platform = windowsAvailable ? platform : "macos";
  const other: Platform = primary === "macos" ? "windows" : "macos";
  const [first, second] = text.title;
  return (
    <section className="hero" aria-labelledby="hero-title" data-scroll="pin">
      <div className="hero-stage">
        <div className="hero-aurora" aria-hidden="true" />
        <canvas className="voice-field" aria-hidden="true" data-mantra={text.mantra.join("|")} />
        <p className="hero-mantra" aria-hidden="true">{text.mantra.map((line) => <span key={line}>{line}</span>)}</p>
        <div className="hero-voice" aria-hidden="true">
          {Array.from({ length: 24 }, (_, index) => <i key={index} style={{ "--i": index, "--h": `${10 + ((index * 7) % 26)}px` } as CSSProperties} />)}
        </div>
        <div className="hero-key key-left" aria-hidden="true"><span>⌥</span><small>option</small></div>
        <div className="hero-key key-right" aria-hidden="true"><span>ctrl</span></div>
        <div className="hero-copy">
          <p className="hero-platforms">{text.platforms}</p>
          <h1 id="hero-title">
            <span className="hero-line"><span>{first}</span></span>{" "}
            <span className="hero-line hero-line-voice"><span>{second}</span></span>
          </h1>
          <p className="hero-lede">{text.lede}</p>
          <div className="hero-actions">
            <a className="button button-primary button-large" data-magnet href={`/${locale}/download#${primary}`}>
              <PlatformGlyph platform={primary} />
              {copy[locale].download[primary]}
            </a>
            {windowsAvailable ? (
              <a className="hero-other" href={`/${locale}/download#${other}`}>
                <PlatformGlyph platform={other} />
                {text.also[primary]}
              </a>
            ) : (
              <span className="hero-other">{text.windowsSoon}</span>
            )}
          </div>
          <p className="hero-free">{text.free}</p>
        </div>
        <div className="hero-foot">
          <a className="scroll-invite" href="#how" aria-label={text.scrollInvite}>
            <span aria-hidden="true">{text.scrollInvite}</span>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3v10M4 9l4 4 4-4" /></svg>
          </a>
          <MotionToggle pauseLabel={text.motion.pause} playLabel={text.motion.play} />
        </div>
      </div>
    </section>
  );
}
