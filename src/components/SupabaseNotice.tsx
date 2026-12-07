import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Database,
  ExternalLink,
  LogIn,
  RefreshCw,
} from 'lucide-react';
import { SUPABASE_SQL_PERMISSION_FIX } from '../services/esportsService';
import { SupabaseErrorInfo } from '../types/esports';

interface SupabaseNoticeProps {
  error: SupabaseErrorInfo | null;
  loading: boolean;
  isEmpty: boolean;
  emptyTitle: string;
  emptyDescription: string;
  onRetry: () => void;
  onOpenAuth?: () => void;
}

const SQL_EDITOR_URL =
  'https://supabase.com/dashboard/project/zlkcfgfetggggncrmcux/sql/new';

export function SupabaseNotice({
  error,
  loading,
  isEmpty,
  emptyTitle,
  emptyDescription,
  onRetry,
  onOpenAuth,
}: SupabaseNoticeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SQL_PERMISSION_FIX);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="데이터 불러오는 중">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-2xl bg-[#131722] border border-white/8 p-4 animate-pulse"
          >
            <div className="h-3 w-28 bg-white/10 rounded mb-3" />
            <div className="h-5 w-3/4 bg-white/10 rounded mb-2" />
            <div className="h-4 w-1/2 bg-white/8 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-[#131722] border border-[#FF4655]/30 p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FF4655]/15 text-[#FF4655] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-base font-semibold text-white">
              {error.isPermissionError
                ? `Supabase '${error.table}' 권한 설정이 필요합니다`
                : `Supabase 데이터를 불러오지 못했습니다`}
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {error.isPermissionError
                ? `클라이언트 공개 키(anon)로는 보안상 테이블 GRANT 권한을 직접 수정할 수 없습니다. 아래 SQL을 복사해 Supabase SQL Editor에서 1회 실행하거나, authenticated 계정만 허용된 경우 로그인해 주세요.`
                : error.message}
            </p>
          </div>
        </div>

        {error.isPermissionError && (
          <pre className="rounded-xl bg-[#0B0D12] border border-white/8 p-3 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
            {SUPABASE_SQL_PERMISSION_FIX}
          </pre>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FF4655] hover:bg-[#e13847] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>다시 불러오기</span>
          </button>

          {error.isPermissionError && (
            <>
              <button
                type="button"
                onClick={handleCopySql}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-slate-100 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>SQL 복사 완료</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>SQL 복사</span>
                  </>
                )}
              </button>

              <a
                href={SQL_EDITOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-slate-100 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-4 h-4" />
                <span>SQL Editor 열기</span>
              </a>

              {onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-slate-100 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>계정 로그인</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-2xl bg-[#131722] border border-white/8 p-8 text-center space-y-3">
        <div className="w-11 h-11 rounded-2xl bg-white/5 text-slate-400 flex items-center justify-center mx-auto">
          <Database className="w-5 h-5" />
        </div>
        <h3 className="text-base font-semibold text-white">{emptyTitle}</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
          {emptyDescription}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-slate-200 text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>새로고침</span>
        </button>
      </div>
    );
  }

  return null;
}
