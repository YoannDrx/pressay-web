import type { CSSProperties } from "react";
import { CheckGlyph } from "@/components/landing/glyphs";
import { Keys } from "@/components/landing/keys";
import { shortcuts, type LandingCopy, type Locale, type Platform } from "@/lib/content";

const bars = [18, 34, 58, 39, 77, 53, 87, 45, 68, 31, 74, 92, 61, 38, 70, 48, 82, 56, 28, 64, 43, 76];

type Scene = LandingCopy["hero"]["scenes"][number];

/**
 * "Press, speak, it's written" as a pinned scroll story. Each chapter moves
 * the stage one step: the shortcut opens listening, the words write
 * themselves as the visitor scrolls, the result is confirmed, then the card
 * turns over to show the same gesture on a PC. Without motion every chapter
 * is listed and both windows show their finished text.
 */
export function Story({ locale, text, hero, windowsAvailable }: {
  locale: Locale;
  text: LandingCopy["how"];
  hero: LandingCopy["hero"];
  windowsAvailable: boolean;
}) {
  const chapters = [...text.steps, ...(windowsAvailable ? [text.platforms] : [])];
  const [mac, pc] = hero.scenes as unknown as [Scene, Scene];
  return (
    <section className="story" id="how" aria-labelledby="how-title" data-scroll="pin" data-scenes={chapters.length} data-scene={chapters.length - 1}>
      <div className="story-sticky">
        <div className="story-aurora" aria-hidden="true" />
        <div className="story-grid shell">
          <div className="story-copy">
            <h2 id="how-title">{text.title}</h2>
            <p className="story-intro">{text.intro}</p>
            <ol className="story-chapters">
              {chapters.map((chapter, index) => (
                <li className="story-chapter" data-step={index} key={chapter.title}>
                  <span className="story-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <h3>{chapter.title}</h3>
                  <p>{chapter.body}</p>
                  {index === 0 ? (
                    <div className="story-keys">
                      <span>{text.onMac}</span><Keys keys={shortcuts[locale].macos.dictate} />
                      <span>{text.onPc}</span><Keys keys={shortcuts[locale].windows.dictate} />
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
            <div className="story-progress" aria-hidden="true">{chapters.map((chapter) => <i key={chapter.title} />)}</div>
          </div>
          <div className="stage" role="img" aria-label={text.stageLabel} data-tilt>
            <div className="stage-glow" aria-hidden="true" />
            <div className="stage-card">
              <StageFace platform="macos" scene={mac} keys={shortcuts[locale].macos.dictate} status={hero.status} local={hero.local} />
              {windowsAvailable && pc ? (
                <StageFace platform="windows" scene={pc} keys={shortcuts[locale].windows.dictate} status={hero.status} local={hero.local} />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StageFace({ platform, scene, keys, status, local }: {
  platform: Platform;
  scene: Scene;
  keys: readonly string[];
  status: LandingCopy["hero"]["status"];
  local: string;
}) {
  const words = scene.text.split(" ");
  return (
    <div className={`stage-face face-${platform}`} aria-hidden="true">
      <div className="window">
        <div className="window-bar">
          {platform === "macos" ? <span className="window-dots"><i /><i /><i /></span> : null}
          <strong>{scene.app}</strong>
          {platform === "windows" ? <span className="window-controls"><i /><i /><i /></span> : null}
        </div>
        <div className="window-meta">{scene.field}</div>
        <p className="window-text">
          {words.map((word, index) => (
            <span key={index} style={{ "--wn": (index + 0.5) / words.length } as CSSProperties}>{word} </span>
          ))}
          <i className="caret" />
        </p>
      </div>
      <div className="hud">
        <span className="hud-keys">{keys.map((key) => <span className="hud-key" key={key}>{key}</span>)}</span>
        <span className="hud-wave">{bars.map((height, index) => <i key={index} style={{ "--h": `${height}%`, "--i": index } as CSSProperties} />)}</span>
        <span className="hud-status">
          <span data-state="idle">{status.idle}</span>
          <span data-state="listening">{status.listening}</span>
          <span data-state="written"><CheckGlyph />{status.written} · {scene.app}</span>
        </span>
        <span className="hud-route">{local}</span>
      </div>
    </div>
  );
}
