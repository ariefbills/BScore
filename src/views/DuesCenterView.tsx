import React from 'react';
import { ArrowRight } from 'lucide-react';
import { BackLink } from '../components/Shared';
import { useApp } from '../store/AppContext';
import { formatDateShort, formatMoney } from '../utils/format';
import { navigate } from '../utils/router';

export const DuesCenterView: React.FC = () => {
  const { state, currentUser, updateCommunity, updateMabar, notify } = useApp();
  const uid = currentUser?.id;

  const sessionBills = state.mabars.flatMap((m) => {
    const pt = m.participants.find((p) => p.playerId === uid && !p.isMemberWaived);
    if (!pt) return [];
    return [{ mabar: m, participant: pt, amount: pt.customAmount ?? m.feePerPlayer }];
  });

  const monthlyBills = state.communities.flatMap((c) =>
    c.memberDues
      .filter((d) => d.playerId === uid)
      .map((d) => ({ community: c, record: d }))
  );

  const unpaidTotal =
    sessionBills.filter((b) => !b.participant.paid).reduce((a, b) => a + b.amount, 0) +
    monthlyBills.filter((b) => !b.record.paid).reduce((a, b) => a + b.record.amount, 0);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <BackLink to="/" label="Mabar" />
        <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
          Iuran &amp; Tagihanku
        </h1>
        <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
          Ringkasan iuran sesi mabar dan member bulanan di seluruh komunitasmu.
        </p>
      </div>

      <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Total belum dibayar</p>
          <p className="font-display font-extrabold text-4xl text-[#131b2c] dark:text-[#d4ff33] tabular-nums mt-1">
            {formatMoney(unpaidTotal)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/komunitas')}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
        >
          <span>Kelola kas komunitas</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
        <h2 className="text-base font-bold">Iuran member bulanan</h2>
        {monthlyBills.length === 0 ? (
          <p className="text-xs text-[#7b8799]">Belum ada tagihan member bulanan.</p>
        ) : (
          <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {monthlyBills.map(({ community, record }) => (
              <div key={`${community.id}-${record.month}`} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{community.name}</p>
                  <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                    {record.month} · {record.paid ? `Lunas (${record.paidAt})` : 'Belum dibayar'}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-sm font-bold tabular-nums">
                    {formatMoney(record.amount, community.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateCommunity(community.id, (c) => ({
                        ...c,
                        memberDues: c.memberDues.map((x) =>
                          x.playerId === record.playerId && x.month === record.month
                            ? { ...x, paid: !x.paid, paidAt: !x.paid ? 'Hari ini' : undefined }
                            : x
                        ),
                      }));
                      notify('Status iuran diperbarui.');
                    }}
                    className={`h-9 px-3.5 rounded-lg text-xs font-bold ${
                      record.paid
                        ? 'bg-[#e7f6ec] dark:bg-emerald-950/60 text-[#136d36] dark:text-emerald-300'
                        : 'bg-[#d4ff33] text-[#0e172a]'
                    }`}
                  >
                    {record.paid ? 'Lunas' : 'Tandai bayar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
        <h2 className="text-base font-bold">Iuran sesi mabar</h2>
        {sessionBills.length === 0 ? (
          <p className="text-xs text-[#7b8799]">
            Tidak ada tagihan sesi terpisah (sesi komunitasmu sudah ditanggung iuran bulanan).
          </p>
        ) : (
          <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {sessionBills.map(({ mabar, participant, amount }) => (
              <div key={mabar.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{mabar.title}</p>
                  <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                    {formatDateShort(mabar.date)} · {mabar.venue}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-sm font-bold tabular-nums">{formatMoney(amount)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      updateMabar(mabar.id, (m) => ({
                        ...m,
                        participants: m.participants.map((p) =>
                          p.playerId === participant.playerId ? { ...p, paid: !p.paid } : p
                        ),
                      }));
                      notify('Status pembayaran sesi diperbarui.');
                    }}
                    className={`h-9 px-3.5 rounded-lg text-xs font-bold ${
                      participant.paid
                        ? 'bg-[#e7f6ec] dark:bg-emerald-950/60 text-[#136d36] dark:text-emerald-300'
                        : 'bg-[#d4ff33] text-[#0e172a]'
                    }`}
                  >
                    {participant.paid ? 'Lunas' : 'Tandai bayar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
