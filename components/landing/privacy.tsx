import { ArrowGlyph } from "@/components/landing/glyphs";
import { Scrub } from "@/components/landing/scrub";
import type { LandingCopy, Locale } from "@/lib/content";
import { processingRouteContent } from "@/lib/processing-route-content";
import type { PublicProcessingRoute } from "@/lib/public-release-capabilities";

const icons = [
  // Microphone
  <svg key="mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" /></svg>,
  // Local model
  <svg key="chip" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" /><path d="M9.5 10v4M12 9v6M14.5 10.5v3M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" /></svg>,
  // Text field
  <svg key="field" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M7 12h5M15 9.5v5" /></svg>,
];

/**
 * Local-first privacy: the path of the voice drawn inside the computer's
 * boundary (the line traces itself with the scroll), the published
 * processing routes, the local models and the three guarantees.
 */
export function Privacy({ locale, text, routes }: { locale: Locale; text: LandingCopy["privacy"]; routes: PublicProcessingRoute[] }) {
  const fr = locale === "fr";
  // Only routes validated end to end are listed; Local always comes first.
  const visible: PublicProcessingRoute[] = routes.length ? routes : ["local"];
  return (
    <section className="privacy" id="privacy" aria-labelledby="privacy-title" data-scroll>
      <div className="shell">
        <div className="privacy-intro" data-reveal>
          <h2 id="privacy-title" className="scrub" data-scroll><Scrub text={text.title} /></h2>
          <p className="scrub" data-scroll><Scrub text={text.body} /></p>
        </div>
        <figure className="boundary">
          <figcaption>{fr ? "Ton Mac ou ton PC" : "Your Mac or PC"}</figcaption>
          <svg className="boundary-line" viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 1H100" pathLength="1" />
          </svg>
          <ol aria-label={text.flowLabel}>
            {text.flow.map((step, index) => <li key={step}>{icons[index]}<span>{step}</span></li>)}
          </ol>
        </figure>
        <div className="privacy-detail">
          <ul className="privacy-routes" aria-label={text.routesLabel}>
            {visible.map((id) => {
              const route = processingRouteContent[id];
              return (
                <li key={id} data-route={id}>
                  <strong>{route.label}</strong>
                  <span>{fr ? route.badgeFr : route.badgeEn}</span>
                  <p>{fr ? route.detailFr : route.detailEn}</p>
                </li>
              );
            })}
          </ul>
          <div className="privacy-models">
            <h3>{text.models.title}</h3>
            <p>{text.models.body}</p>
            <ul>{text.models.items.map((model) => <li key={model}>{model}</li>)}</ul>
          </div>
        </div>
        <dl className="trust-grid">
          {text.points.map((point) => (
            <div key={point.title} data-reveal>
              <dt>{point.title}</dt>
              <dd>{point.body}</dd>
            </div>
          ))}
        </dl>
        <a className="text-arrow" href={`/${locale}/security`}>{text.link}<ArrowGlyph /></a>
      </div>
    </section>
  );
}
