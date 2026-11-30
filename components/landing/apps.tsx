import type { CSSProperties } from "react";
import { PlatformGlyph } from "@/components/landing/glyphs";
import { brandIconFile, compatibleApplicationGroups, type CompatibleApplication } from "@/lib/brand-icons";
import { systemRequirements, type LandingCopy, type Locale } from "@/lib/content";

function Logo({ application, clone = false }: { application: CompatibleApplication; clone?: boolean }) {
  const [name, icon] = application;
  const source = application.length > 2 ? application[2] : "logos";
  return (
    <li className={clone ? "app-logo-clone" : "app-logo"}>
      {/* Cacheable files from /brand-icons; the visible name is the label. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimize */}
      <img className="brand-icon" src={`/brand-icons/${brandIconFile(icon, source)}`} alt="" width={26} height={26} loading="lazy" decoding="async" />
      <span>{name}</span>
    </li>
  );
}

/**
 * Compatibility wall: one drifting row per kind of app. The first copy of each
 * row is the real list; the copies that make the loop seamless are hidden
 * from assistive technology and disappear when motion is off.
 */
export function Apps({ locale, text, windowsAvailable }: { locale: Locale; text: LandingCopy["apps"]; windowsAvailable: boolean }) {
  return (
    <section className="everywhere" id="apps" aria-labelledby="apps-title" data-scroll>
      <div className="shell everywhere-head" data-reveal>
        <h2 id="apps-title">{text.title}</h2>
        <div>
          <p>{text.body}</p>
          <ul className="apps-platforms">
            <li><PlatformGlyph platform="macos" /><span><strong>macOS</strong>{systemRequirements[locale].macos}</span></li>
            {windowsAvailable ? <li><PlatformGlyph platform="windows" /><span><strong>Windows</strong>{systemRequirements[locale].windows}</span></li> : null}
          </ul>
        </div>
      </div>
      <div className="marquee" role="list" aria-label={text.listLabel}>
        {compatibleApplicationGroups.map((group, row) => {
          const applications: readonly CompatibleApplication[] = group.applications;
          // Enough copies for each half of the loop to outgrow a wide screen.
          const half = Math.max(2, Math.ceil(12 / applications.length));
          return (
            <div className="marquee-row" role="listitem" key={group.id} data-reverse={row % 2 === 1 ? "" : undefined}>
              <h3 className="marquee-label">{text.groups[group.id]}</h3>
              <div className="marquee-viewport">
                <div className="marquee-track" style={{ "--duration": `${applications.length * 6 + 22}s` } as CSSProperties}>
                  <ul className="marquee-list">
                    {applications.map((application) => <Logo key={application[0]} application={application} />)}
                  </ul>
                  {Array.from({ length: half * 2 - 1 }, (_, copy) => (
                    <ul className="marquee-list marquee-clone" aria-hidden="true" key={copy}>
                      {applications.map((application) => <Logo key={application[0]} application={application} clone />)}
                    </ul>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="workflow-cards shell">
        {text.cards.map((card, index) => (
          <article key={card.label} data-reveal style={{ "--delay": `${index * 90}ms` } as CSSProperties}>
            <h3>{card.label}</h3>
            <p>{card.body}</p>
            <div className={`workflow-sample sample-${index}`} aria-hidden="true">
              {index === 1 ? <b>❯</b> : null}
              <span>{card.sample}</span>
              <i />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
