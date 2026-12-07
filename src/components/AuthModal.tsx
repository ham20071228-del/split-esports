import { useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthModalProps {
  open: boolean;
  userEmail: string | null;
  onClose: () => void;
  onAuthSuccess: () => void;
}

export function AuthModal({ open, userEmail, onClose, onAuthSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || loading) return;
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      setLoading(false);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      onAuthSuccess();
      onClose();
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      setLoading(false);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      if (data.session) {
        onAuthSuccess();
        onClose();
      } else {
        setInfoMsg('가입 확인 이메일이 전송되었습니다. 이메일 인증 후 로그인해 주세요.');
      }
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
    onAuthSuccess();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#131722] border border-white/12 p-5 sm:p-6 space-y-4"
      >
        <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto sm:hidden" />
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">
            {userEmail ? '계정 관리' : mode === 'signin' ? 'Supabase 계정 로그인' : '회원가입'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-white/8 flex items-center justify-center text-slate-400 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {userEmail ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#0B0D12] border border-white/8 p-4 space-y-1">
              <p className="text-xs text-slate-400">로그인된 이메일</p>
              <p className="text-sm font-semibold text-white">{userEmail}</p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleSignOut}
              className="w-full min-h-[46px] rounded-xl bg-white/8 hover:bg-white/12 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>로그아웃</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0D12] border border-white/8">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                  mode === 'signin' ? 'bg-[#1E2538] text-white' : 'text-slate-400'
                }`}
              >
                로그인
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                  mode === 'signup' ? 'bg-[#1E2538] text-white' : 'text-slate-400'
                }`}
              >
                회원가입
              </button>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">이메일</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0D12] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF4655]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">비밀번호</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6자 이상 입력"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0D12] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF4655]"
              />
            </div>

            {errorMsg && <p className="text-xs text-[#FF6B78] leading-relaxed">{errorMsg}</p>}
            {infoMsg && <p className="text-xs text-emerald-400 leading-relaxed">{infoMsg}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-[#FF4655] hover:bg-[#e13847] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {loading ? '처리 중...' : mode === 'signin' ? '로그인하고 데이터 불러오기' : '회원가입'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
