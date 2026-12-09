import { useEffect, useMemo } from "react";
import type { Client } from "../api";
import { buildAccessReport } from "../lib/accessReport";
import { Button } from "./ui/button";

type AccessReportDialogProps = {
  client: Client | null;
  onClose: () => void;
};

export function AccessReportDialog({ client, onClose }: AccessReportDialogProps) {
  const report = useMemo(
    () => (client ? buildAccessReport(client.permissions) : null),
    [client]
  );

  useEffect(() => {
    if (!client) {
      return;
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [client, onClose]);

  if (!client || !report) {
    return null;
  }

  const hasAccess =
    report.domains.length > 0 || report.stateReads.length > 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="access-report-title"
        className="max-h-[90vh] w-full max-w-5xl overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="access-report-title" className="text-lg font-semibold">
              Access report: {client.name}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Effective service and state-read permissions for this token.
            </p>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <ReportStat label="Domains" value={report.totals.domains} />
          <ReportStat label="Services" value={report.totals.services} />
          <ReportStat label="Entities" value={report.totals.entities} />
          <ReportStat label="State reads" value={report.totals.stateReads} />
        </div>

        {!hasAccess ? (
          <p className="mt-5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
            This token has no service or state-read permissions.
          </p>
        ) : null}

        {report.domains.map((domain) => (
          <section key={domain.domain} className="mt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold">{domain.domain}</h3>
              <span className="text-xs text-[var(--muted)]">
                {domain.services.length} {domain.services.length === 1 ? "service" : "services"} ·{" "}
                {domain.entities.length} {domain.entities.length === 1 ? "entity" : "entities"}
              </span>
            </div>

            {domain.noEntityServices.length > 0 ? (
              <p className="mt-1 text-xs text-[var(--muted)]">
                Entity-less calls allowed:{" "}
                <span className="font-mono">{domain.noEntityServices.join(", ")}</span>
              </p>
            ) : null}

            {domain.entities.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--muted)]">
                No entity-scoped services for this domain.
              </p>
            ) : (
              <div className="mt-2 overflow-x-auto rounded-md border border-[var(--border)]">
                <table className="min-w-full text-left text-xs">
                  <thead className="bg-[var(--surface-muted)] text-[var(--muted)]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Entity</th>
                      {domain.services.map((service) => (
                        <th key={service} className="px-3 py-2 font-mono font-semibold">
                          {service}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {domain.entities.map((entity) => (
                      <tr key={entity.entityId} className="border-t border-[var(--border)]">
                        <td className="px-3 py-2 font-mono">{entity.entityId}</td>
                        {domain.services.map((service) => {
                          const allowed = entity.services.includes(service);
                          return (
                            <td
                              key={service}
                              className={
                                allowed
                                  ? "px-3 py-2 text-center font-semibold text-[var(--primary)]"
                                  : "px-3 py-2 text-center text-[var(--muted)]"
                              }
                            >
                              {allowed ? "X" : ""}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}

        {report.stateReads.length > 0 ? (
          <section className="mt-5">
            <h3 className="text-base font-semibold">State reads</h3>
            <ul className="mt-2 max-h-48 overflow-auto rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3 font-mono text-xs text-[var(--muted)]">
              {report.stateReads.map((entityId) => (
                <li key={entityId}>{entityId}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mt-5 flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

function ReportStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3">
      <p className="text-lg font-semibold">{value}</p>
      <p className="text-xs text-[var(--muted)]">{label}</p>
    </div>
  );
}
