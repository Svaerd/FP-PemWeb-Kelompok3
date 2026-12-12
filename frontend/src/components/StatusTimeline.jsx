import { StatusBadge } from './laporan/LaporanBadges.jsx';

function formatWaktu(value) {
  if (!value) return '-';
  const tanggal = new Date(value);
  if (Number.isNaN(tanggal.getTime())) return '-';
  return tanggal.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function StatusTimeline({ logs }) {
  const items = Array.isArray(logs)
    ? [...logs].sort((a, b) => new Date(a.waktu) - new Date(b.waktu))
    : [];

  return (
    <section className="surface-card p-6">
      <h2 className="text-[15px] font-semibold text-ink">Linimasa status</h2>
      <p className="mt-1 text-xs text-ink-muted">
        Jejak audit setiap perubahan status laporan.
      </p>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">Belum ada riwayat perubahan status.</p>
      ) : (
        <ol className="mt-5 space-y-0">
          {items.map((log, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={log.id ?? index} className="relative flex gap-3.5 pb-6 last:pb-0">
                <div className="flex flex-col items-center">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-subtle font-mono text-[11px] font-medium text-ink-muted">
                    {index + 1}
                  </span>
                  {!isLast && (
                    <span className="mt-1.5 w-px flex-1 bg-hairline" aria-hidden="true" />
                  )}
                </div>

                <div className="flex-1 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {log.status_lama ? (
                      <>
                        <StatusBadge status={log.status_lama} />
                        <svg
                          className="h-3.5 w-3.5 text-ink-muted"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <StatusBadge status={log.status_baru} />
                      </>
                    ) : (
                      <>
                        <span className="text-xs font-medium text-ink-muted">
                          Laporan dibuat
                        </span>
                        <StatusBadge status={log.status_baru} />
                      </>
                    )}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
                    <span className="font-mono">{formatWaktu(log.waktu)}</span>
                    {log.aktor?.nama ? (
                      <span>
                        oleh <span className="font-medium text-ink">{log.aktor.nama}</span>
                        {log.aktor.role ? (
                          <span className="ml-1 font-mono text-[11px]">({log.aktor.role})</span>
                        ) : null}
                      </span>
                    ) : null}
                  </div>

                  {log.catatan ? (
                    <p className="mt-2 border-l-2 border-hairline pl-3 text-sm text-ink-secondary">
                      {log.catatan}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
