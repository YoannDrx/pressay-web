"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AdminStepUp } from "./admin-step-up";

type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "email" | "datetime-local" | "select" | "hidden";
  required?: boolean;
  value?: string | number;
  options?: Array<{ label: string; value: string }>;
};

export function AdminActionForm({
  endpoint,
  method = "POST",
  title,
  description,
  submitLabel,
  fields,
  confirmMessage,
  compact = false,
}: {
  endpoint: string;
  method?: "POST" | "PATCH" | "DELETE";
  title: string;
  description?: string;
  submitLabel: string;
  fields: Field[];
  confirmMessage?: string;
  /** Table-cell variant: no panel, the title only labels the form. */
  compact?: boolean;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const originRow = useRef<{ table: HTMLTableElement; index: number } | null>(
    null,
  );
  useEffect(
    () => () => {
      const origin = originRow.current;
      if (!origin) return;
      requestAnimationFrame(() => {
        if (
          !origin.table.isConnected ||
          document.activeElement !== document.body
        )
          return;
        const rows = origin.table.rows;
        const next = rows[Math.min(origin.index, rows.length - 1)];
        const target = next?.querySelector<HTMLElement>(
          "button:not(:disabled), a[href]",
        );
        (target ?? origin.table).focus();
      });
    },
    [],
  );
  const [needsCode, setNeedsCode] = useState(false);
  const [delivery, setDelivery] = useState(
    String(fields.find((f) => f.name === "delivery")?.value ?? "code"),
  );
  const requestKey = useRef<string | null>(null);
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [message, setMessage] = useState("");
  const [createdSecret, setCreatedSecret] = useState("");
  const [copied, setCopied] = useState(false);

  async function submit(formData: FormData) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    requestKey.current ??= crypto.randomUUID();
    setPending(true);
    setMessage("");
    setCreatedSecret("");
    const payload = Object.fromEntries(
      fields
        .map((field) => {
          const raw = formData.get(field.name);
          if (field.type === "number" && raw !== "")
            return [field.name, Number(raw)];
          if (
            field.type === "datetime-local" &&
            typeof raw === "string" &&
            raw !== ""
          ) {
            return [field.name, new Date(raw).toISOString()];
          }
          return [field.name, raw];
        })
        .filter(([, value]) => value !== ""),
    );
    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          idempotencyKey: payload.idempotencyKey || requestKey.current,
        }),
      });
      const result = (await response.json().catch(() => null)) as {
        error?: string | { code?: string; message?: string };
        secret?: string;
        delivery?: "code" | "link";
      } | null;
      setPending(false);
      if (!response.ok) {
        const stepUpRequired =
          typeof result?.error !== "string" &&
          result?.error?.code === "step_up_required";
        // Open the security panel on the code field instead of asking the
        // owner to find it; the form keeps its values for the retry.
        if (stepUpRequired) setNeedsCode(true);
        setMessage(
          typeof result?.error === "string"
            ? result.error
            : stepUpRequired
              ? "Saisis ton code Authenticator dans le panneau ouvert, puis réessaie."
              : (result?.error?.message ?? `Erreur ${response.status}`),
        );
        return;
      }
      if (result?.secret) {
        const delivery = String(payload.delivery ?? "code");
        setCreatedSecret(
          delivery === "link"
            ? `${window.location.origin}/access/${result.secret}`
            : result.secret,
        );
        setMessage(
          "Créé. Copie ce secret maintenant : il ne sera plus affiché.",
        );
      } else {
        setMessage(
          payload.delivery === "email"
            ? "Invitation enregistrée pour envoi par email."
            : "Action effectuée et auditée.",
        );
      }
      setCompleted(true);
      requestKey.current = null;
      router.refresh();
    } catch {
      setMessage("Connexion indisponible. Réessaie.");
    } finally {
      setPending(false);
    }
  }

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(createdSecret);
    } catch {
      setMessage("Sélectionne le lien ou le code pour le copier.");
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <>
      <button
        className={
          compact ? "admin-action-trigger compact" : "admin-action-trigger"
        }
        type="button"
        aria-haspopup="dialog"
        onClick={(event) => {
          const row = event.currentTarget.closest("tr");
          const table = row?.closest("table");
          originRow.current =
            row && table ? { table, index: row.rowIndex } : null;
          dialog.current?.showModal();
        }}
      >
        {title}
      </button>
      <dialog
        ref={dialog}
        className="admin-drawer"
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
        onClose={() => {
          originRow.current = null;
          if (completed) {
            dialog.current
              ?.querySelector<HTMLFormElement>("form.admin-action")
              ?.reset();
            setDelivery(
              String(
                fields.find((f) => f.name === "delivery")?.value ?? "code",
              ),
            );
          }
          setCompleted(false);
          setMessage("");
          setCreatedSecret("");
          setNeedsCode(false);
          setCopied(false);
        }}
      >
        <header>
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            disabled={pending}
            aria-label="Fermer"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </header>
        {description && <p>{description}</p>}
        {needsCode && (
          <AdminStepUp
            inline
            onVerified={() => {
              setNeedsCode(false);
              setMessage("Identité validée. Tu peux confirmer l’action.");
            }}
          />
        )}
        <form
          className="admin-action"
          aria-label={title}
          onSubmit={(event) => {
            event.preventDefault();
            if (!pending && !completed)
              void submit(new FormData(event.currentTarget));
          }}
        >
          <div className="admin-form-grid">
            {fields.map((field) =>
              field.type === "hidden" ? (
                <input
                  key={field.name}
                  name={field.name}
                  type="hidden"
                  defaultValue={field.value}
                />
              ) : (
                <label key={field.name}>
                  {field.name === "restrictedEmail" && delivery === "email"
                    ? "Email du destinataire"
                    : field.label}
                  {field.type === "select" ? (
                    <select
                      name={field.name}
                      defaultValue={field.value}
                      onChange={
                        field.name === "delivery"
                          ? (event) => setDelivery(event.target.value)
                          : undefined
                      }
                      required={field.required}
                    >
                      {field.options?.map((option) => (
                        <option value={option.value} key={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      name={field.name}
                      type={field.type ?? "text"}
                      defaultValue={field.value}
                      required={
                        field.required ||
                        (field.name === "restrictedEmail" &&
                          delivery === "email")
                      }
                    />
                  )}
                </label>
              ),
            )}
          </div>
          <button
            className="button button-small"
            disabled={pending || needsCode || completed}
          >
            {pending ? "…" : submitLabel}
          </button>
          {message ? (
            <output className="admin-form-message" role="status">
              {message}
            </output>
          ) : null}
          {createdSecret ? (
            <div className="admin-secret-result">
              <code>{createdSecret}</code>
              <button
                className="button button-small"
                type="button"
                onClick={copySecret}
              >
                {copied ? "Copié" : "Copier"}
              </button>
            </div>
          ) : null}
        </form>
      </dialog>
    </>
  );
}
