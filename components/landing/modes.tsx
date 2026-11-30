import { ArrowGlyph } from "@/components/landing/glyphs";
import { ModeOrbit } from "@/components/landing/mode-orbit";
import type { LandingCopy, Locale } from "@/lib/content";

export function Modes({ locale, text }: { locale: Locale; text: LandingCopy["modes"] }) {
  return (
    <section className="modes" id="modes" aria-labelledby="modes-title" data-scroll>
      <div className="planet-glow" aria-hidden="true" />
      <div className="shell modes-layout">
        <div className="modes-head" data-reveal>
          <h2 id="modes-title">{text.title}</h2>
          <p>{text.body}</p>
          <p className="modes-note">{text.note}</p>
          <a className="text-arrow" href={`/${locale}/pricing`}>{text.link}<ArrowGlyph /></a>
        </div>
        <ModeOrbit
          rows={text.rows}
          label={locale === "fr" ? "Modes Pressay" : "Pressay modes"}
          spokenLabel={text.spokenLabel}
          spoken={text.spoken}
          outputLabel={text.outputLabel}
        />
      </div>
    </section>
  );
}
