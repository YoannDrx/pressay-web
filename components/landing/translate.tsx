import type { CSSProperties } from "react";
import { Keys, Wave } from "@/components/landing/keys";
import { shortcuts, type LandingCopy, type Locale } from "@/lib/content";

function Words({ sentence }: { sentence: string }) {
  const words = sentence.split(" ");
  return words.map((word, index) => (
    <span key={index} style={{ "--wn": (index + 0.5) / words.length } as CSSProperties}>{word} </span>
  ));
}

/**
 * "Dictate and translate": while the section is pinned, a beam sweeps the
 * spoken French sentence and the English one writes itself underneath, word
 * by word, in step with the scroll. Without motion both sentences are simply
 * shown.
 */
export function Translate({ locale, text }: { locale: Locale; text: LandingCopy["translate"] }) {
  const fr = locale === "fr";
  return (
    <section className="translate" id="translate" aria-labelledby="translate-title" data-scroll="pin">
      <div className="translate-sticky">
        <div className="translate-aurora" aria-hidden="true" />
        <div className="shell translate-layout">
          <div className="translate-head" data-reveal>
            <h2 id="translate-title">{text.title}</h2>
            <p>{text.body}</p>
            <div className="translate-shortcut">
              <span><small>Mac</small><Keys keys={shortcuts[locale].macos.translate} /></span>
              <span><small>PC</small><Keys keys={shortcuts[locale].windows.translate} /></span>
            </div>
          </div>
          <figure className="morph">
            <div className="morph-row morph-said">
              <span className="morph-label">{text.said}<Wave count={9} /></span>
              <p lang="fr">« <Words sentence={text.spoken} />»</p>
            </div>
            <div className="morph-beam" aria-hidden="true" />
            <div className="morph-row morph-written">
              <span className="morph-label">{text.written}</span>
              <p lang="en"><Words sentence={text.result} /></p>
            </div>
            <figcaption className="sr-only">
              {fr ? "Exemple de dictée traduite : la phrase dite en français s’écrit en anglais." : "Translated dictation example: the sentence spoken in French is written in English."}
            </figcaption>
          </figure>
          <dl className="translate-plans">
            <div>
              <dt>{text.free.title} <span className="plan-tag" data-plan="Free">Free</span></dt>
              <dd>{text.free.body}</dd>
            </div>
            <div>
              <dt>{text.pro.title} <span className="plan-tag" data-plan="Pro">Pro</span></dt>
              <dd>{text.pro.body}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
