import { stagingCheckoutEnabled } from "@/lib/commercial-deployment";
import { CheckoutControls } from "./checkout-controls";
import Link from "next/link";
import { accountLocale } from "@/lib/account-locale";
import {
  accountResource,
  type AccountMe,
  type Usage,
  type Billing,
  type Devices,
  type Referrals,
  type Resource,
} from "@/lib/account-data";
import {
  AccountExport,
  AccountMutation,
  AccessCodeForm,
  ReferralLink,
} from "./account-controls";
import { AccountDeletion } from "./account-deletion";
import { paymentNeedsAction, platformLabel } from "@/lib/admin-format";
import { AccountSecurity } from "./account-security";
import { ReferralAttributor } from "./account-actions";
export async function AccountSection({
  section = "overview",
  fromAdmin,
}: {
  section?: string;
  fromAdmin?: string;
}) {
  const locale = await accountLocale();
  const fr = locale === "fr";
  const date = (v: string | null) =>
    v
      ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
          new Date(v),
        )
      : "—";
  if (section === "security") {
    const preference = await accountResource<{ subscribed: boolean }>(
      "accounts/release-emails",
    );
    return (
      <>
        <h1>{fr ? "Sécurité du compte" : "Account security"}</h1>
        <AccountSecurity
          fromAdmin={fromAdmin}
          initialSessions={[]}
          locale={locale}
        />
        {preference.data && (
          <section className="account-card">
            <h2>{fr ? "Emails de mise à jour" : "Release emails"}</h2>
            <p>
              {fr
                ? "Recevoir les notes de version quand une nouvelle version stable de Pressay est disponible."
                : "Receive the release notes when a new stable version of Pressay is available."}
            </p>
            <AccountMutation
              endpoint="/api/pressay/accounts/release-emails"
              locale={locale}
              method={preference.data.subscribed ? "DELETE" : "POST"}
              payload={{ locale }}
              label={
                preference.data.subscribed
                  ? fr
                    ? "Me désabonner"
                    : "Unsubscribe"
                  : fr
                    ? "Recevoir les mises à jour"
                    : "Subscribe to release emails"
              }
            />
          </section>
        )}
        <section className="account-privacy">
          <h2>{fr ? "Confidentialité" : "Privacy"}</h2>
          <p>
            {fr
              ? "Ce compte contient tes droits et ton utilisation Cloud. Il ne contient ni audio, ni dictée, ni historique local."
              : "This account contains your access and Cloud usage. It contains no audio, dictation or local history."}
          </p>
          <Link href={`/${locale}/privacy`}>
            {fr ? "Politique de confidentialité" : "Privacy policy"}
          </Link>
          <AccountExport locale={locale} />
          <AccountDeletion locale={locale} />
        </section>
      </>
    );
  }
  if (section === "devices") {
    const r = await accountResource<Devices>("devices?include=revoked");
    const full = r.data ? r.data.devices.length >= r.data.limit : false;
    return (
      <>
        <h1>{fr ? "Tes appareils" : "Your devices"}</h1>
        {r.data ? (
          <article className="account-card">
            <p>
              {r.data.devices.length} / {r.data.limit}{" "}
              {fr ? "appareils" : "devices"}
            </p>
            {!r.data.devices.length ? (
              <p>
                {fr
                  ? "Connecte Pressay sur ton Mac ou ton PC Windows pour le retrouver ici. La connexion au site ne consomme pas de place."
                  : "Sign in to Pressay on your Mac or Windows PC to see it here. Website sign-in does not use a device slot."}
              </p>
            ) : null}
            <div className="account-device-list">
              {r.data.devices.map((d) => (
                <div key={d.id}>
                  <div>
                    <strong>{d.displayName}</strong>
                    <small>
                      {deviceLabel(d.platform, d.appVariant, fr)} ·{" "}
                      {d.appVersion} · {fr ? "Dernier contact" : "Last contact"}{" "}
                      {date(d.lastSeenAt)}
                    </small>
                  </div>
                  <AccountMutation
                    endpoint={`/api/pressay/devices/${d.id}`}
                    method="DELETE"
                    locale={locale}
                    label={fr ? "Révoquer" : "Revoke"}
                    confirm={
                      fr
                        ? "Révoquer l’accès Cloud de cet appareil ?"
                        : "Revoke this device’s Cloud access?"
                    }
                  />
                </div>
              ))}
            </div>
          </article>
        ) : (
          <ResourceError resource={r} locale={locale} />
        )}
        {r.data?.revokedDevices?.length ? (
          <article className="account-card">
            <h2>{fr ? "Appareils révoqués" : "Revoked devices"}</h2>
            <p>
              {fr
                ? "Un appareil révoqué est refusé à la connexion. Réactive-le pour l’utiliser de nouveau avec ce compte."
                : "A revoked device cannot sign in. Restore it to use it with this account again."}
              {full
                ? fr
                  ? " Tu as déjà 3 appareils actifs : révoque d’abord celui que tu n’utilises plus."
                  : " You already have 3 active devices: revoke one you no longer use first."
                : ""}
            </p>
            <div className="account-device-list">
              {r.data.revokedDevices.map((d) => (
                <div key={d.id}>
                  <div>
                    <strong>{d.displayName}</strong>
                    <small>
                      {deviceLabel(d.platform, d.appVariant, fr)} ·{" "}
                      {d.appVersion} · {fr ? "Révoqué le" : "Revoked on"}{" "}
                      {date(d.revokedAt)}
                    </small>
                  </div>
                  {full ? null : (
                    <AccountMutation
                      endpoint={`/api/pressay/devices/${d.id}/restore`}
                      locale={locale}
                      label={fr ? "Réactiver" : "Restore"}
                      confirm={
                        fr
                          ? "Réactiver cet appareil ? Il pourra de nouveau se connecter et utiliser le Cloud."
                          : "Restore this device? It will be able to sign in and use the Cloud again."
                      }
                      conflictMessage={
                        fr
                          ? "3 appareils sont déjà actifs. Révoque d’abord celui que tu n’utilises plus."
                          : "3 devices are already active. Revoke one you no longer use first."
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          </article>
        ) : null}
      </>
    );
  }
  if (section === "referrals") {
    const r = await accountResource<Referrals>("referrals/me");
    return (
      <>
        <h1>
          {fr ? "Parrainage et invitations" : "Referrals and invitations"}
        </h1>
        <ReferralAttributor />
        <section className="account-grid">
          <article className="account-card">
            <h2>{fr ? "Partage Pressay" : "Share Pressay"}</h2>
            {r.data ? (
              <>
                <p>
                  {fr
                    ? "Après le premier paiement Stripe de ton filleul, chacun reçoit un avantage équivalent à 30 jours Pro. Les abonnements Apple sont exclus de ce programme."
                    : "After your friend’s first Stripe payment, each of you receives a reward equivalent to 30 days of Pro. Apple subscriptions are excluded."}
                </p>
                <p>
                  {fr
                    ? "Abonné Stripe : crédit sur une prochaine facture (une mensualité ou 30/365 du tarif annuel). Sans abonnement : 30 jours Pro."
                    : "Stripe subscriber: credit on a future invoice (one monthly payment or 30/365 of the annual price). Without a subscription: 30 days of Pro."}
                </p>
                <ReferralLink link={r.data.link} locale={locale} />
                <dl>
                  <dt>{fr ? "Inscrits" : "Sign-ups"}</dt>
                  <dd>{r.data.signups}</dd>
                  <dt>{fr ? "Premiers paiements" : "First payments"}</dt>
                  <dd>{r.data.conversions}</dd>
                </dl>
                {r.data.rewards.map((reward) => (
                  <p key={reward.id}>
                    {rewardLabel(reward.status, fr)}
                    {reward.amount_minor
                      ? ` · ${(reward.amount_minor / 100).toFixed(2)} €`
                      : ""}
                  </p>
                ))}
              </>
            ) : (
              <ResourceError resource={r} locale={locale} />
            )}
          </article>
          <article className="account-card">
            <h2>{fr ? "Tu as reçu un code ?" : "Received an access code?"}</h2>
            <p>
              {fr
                ? "Active ton accès offert. Un code ne raccourcit jamais un abonnement existant."
                : "Activate your gift. A code never shortens an existing subscription."}
            </p>
            <AccessCodeForm locale={locale} />
          </article>
        </section>
      </>
    );
  }
  const [me, billing, usage] = await Promise.all([
    accountResource<AccountMe>("me"),
    accountResource<Billing>("billing/status"),
    accountResource<Usage>("usage"),
  ]);
  return (
    <>
      <h1>
        {section === "billing"
          ? fr
            ? "Ton abonnement"
            : "Your subscription"
          : fr
            ? "Ton espace Pressay"
            : "Your Pressay account"}
      </h1>
      <ReferralAttributor />
      <section className="account-grid">
        <article className="account-card">
          <h2>
            {me.data
              ? `Pressay ${me.data.entitlement.tier === "pro" ? "Pro" : fr ? "Gratuit" : "Free"}`
              : fr
                ? "Ton offre"
                : "Your plan"}
          </h2>
          {me.data ? (
            <>
              <p>{me.data.email}</p>
              <p>{sourceLabel(me.data.entitlement.source, fr)}</p>
              <dl>
                <dt>{fr ? "Accès jusqu’au" : "Access until"}</dt>
                <dd>{date(me.data.entitlement.validUntil)}</dd>
                <dt>
                  {fr ? "Accès hors ligne jusqu’au" : "Offline access until"}
                </dt>
                <dd>{date(me.data.entitlement.offlineGraceUntil)}</dd>
              </dl>
            </>
          ) : (
            <ResourceError resource={me} locale={locale} />
          )}
          {section === "billing" && me.data?.entitlement.tier === "free" && stagingCheckoutEnabled() && (
            <section>
              <h3>{fr ? "Paiement de test Stripe" : "Stripe test payment"}</h3>
              <p>{fr ? "Utilise une carte de test Stripe. Aucun montant ne sera débité." : "Use a Stripe test card. No money will be charged."}</p>
              <CheckoutControls locale={locale} />
            </section>
          )}
          {billing.data ? (
            <>
              {paymentNeedsAction(billing.data.status) ? (
                <div className="account-alert" role="alert">
                  <p>
                    {billing.data.provider === "app_store"
                      ? fr
                        ? "Apple n’a pas pu renouveler ton abonnement. Mets à jour ton moyen de paiement chez Apple pour garder Pro."
                        : "Apple could not renew your subscription. Update your payment method with Apple to keep Pro."
                      : fr
                        ? "Ton dernier paiement a échoué. Mets à jour ton moyen de paiement pour garder Pro."
                        : "Your last payment failed. Update your payment method to keep Pro."}
                  </p>
                  {billing.data.provider === "stripe" ? (
                    <AccountMutation
                      endpoint="/api/portal"
                      locale={locale}
                      label={fr ? "Régulariser le paiement" : "Fix my payment"}
                    />
                  ) : (
                    <a
                      className="button"
                      href="https://apps.apple.com/account/subscriptions"
                    >
                      {fr ? "Régulariser chez Apple" : "Fix payment with Apple"}
                    </a>
                  )}
                </div>
              ) : null}
              {billing.data.interval ? (
                <p>
                  {billing.data.interval === "year"
                    ? fr
                      ? "Offre annuelle"
                      : "Annual plan"
                    : fr
                      ? "Offre mensuelle"
                      : "Monthly plan"}
                </p>
              ) : null}
              <p>
                {billing.data.cancelAtPeriodEnd
                  ? fr
                    ? "Renouvellement annulé"
                    : "Renewal cancelled"
                  : statusLabel(billing.data.status, fr)}{" "}
                {date(billing.data.currentPeriodEndsAt)}
              </p>
              {billing.data.provider === "stripe" ? (
                <AccountMutation
                  endpoint="/api/portal"
                  locale={locale}
                  label={fr ? "Gérer la facturation" : "Manage billing"}
                />
              ) : billing.data.provider === "app_store" ? (
                <a
                  className="button"
                  href="https://apps.apple.com/account/subscriptions"
                >
                  {fr ? "Gérer chez Apple" : "Manage with Apple"}
                </a>
              ) : (
                <Link className="button" href={`/${locale}/pricing`}>
                  {fr ? "Voir les offres" : "View plans"}
                </Link>
              )}
            </>
          ) : (
            <ResourceError resource={billing} locale={locale} />
          )}
        </article>
        <article className="account-card">
          <h2>{fr ? "Utilisation Cloud" : "Cloud usage"}</h2>
          {usage.data ? (
            <>
              <dl>
                <dt>{fr ? "Transcription" : "Transcription"}</dt>
                <dd>
                  {Math.ceil(usage.data.transcription.usedSeconds / 60)} /{" "}
                  {Math.floor(usage.data.transcription.limitSeconds / 60)} min
                </dd>
                <dt>{fr ? "Transformations" : "Transformations"}</dt>
                <dd>
                  {usage.data.transformations.used} /{" "}
                  {usage.data.transformations.limit}
                </dd>
              </dl>
              <p>
                {fr
                  ? "Compteurs du mois en cours. La dictée locale est illimitée et ne figure pas dans ces statistiques."
                  : "Current calendar month. Local dictation is unlimited and is not included in these statistics."}
              </p>
            </>
          ) : (
            <ResourceError resource={usage} locale={locale} />
          )}
        </article>
      </section>
      <div className="account-section-links">
        <Link className="button" href="/account/devices">
          {fr ? "Mes appareils" : "My devices"}
        </Link>
        <Link className="button" href="/account/referrals">
          {fr ? "Invitations et parrainage" : "Invitations and referrals"}
        </Link>
      </div>
    </>
  );
}
export function ResourceError({
  resource,
  locale,
}: {
  resource: Resource<unknown>;
  locale: "fr" | "en";
}) {
  const fr = locale === "fr";
  const label =
    resource.code === "referrals_disabled"
      ? fr
        ? "Le programme de parrainage n’est pas encore ouvert. Les codes d’accès offerts restent utilisables."
        : "The referral program is not open yet. Gift access codes can still be redeemed."
      : resource.status === 401
        ? fr
          ? "La session doit être actualisée."
          : "Your session needs refreshing."
        : resource.status === 403
          ? fr
            ? "Cet accès n’est pas autorisé."
            : "This access is not authorized."
          : resource.status === 404
            ? fr
              ? "Cette fonctionnalité est temporairement indisponible."
              : "This feature is temporarily unavailable."
            : fr
              ? "Impossible de charger cette section. Réessaie dans quelques instants."
              : "Unable to load this section. Please try again shortly.";
  return (
    <div className="account-error" role="status">
      <p>{label}</p>
      {resource.requestId ? (
        <small>
          {fr ? "Référence support" : "Support reference"} :{" "}
          {resource.requestId}
        </small>
      ) : null}
    </div>
  );
}
function sourceLabel(source: string, fr: boolean) {
  return (
    (
      {
        stripe: fr ? "Abonnement direct Stripe" : "Direct Stripe subscription",
        app_store: fr
          ? "Abonnement Mac App Store"
          : "Mac App Store subscription",
        support: fr ? "Accès offert par Pressay" : "Access granted by Pressay",
        trial: fr ? "Accès historique" : "Legacy access",
      } as Record<string, string>
    )[source] ??
    (fr
      ? "Dictée locale gratuite, sans compte ni réseau."
      : "Free local dictation, without an account or network.")
  );
}
function deviceLabel(
  platform: string | undefined,
  variant: string,
  fr: boolean,
) {
  if (platform === "windows") return "Windows";
  if (variant === "mas") return "Mac App Store";
  return `${platformLabel(platform)} · ${fr ? "version directe" : "direct download"}`;
}
function statusLabel(status: string | null, fr: boolean) {
  return (
    (
      {
        active: fr ? "Actif" : "Active",
        past_due: fr ? "Paiement à régulariser" : "Payment overdue",
        grace: fr
          ? "Paiement à régulariser chez Apple"
          : "Payment issue with Apple",
        canceled: fr ? "Résilié" : "Cancelled",
        expired: fr ? "Expiré" : "Expired",
        refunded: fr ? "Remboursé" : "Refunded",
        trialing: fr ? "Accès temporaire" : "Temporary access",
      } as Record<string, string>
    )[status ?? ""] ?? ""
  );
}
function rewardLabel(status: string, fr: boolean) {
  return (
    (
      {
        pending: fr ? "Récompense en attente" : "Reward pending",
        processing: fr ? "En cours" : "Processing",
        applied: fr ? "Récompense appliquée" : "Reward applied",
        failed: fr ? "Traitement à reprendre" : "Processing failed",
        cancelled: fr ? "Annulée ou non éligible" : "Cancelled or ineligible",
        review: fr ? "À vérifier par le support" : "Support review required",
      } as Record<string, string>
    )[status] ?? status
  );
}
