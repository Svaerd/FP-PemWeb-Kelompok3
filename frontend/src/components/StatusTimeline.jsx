import { STATUS_DOT, StatusBadge } from './laporan/LaporanBadges.jsx';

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
      <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
        Linimasa Status
      </h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Jejak audit setiap perubahan status laporan.
      </p>

      {items.length === 0 ? (
        <div className="mt-4 rounded-xl bg-slate-900/[0.025] p-6 text-center dark:bg-white/[0.03]">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Belum ada riwayat perubahan status.
          </p>
        </div>
      ) : (
        <ol className="mt-5 space-y-0">
          {items.map((log, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={log.id ?? index} className="relative flex gap-4 pb-6 last:pb-0">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1 flex h-3 w-3 shrink-0 rounded-full ring-4 ring-white dark:ring-[#14171D] ${
                      STATUS_DOT[log.status_baru] || 'bg-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  {!isLast && (
                    <span
                      className="mt-1 w-px flex-1 bg-slate-900/[0.08] dark:bg-white/[0.08]"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="flex-1 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {log.status_lama ? (
                      <>
                        <StatusBadge status={log.status_lama} />
                        <svg
                          className="h-3.5 w-3.5 text-slate-400"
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
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Laporan dibuat
                        </span>
                        <StatusBadge status={log.status_baru} />
                      </>
                    )}
                  </div>

                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{formatWaktu(log.waktu)}</span>
                    {log.aktor?.nama ? (
                      <>
                        <span className="mx-1.5 opacity-50">•</span>
                        oleh{' '}
                        <span className="font-medium text-[#0F172A] dark:text-slate-100">
                          {log.aktor.nama}
                        </span>
                        {log.aktor.role ? (
                          <span className="ml-1 font-mono text-[11px] opacity-75">
                            ({log.aktor.role})
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </p>

                  {log.catatan ? (
                    <p className="mt-2 rounded-xl bg-slate-900/[0.03] px-3.5 py-2.5 text-sm text-slate-600 dark:bg-white/[0.03] dark:text-slate-300">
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
