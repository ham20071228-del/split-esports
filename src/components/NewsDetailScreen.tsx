import { useState } from 'react';
import { ArrowLeft, Bookmark, Check, Heart, Share2 } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../data/catalog';
import { NewsArticle } from '../types/esports';

interface NewsDetailScreenProps {
  article: NewsArticle;
  relatedArticles: NewsArticle[];
  isBookmarked: boolean;
  onBack: () => void;
  onToggleBookmark: (articleId: string) => void;
  onLikeArticle: (article: NewsArticle) => Promise<void>;
  onSelectRelated: (article: NewsArticle) => void;
}

export function NewsDetailScreen({
  article,
  relatedArticles,
  isBookmarked,
  onBack,
  onToggleBookmark,
  onLikeArticle,
  onSelectRelated,
}: NewsDetailScreenProps) {
  const [imgError, setImgError] = useState(false);
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleLike = async () => {
    if (liked) return;
    setLiked(true);
    await onLikeArticle(article);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(`${article.title}\n${window.location.href}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const paragraphs = article.content
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const publishedDate = (() => {
    const d = new Date(article.publishedAt);
    if (Number.isNaN(d.getTime())) return article.publishedAt;
    return d.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  })();

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl text-slate-200 hover:bg-white/6 inline-flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>뉴스 피드</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleBookmark(article.id)}
            aria-label="기사 북마크"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#131722] border border-white/10 hover:border-white/25 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <Bookmark
              className={`w-4 h-4 ${isBookmarked ? 'fill-[#FF4655] text-[#FF4655]' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="기사 링크 복사"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#131722] border border-white/10 hover:border-white/25 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Article Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="text-[#FF6B78] font-semibold">{article.category}</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-300">{article.game}</span>
          <span aria-hidden="true">·</span>
          <span>{publishedDate}</span>
          <span aria-hidden="true">·</span>
          <span>{article.readTime}</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight text-balance">
          {article.title}
        </h1>

        <p className="text-sm text-slate-400">작성: {article.author}</p>
      </header>

      {/* Hero Photo */}
      <div className="rounded-2xl overflow-hidden border border-white/8 bg-[#131722] aspect-[16/9]">
        <img
          src={imgError ? EDITORIAL_IMAGES.trophyStage : article.imageUrl}
          alt={article.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Key Takeaways from summary_bullets */}
      {article.summaryBullets.length > 0 && (
        <section className="rounded-2xl bg-[#131722] border border-white/8 p-5 space-y-2.5 max-w-2xl">
          <h2 className="text-xs font-semibold text-[#FF6B78]">핵심 요약</h2>
          <ul className="space-y-2 text-sm text-slate-200 leading-relaxed list-disc pl-5">
            {article.summaryBullets.map((bullet, idx) => (
              <li key={idx}>{bullet}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Article Body */}
      <article className="space-y-4 text-[15px] sm:text-base text-slate-200 leading-[1.75] max-w-2xl">
        {article.summary &&
          article.summary !== article.content &&
          !article.summaryBullets.includes(article.summary) && (
            <p className="text-base sm:text-lg font-medium text-white leading-relaxed pb-3 border-b border-white/8">
              {article.summary}
            </p>
          )}
        {paragraphs.map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </article>

      {/* Reaction Row */}
      <div className="pt-4 border-t border-white/8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleLike}
          className={`min-h-[44px] px-4 rounded-xl border inline-flex items-center gap-2 text-sm font-semibold transition-colors cursor-pointer ${
            liked
              ? 'bg-[#FF4655]/15 border-[#FF4655] text-[#FF6B78]'
              : 'bg-[#131722] border-white/10 hover:border-white/25 text-slate-200'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-[#FF4655] text-[#FF4655]' : ''}`} />
          <span>좋아요</span>
          <span className="font-mono-num">{article.likes.toLocaleString()}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="min-h-[44px] px-4 rounded-xl bg-[#131722] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-300 inline-flex items-center gap-2 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>링크 복사됨</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" />
              <span>기사 공유</span>
            </>
          )}
        </button>
      </div>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section className="pt-6 border-t border-white/8 space-y-3">
          <h2 className="text-base font-bold text-white">함께 읽을 기사</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {relatedArticles.slice(0, 2).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectRelated(item)}
                className="text-left rounded-2xl bg-[#131722] border border-white/8 hover:border-white/20 p-4 space-y-1.5 transition-colors cursor-pointer"
              >
                <div className="text-[11px] text-slate-400">
                  <span className="text-[#FF6B78]">{item.category}</span> · {item.game}
                </div>
                <div className="text-sm font-semibold text-white line-clamp-2 leading-snug">
                  {item.title}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
