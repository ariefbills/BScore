import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { BackLink, EmptyState } from '../components/Shared';
import { HELP_ARTICLES, HELP_CATEGORIES } from '../data/helpData';
import { navigate } from '../utils/router';

export const HelpCenterView: React.FC<{ slug?: string }> = ({ slug }) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const article = slug ? HELP_ARTICLES.find((a) => a.slug === slug) : undefined;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HELP_ARTICLES.filter((a) => {
      if (activeCategory !== 'all' && a.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.steps.some((s) => s.toLowerCase().includes(q)) ||
        (a.glossary?.some((g) => g.term.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q)) ?? false)
      );
    });
  }, [activeCategory, query]);

  if (slug && article) {
    const category = HELP_CATEGORIES.find((c) => c.id === article.categoryId);
    const related = HELP_ARTICLES.filter(
      (a) => a.categoryId === article.categoryId && a.slug !== article.slug
    ).slice(0, 4);

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <BackLink to="/bantuan" label="Semua panduan" />

        <article className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 md:p-8 space-y-6">
          <header className="space-y-2 pb-5 border-b border-[#ebf0f6] dark:border-[#1f2b3e]">
            <p className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33]">
              Pusat Bantuan · {category?.title}
            </p>
            <h1 className="font-display italic font-extrabold text-3xl md:text-4xl text-[#131b2c] dark:text-white leading-tight">
              {article.title}
            </h1>
            <p className="text-sm md:text-base text-[#526077] dark:text-[#94a3b8] leading-relaxed">
              {article.summary}
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#131b2c] dark:text-white">Langkah-langkah</h2>
            <ol className="space-y-3">
              {article.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3.5 text-sm md:text-[15px] leading-relaxed text-[#131b2c] dark:text-[#e2e8f0]">
                  <span className="w-6 h-6 mt-0.5 rounded-lg bg-[#ebf0f6] dark:bg-[#161f31] font-mono text-xs font-bold text-[#0e172a] dark:text-[#d4ff33] inline-flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {article.glossary && article.glossary.length > 0 && (
            <section className="pt-4 border-t border-[#ebf0f6] dark:border-[#1f2b3e] space-y-3">
              <h2 className="text-base font-bold text-[#131b2c] dark:text-white">Istilah &amp; tombol penting</h2>
              <dl className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                {article.glossary.map((item) => (
                  <div key={item.term} className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 text-sm">
                    <dt className="sm:col-span-4 font-semibold text-[#131b2c] dark:text-white">{item.term}</dt>
                    <dd className="sm:col-span-8 text-[#526077] dark:text-[#94a3b8]">{item.desc}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {article.notes && article.notes.length > 0 && (
            <section className="rounded-xl bg-[#f4f7fb] dark:bg-[#131c2c] p-4 space-y-1.5 text-xs md:text-sm text-[#526077] dark:text-[#cbd5e1]">
              <h2 className="font-bold text-[#131b2c] dark:text-white">Catatan</h2>
              {article.notes.map((n, i) => (
                <p key={i}>{n}</p>
              ))}
            </section>
          )}

          {article.tryRoute && (
            <div className="pt-4 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
              <button
                type="button"
                onClick={() => navigate(article.tryRoute!)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-sm font-bold transition-colors"
              >
                <span>{article.tryLabel ?? 'Buka fitur ini'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </article>

        {related.length > 0 && (
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#131b2c] dark:text-white">Topik terkait</h2>
            <ul className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {related.map((r) => (
                <li key={r.slug}>
                  <button
                    type="button"
                    onClick={() => navigate(`/bantuan/${r.slug}`)}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left text-sm font-medium hover:text-[#198744] dark:hover:text-[#d4ff33]"
                  >
                    <span>{r.title}</span>
                    <ArrowRight className="w-4 h-4 shrink-0 text-[#7b8799]" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  const popular = HELP_ARTICLES.filter((a) => a.popular);
  const isFiltering = query.trim().length > 0 || activeCategory !== 'all';

  return (
    <div className="space-y-8">
      {/* Search Hero */}
      <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-[#0e172a] text-white p-6 md:p-10 space-y-5">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d4ff33]">
            <BookOpen className="w-4 h-4" />
            <span>Pusat Bantuan B-SCORE</span>
          </p>
          <h1 className="mt-2 font-display italic font-extrabold text-3xl sm:text-4xl md:text-5xl leading-tight">
            Ada yang bisa kami bantu?
          </h1>
          <p className="mt-2 text-sm md:text-base text-white/75">
            Panduan lengkap untuk mabar, skor live, layar tayang TV, laga padel, papan rotasi, klasemen, komunitas, analisis reli 3D, dan siaran OBS.
          </p>
        </div>

        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-[#94a3b8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari panduan (mis. drawing, suara, americano, cek garis, OBS)..."
            className="w-full h-12 pl-11 pr-4 rounded-xl bg-white text-[#131b2c] placeholder:text-[#64748b] text-sm font-medium"
          />
        </div>
      </section>

      {/* Category filter bar */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31] overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveCategory('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
            activeCategory === 'all' ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white' : 'text-[#526077] dark:text-[#94a3b8]'
          }`}
        >
          Semua ({HELP_ARTICLES.length})
        </button>
        {HELP_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeCategory === cat.id ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white' : 'text-[#526077] dark:text-[#94a3b8]'
            }`}
          >
            {cat.title}
          </button>
        ))}
      </div>

      {isFiltering ? (
        searchResults.length === 0 ? (
          <EmptyState
            title="Panduan tidak ditemukan"
            description="Coba kata kunci lain seperti mabar, padel, rotasi, iuran, atau 3D."
            actionLabel="Tampilkan semua panduan"
            onAction={() => {
              setQuery('');
              setActiveCategory('all');
            }}
          />
        ) : (
          <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {searchResults.map((a) => {
              const cat = HELP_CATEGORIES.find((c) => c.id === a.categoryId);
              return (
                <button
                  key={a.slug}
                  type="button"
                  onClick={() => navigate(`/bantuan/${a.slug}`)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#f8fafd] dark:hover:bg-[#131c2c]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33]">{cat?.title}</p>
                    <h2 className="text-base font-bold text-[#131b2c] dark:text-white mt-0.5">{a.title}</h2>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-1">{a.summary}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0 text-[#7b8799]" />
                </button>
              );
            })}
          </div>
        )
      ) : (
        <>
          {/* Sering dicari */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#131b2c] dark:text-white">Sering dicari</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {popular.map((a) => (
                <button
                  key={a.slug}
                  type="button"
                  onClick={() => navigate(`/bantuan/${a.slug}`)}
                  className="text-left rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] hover:border-[#198744] dark:hover:border-[#d4ff33] p-5 space-y-1.5 transition-colors"
                >
                  <h3 className="text-sm font-bold text-[#131b2c] dark:text-white">{a.title}</h3>
                  <p className="text-xs text-[#526077] dark:text-[#94a3b8] line-clamp-2">{a.summary}</p>
                </button>
              ))}
            </div>
          </section>

          {/* 9 Category Sections */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {HELP_CATEGORIES.map((cat, idx) => {
              const items = HELP_ARTICLES.filter((a) => a.categoryId === cat.id);
              return (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <h2 className="text-base font-bold text-[#131b2c] dark:text-white">
                      {String(idx + 1).padStart(2, '0')}. {cat.title}
                    </h2>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-1">{cat.description}</p>
                    <ul className="mt-4 divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                      {items.map((a) => (
                        <li key={a.slug}>
                          <button
                            type="button"
                            onClick={() => navigate(`/bantuan/${a.slug}`)}
                            className="w-full py-2.5 flex items-center justify-between gap-2 text-left text-xs font-medium text-[#131b2c] dark:text-[#e2e8f0] hover:text-[#198744] dark:hover:text-[#d4ff33]"
                          >
                            <span>{a.title}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#7b8799]" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
};
