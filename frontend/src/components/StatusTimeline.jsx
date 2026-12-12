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
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
      <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
        Linimasa Status
      </h2>
      <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
        Jejak audit setiap perubahan status laporan.
      </p>

      {items.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-[#E2E8F0] p-6 text-center dark:border-[#232933]">
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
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
                    className={`mt-1 flex h-3 w-3 shrink-0 rounded-full ring-4 ring-white dark:ring-[#13171D] ${
                      STATUS_DOT[log.status_baru] || 'bg-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  {!isLast && (
                    <span
                      className="mt-1 w-px flex-1 bg-[#E2E8F0] dark:bg-[#232933]"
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
                          className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]"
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
                        <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                          Laporan dibuat
                        </span>
                        <StatusBadge status={log.status_baru} />
                      </>
                    )}
                  </div>

                  <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span className="font-mono">{formatWaktu(log.waktu)}</span>
                    {log.aktor?.nama ? (
                      <>
                        <span className="mx-1.5 opacity-50">•</span>
                        oleh{' '}
                        <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {log.aktor.nama}
                        </span>
                        {log.aktor.role ? (
                          <span className="ml-1 font-mono text-[11px] opacity-80">
                            ({log.aktor.role})
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </p>

                  {log.catatan ? (
                    <p className="mt-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#475569] dark:border-[#232933] dark:bg-[#1C212A]/60 dark:text-[#94A3B8]">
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
