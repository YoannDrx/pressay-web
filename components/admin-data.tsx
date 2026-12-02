import { pressayAPI } from "@/lib/pressay-api";
export async function adminData<T>(
  path: string,
): Promise<{ data: T | null; error: React.ReactNode }> {
  try {
    const response = await pressayAPI(path);
    const parsed = (await response.json().catch(() => null)) as
      (T & { error?: { code?: string } | string }) | null;
    const data = response.ok ? parsed : null;
    const code =
      typeof parsed?.error === "object" ? parsed.error.code : undefined;
    return {
      data,
      error: data ? null : (
        <div className="account-error" role="alert">
          {code === "step_up_required"
            ? "Valide ton code Authenticator dans le panneau de sécurité pour afficher ces données."
            : response.status === 403
              ? "Accès refusé."
              : "Données temporairement indisponibles."}{" "}
          Référence : {response.headers.get("x-request-id") ?? "indisponible"}
        </div>
      ),
    };
  } catch {
    return {
      data: null,
      error: (
        <div className="account-error" role="alert">
          Connexion au service indisponible. Réessaie dans quelques instants.
        </div>
      ),
    };
  }
}
export function AdminTable({
  headers,
  rows,
  rowKeys,
}: {
  headers: string[];
  rows: React.ReactNode[][];
  rowKeys?: string[];
}) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table" tabIndex={-1}>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={rowKeys?.[i] ?? i}>
              {row.map((cell, j) => (
                <td key={j}>
                  <span className="admin-cell-label" aria-hidden="true">
                    {headers[j]}
                  </span>
                  <div className="admin-cell-value">{cell}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length ? <p className="admin-empty">Aucun résultat.</p> : null}
    </div>
  );
}
export function adminDate(value: string | null | undefined) {
  return value
    ? new Intl.DateTimeFormat("fr", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";
}
