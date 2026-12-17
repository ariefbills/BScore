import React, { useState } from 'react';
import { ArrowRight, Heart, MessageSquare, Send } from 'lucide-react';
import { Avatar, BackLink, EmptyState, SafeImage } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { FeedPost } from '../types';
import { navigate } from '../utils/router';

export const FeedView: React.FC = () => {
  const { state, currentUser, addFeedPost, toggleFeedLike, addFeedComment } = useApp();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<FeedPost['category']>('Momen');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const uid = currentUser?.id ?? 'guest';
  const userClubName =
    state.communities.find((c) => currentUser?.communityIds.includes(c.id))?.name ?? '';

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addFeedPost({
      authorId: currentUser?.id ?? 'p-arief',
      authorName: currentUser?.name ?? 'Arief Pratama',
      authorInitials: currentUser?.initials ?? 'AP',
      authorAccent: currentUser?.accentColor ?? 'bg-emerald-700',
      communityName: userClubName,
      category,
      text: text.trim(),
    });
    setText('');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <BackLink to="/" label="Mabar" />
        <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
          Beranda &amp; Highlight
        </h1>
        <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
          Bagikan momen mabar, ajakan main, hasil laga, dan cuplikan analisis reli ke komunitas.
        </p>
      </div>

      <form
        onSubmit={handlePost}
        className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3"
      >
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ceritakan hasil mabar, cari partner, atau bagikan highlight hari ini..."
          className="w-full p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <select
            aria-label="Kategori kiriman"
            value={category}
            onChange={(e) => setCategory(e.target.value as FeedPost['category'])}
            className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold"
          >
            {(['Momen', 'Hasil Laga', 'Highlight', 'Ajakan Mabar', 'Analisis Reli'] as const).map((c) => (
              <option key={c} value={c} className="bg-white dark:bg-[#0f1623]">{c}</option>
            ))}
          </select>
          <button
            type="submit"
            className="h-9 px-4 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold"
          >
            Bagikan
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {state.feed.length === 0 ? (
          <EmptyState
            title="Beranda masih kosong"
            description="Bagikan momen mabar, ajakan main, atau hasil laga pertamamu menggunakan formulir di atas."
          />
        ) : (
          state.feed.map((post) => {
          const liked = post.likes.includes(uid);
          const draft = commentDrafts[post.id] ?? '';
          return (
            <article
              key={post.id}
              className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] overflow-hidden"
            >
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/pemain/${post.authorId}`)}
                    className="flex items-center gap-3 text-left"
                  >
                    <Avatar initials={post.authorInitials} accent={post.authorAccent} size="sm" />
                    <div>
                      <p className="text-sm font-bold">{post.authorName}</p>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                        {post.category}
                        {post.communityName ? ` · ${post.communityName}` : ''}
                        {' · '}
                        {post.createdAt}
                      </p>
                    </div>
                  </button>
                </div>

                <p className="text-sm leading-relaxed text-[#131b2c] dark:text-[#e2e8f0]">{post.text}</p>

                {post.image && (
                  <div className="aspect-video rounded-xl overflow-hidden bg-[#0c1626]">
                    <SafeImage src={post.image} alt={post.category} />
                  </div>
                )}

                {post.linkedRoute && (
                  <button
                    type="button"
                    onClick={() => navigate(post.linkedRoute!)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#198744] dark:text-[#d4ff33] hover:underline"
                  >
                    <span>{post.linkedLabel ?? 'Buka tautan'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className="pt-3 border-t border-[#ebf0f6] dark:border-[#1f2b3e] flex items-center gap-5 text-xs text-[#526077] dark:text-[#94a3b8]">
                  <button
                    type="button"
                    onClick={() => toggleFeedLike(post.id)}
                    className={`inline-flex items-center gap-1.5 font-semibold ${liked ? 'text-red-600 dark:text-red-400' : ''}`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                    <span className="font-mono tabular-nums">{post.likes.length}</span>
                  </button>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4" />
                    <span className="font-mono tabular-nums">{post.comments.length} komentar</span>
                  </span>
                </div>

                {post.comments.length > 0 && (
                  <ul className="space-y-2 pt-2 text-xs">
                    {post.comments.map((cm) => (
                      <li key={cm.id} className="text-[#131b2c] dark:text-[#e2e8f0]">
                        <strong>{cm.authorName}</strong>{' '}
                        <span className="text-[#526077] dark:text-[#cbd5e1]">{cm.text}</span>{' '}
                        <span className="text-[#7b8799]">· {cm.createdAt}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addFeedComment(post.id, draft);
                    setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                  }}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                    placeholder="Tulis komentar..."
                    className="flex-1 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
                  />
                  <button
                    type="submit"
                    aria-label="Kirim komentar"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#ebf0f6] dark:bg-[#161f31]"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </article>
          );
        })
        )}
      </div>
    </div>
  );
};
