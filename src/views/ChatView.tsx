import React, { useEffect, useState } from 'react';
import { Eraser, Send, ShieldAlert, SlidersHorizontal, Trash2 } from 'lucide-react';
import { CleanupConfirmModal } from '../components/PlayerAdminModals';
import { Avatar, EmptyState, Modal } from '../components/Shared';
import { useApp } from '../store/AppContext';
import { canActorManagePlayers } from '../utils/adminCms';
import { navigate } from '../utils/router';

export const ChatView: React.FC<{ initialThreadId?: string }> = ({ initialThreadId }) => {
  const {
    state,
    currentUser,
    sendChatMessage,
    markThreadRead,
    updatePrivacy,
    clearAllChats,
    deleteChatThread,
    notify,
  } = useApp();
  const [activeId, setActiveId] = useState(initialThreadId || state.chats[0]?.id || '');
  const [draft, setDraft] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);

  const canManageChats = canActorManagePlayers(currentUser?.id ?? null, state.adminAccounts);

  useEffect(() => {
    if (initialThreadId && state.chats.some((c) => c.id === initialThreadId)) {
      setActiveId(initialThreadId);
    }
  }, [initialThreadId, state.chats]);

  useEffect(() => {
    if (activeId) markThreadRead(activeId);
  }, [activeId, markThreadRead]);

  const activeThread = state.chats.find((c) => c.id === activeId) ?? state.chats[0];
  const isBlocked = activeThread?.targetPlayerId
    ? state.privacy.blockedPlayerIds.includes(activeThread.targetPlayerId)
    : false;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim() || isBlocked) return;
    sendChatMessage(activeThread.id, draft);
    setDraft('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white">
            Pesan &amp; Grup
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8]">
            Grup komunitas, chat sesi mabar, dan pesan langsung antar pemain.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManageChats && state.chats.length > 0 && (
            <button
              type="button"
              onClick={() => setClearOpen(true)}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-red-300 dark:border-red-900/60 bg-white dark:bg-[#0f1623] text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
            >
              <Eraser className="w-4 h-4" />
              <span>Bersihkan Pesan &amp; Grup</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Privasi pesan</span>
          </button>
        </div>
      </div>

      {state.chats.length === 0 ? (
        <EmptyState
          title="Belum ada percakapan"
          description="Percakapan grup komunitas akan dibuat otomatis saat komunitas baru dibuka, atau kamu bisa mengirim pesan langsung dari profil pemain."
          actionLabel="Jelajahi Komunitas"
          onAction={() => navigate('/komunitas')}
        />
      ) : (
        <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] grid grid-cols-1 md:grid-cols-12 min-h-[540px] overflow-hidden">
          {/* Thread list */}
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#ebf0f6] dark:border-[#1f2b3e] divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {state.chats.map((ch) => {
              const selected = ch.id === activeThread?.id;
              const last = ch.messages[ch.messages.length - 1];
              return (
                <div
                  key={ch.id}
                  className={`flex items-center gap-2 pr-2 transition-colors ${
                    selected ? 'bg-[#f4f7fb] dark:bg-[#152033]' : 'hover:bg-[#f8fafd] dark:hover:bg-[#121b2b]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(ch.id)}
                    className="flex-1 min-w-0 p-4 flex items-center gap-3 text-left"
                  >
                    <Avatar initials={ch.initials} accent={ch.accent} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold truncate">{ch.title}</p>
                        <span className="font-mono text-[11px] text-[#7b8799] shrink-0">{last?.time ?? ''}</span>
                      </div>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8] truncate mt-0.5">
                        {last ? `${last.senderName}: ${last.text}` : ch.subtitle}
                      </p>
                    </div>
                    {ch.unread > 0 && (
                      <span className="font-mono text-xs font-bold text-[#198744] dark:text-[#d4ff33] tabular-nums">
                        {ch.unread}
                      </span>
                    )}
                  </button>
                  {canManageChats && (
                    <button
                      type="button"
                      aria-label={`Hapus percakapan ${ch.title}`}
                      title="Hapus percakapan"
                      onClick={() => deleteChatThread(ch.id)}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#7b8799] hover:text-red-600 dark:hover:text-red-400 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </aside>

          {/* Active conversation */}
          <section className="md:col-span-8 flex flex-col">
            {activeThread ? (
              <>
                <header className="px-5 py-4 border-b border-[#ebf0f6] dark:border-[#1f2b3e] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar initials={activeThread.initials} accent={activeThread.accent} size="sm" />
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold truncate">{activeThread.title}</h2>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8] truncate">{activeThread.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {activeThread.targetPlayerId && (
                      <button
                        type="button"
                        onClick={() => {
                          const pid = activeThread.targetPlayerId!;
                          const next = isBlocked
                            ? state.privacy.blockedPlayerIds.filter((id) => id !== pid)
                            : [...state.privacy.blockedPlayerIds, pid];
                          updatePrivacy({ blockedPlayerIds: next });
                          notify(isBlocked ? 'Blokir dibuka.' : `${activeThread.title} diblokir.`, 'info');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#526077] hover:text-red-600 whitespace-nowrap"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>{isBlocked ? 'Buka blokir' : 'Blokir'}</span>
                      </button>
                    )}
                    {canManageChats && (
                      <button
                        type="button"
                        onClick={() => deleteChatThread(activeThread.id)}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold text-red-600 dark:text-red-400 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </header>

                <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px]">
                  {activeThread.messages.length === 0 ? (
                    <p className="text-xs text-[#7b8799] text-center py-12">Belum ada pesan. Mulai percakapan di bawah.</p>
                  ) : (
                    activeThread.messages.map((msg) => {
                      const isMine = msg.senderId === currentUser?.id;
                      return (
                        <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                          <p className="text-[11px] text-[#7b8799] mb-1">
                            {isMine ? 'Kamu' : msg.senderName} · {msg.time}
                          </p>
                          <div
                            className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                              isMine
                                ? 'bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a]'
                                : 'bg-[#ebf0f6] dark:bg-[#161f31] text-[#131b2c] dark:text-white'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleSend} className="p-4 border-t border-[#ebf0f6] dark:border-[#1f2b3e] space-y-2">
                  {!isBlocked && (
                    <div className="flex flex-wrap gap-1.5">
                      {['Siap, OTW!', 'Iuran sudah lunas ya', 'Yuk main bareng minggu ini'].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendChatMessage(activeThread.id, q)}
                          className="px-2.5 py-1 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[11px] text-[#526077] dark:text-[#94a3b8] hover:text-[#131b2c] dark:hover:text-white"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      disabled={isBlocked}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={isBlocked ? 'Pemain ini sedang kamu blokir.' : 'Tulis pesan...'}
                      className="flex-1 h-11 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={isBlocked}
                      aria-label="Kirim pesan"
                      className="w-11 h-11 inline-flex items-center justify-center rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] disabled:opacity-40"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="p-10 text-center text-sm text-[#7b8799]">Pilih percakapan di sebelah kiri.</div>
            )}
          </section>
        </div>
      )}

      <Modal open={privacyOpen} title="Siapa yang boleh kirim pesan?" onClose={() => setPrivacyOpen(false)}>
        <div className="space-y-3">
          {(
            [
              ['semua', 'Semua pemain', 'Siapa saja di B-SCORE dapat memulai DM.'],
              ['pengikut', 'Yang aku ikuti saja', 'Hanya pemain yang sudah kamu ikuti.'],
              ['komunitas', 'Satu komunitas saja', 'Hanya anggota dari klub yang sama.'],
            ] as const
          ).map(([val, title, desc]) => (
            <label
              key={val}
              className="flex items-start gap-3 p-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] cursor-pointer"
            >
              <input
                type="radio"
                name="dm-privacy"
                checked={state.privacy.dmFrom === val}
                onChange={() => {
                  updatePrivacy({ dmFrom: val });
                  notify('Pengaturan privasi pesan diperbarui.');
                }}
                className="mt-1 accent-[#198744]"
              />
              <div>
                <p className="text-sm font-bold">{title}</p>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">{desc}</p>
              </div>
            </label>
          ))}
        </div>
      </Modal>

      <CleanupConfirmModal
        scope={clearOpen ? 'chats' : null}
        onClose={() => setClearOpen(false)}
        onConfirm={() => {
          clearAllChats();
          setClearOpen(false);
        }}
      />
    </div>
  );
};
