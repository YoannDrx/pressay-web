import "@/app/styles/site/index.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { Locale } from "@/lib/content";
import { siteFontClasses } from "@/lib/fonts";

/**
 * Public page frame: design tokens, fonts, skip link, header and footer.
 * `immersive` gives the landing its dark, cinematic frame (floating header,
 * display face); `fontClasses` adds the landing's own font variables.
 */
export function SiteFrame({ locale, children, immersive = false, fontClasses = "" }: {
  locale: Locale;
  children: React.ReactNode;
  immersive?: boolean;
  fontClasses?: string;
}) {
  return (
    <div className={`site ${siteFontClasses} ${fontClasses}${immersive ? " site-immersive" : ""}`.trim()}>
      <a className="skip-link" href="#main">
        {locale === "fr" ? "Aller au contenu" : "Skip to content"}
      </a>
      <SiteHeader locale={locale} />
      {children}
      <SiteFooter locale={locale} />
    </div>
  );
}
