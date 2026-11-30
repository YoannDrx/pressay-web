import type { LandingCopy } from "@/lib/content";

/** Three facts in a band between the light privacy section and the prices. */
export function Proof({ text }: { text: LandingCopy["proof"] }) {
  return (
    <section className="proof-ribbon" aria-label={text.label}>
      <dl className="shell">
        {text.items.map((item) => (
          <div key={item.title} data-reveal>
            <dt>{item.title}</dt>
            <dd>{item.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
