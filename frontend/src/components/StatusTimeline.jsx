const STATUS_BADGE = {
  Dilaporkan: 'bg-sky-50 text-sky-700 border-sky-200',
  Ditugaskan: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Dikerjakan: 'bg-amber-50 text-amber-700 border-amber-200',
  Selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Ditolak: 'bg-rose-50 text-rose-700 border-rose-200',
  Duplikat: 'bg-purple-50 text-purple-700 border-purple-200',
};

const STATUS_DOT = {
  Dilaporkan: 'bg-sky-500',
  Ditugaskan: 'bg-indigo-500',
  Dikerjakan: 'bg-amber-500',
  Selesai: 'bg-emerald-500',
  Ditolak: 'bg-rose-500',
  Duplikat: 'bg-purple-500',
};

function formatWaktu(value) {
  if (!value) return '-';
  const tanggal = new Date(value);
  if (Number.isNaN(tanggal.getTime())) return '-';
  return tanggal.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function StatusBadge({ status }) {
  const style = STATUS_BADGE[status] || 'bg-slate-100 text-slate-600 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status] || 'bg-slate-400'}`} />
      {status}
    </span>
  );
}

export default function StatusTimeline({ logs }) {
  const items = Array.isArray(logs)
    ? [...logs].sort((a, b) => new Date(a.waktu) - new Date(b.waktu))
    : [];

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold text-slate-900">Linimasa Status</h2>
      <p className="mt-1 text-xs text-slate-500">
        Jejak audit setiap perubahan status laporan.
      </p>

      {items.length === 0 ? (
        <div className="mt-4 rounded-md border border-dashed border-slate-300 p-6 text-center">
          <p className="text-sm text-slate-500">Belum ada riwayat perubahan status.</p>
        </div>
      ) : (
        <ol className="mt-5 space-y-0">
          {items.map((log, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={log.id ?? index} className="relative flex gap-4 pb-6 last:pb-0">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1 flex h-3 w-3 shrink-0 rounded-full ring-4 ring-white ${
                      STATUS_DOT[log.status_baru] || 'bg-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  {!isLast && <span className="mt-1 w-px flex-1 bg-slate-200" aria-hidden="true" />}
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
                        <span className="text-xs font-medium text-slate-400">Laporan dibuat</span>
                        <StatusBadge status={log.status_baru} />
                      </>
                    )}
                  </div>

                  <p className="mt-1.5 text-xs text-slate-500">
                    {formatWaktu(log.waktu)}
                    {log.aktor?.nama ? (
                      <>
                        <span className="mx-1 text-slate-300">•</span>
                        oleh <span className="font-medium text-slate-700">{log.aktor.nama}</span>
                        {log.aktor.role ? (
                          <span className="ml-1 text-slate-400">({log.aktor.role})</span>
                        ) : null}
                      </>
                    ) : null}
                  </p>

                  {log.catatan ? (
                    <p className="mt-1.5 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">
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
