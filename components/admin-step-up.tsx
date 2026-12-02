"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { STEP_UP_REQUIRED_EVENT } from "@/lib/step-up-event";

export function AdminStepUp({
  initialExpiresAt = 0,
  inline = false,
  onVerified,
}: {
  initialExpiresAt?: number;
  inline?: boolean;
  onVerified?: () => void;
}) {
  const router = useRouter();
  const [verifiedUntil, setVerifiedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const expiresAt = Math.max(initialExpiresAt, verifiedUntil);
  const active = expiresAt > now;
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const panelRef = useRef<HTMLDetailsElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function open() {
      const panel = panelRef.current;
      if (!panel) return;
      panel.open = true;
      panel.scrollIntoView({ block: "center", behavior: "smooth" });
      codeRef.current?.focus({ preventScroll: true });
    }
    if (inline) {
      open();
      return;
    }
    window.addEventListener(STEP_UP_REQUIRED_EVENT, open);
    return () => window.removeEventListener(STEP_UP_REQUIRED_EVENT, open);
  }, [inline]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function verify(formData: FormData) {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/step-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: formData.get("code"),
          method: formData.get("method"),
        }),
      });
      if (response.ok) {
        setNow(Date.now());
        setVerifiedUntil(Date.now() + 10 * 60 * 1000);
        onVerified?.();
        router.refresh();
      }
      setMessage(
        response.ok
          ? "Validation forte active pendant 10 minutes."
          : "Code invalide ou compte temporairement verrouillé.",
      );
    } catch {
      setMessage("Connexion indisponible. Réessaie.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="admin-security">
      <p
        className={`security-state ${active ? "security-state--active" : ""}`}
        role="status"
      >
        {active
          ? `✓ Actions sensibles autorisées · ${Math.ceil((expiresAt - now) / 60000)} min restantes`
          : "Actions sensibles verrouillées · code requis"}
      </p>
      <details ref={panelRef}>
        <summary>
          {active
            ? "Renouveler la validation"
            : "Valider les actions sensibles"}
        </summary>
        <p>
          Saisis le code à six chiffres associé à Pressay dans Authenticator ou
          choisis un code de secours. La validation dure dix minutes.
        </p>
        <form className="admin-step-up" action={verify}>
          <Link
            href="/account/security"
            target="_blank"
            rel="noopener noreferrer"
          >
            Première configuration ? Afficher le QR code dans Sécurité ↗
          </Link>
          <label>
            Méthode
            <select name="method">
              <option value="totp">Application Authenticator</option>
              <option value="backup_code">Code de secours</option>
            </select>
          </label>
          <label>
            Validation forte
            <input
              ref={codeRef}
              name="code"
              autoComplete="one-time-code"
              placeholder="123 456"
              required
            />
          </label>
          <button className="button button-small" disabled={pending}>
            {pending ? "…" : "Valider 10 min"}
          </button>
          {message ? <output role="status">{message}</output> : null}
        </form>
      </details>
    </div>
  );
}
