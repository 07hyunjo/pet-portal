'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/';
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) router.replace(nextUrl);
    });
  }, [router, nextUrl]);

  const handleGoogleLogin = async () => {
    setLoading(true);
    const redirectTo = `${window.location.origin}${nextUrl}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });

    if (error) {
      alert(`로그인 오류: ${error.message}`);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex flex-col text-gray-900">
      <header className="bg-[#003675] text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="bg-white text-[#003675] text-xs px-2 py-0.5 rounded font-extrabold">행정</span>
            반려동물 등록포털
          </Link>
          <nav className="flex gap-6 text-sm font-medium">
            <Link href="/dogs" className="hover:underline">주민등록 명부</Link>
            <Link href="/memorial" className="hover:underline">별빛언덕</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm text-center">
          <h1 className="text-2xl font-bold text-[#003675] mb-2">보호자 로그인</h1>
          <p className="text-sm text-gray-500 mb-8 leading-relaxed">
            명부·족보·별빛언덕 구경은 로그인 없이 가능하며,<br />
            <strong>신규 출생신고</strong>와 <strong>정보 수정</strong>은 로그인 후 이용할 수 있습니다.
          </p>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-800 font-semibold py-3 px-4 rounded-xl transition cursor-pointer disabled:opacity-60"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {loading ? '구글 로그인 중...' : 'Google 계정으로 시작하기'}
          </button>

          <Link
            href="/dogs"
            className="inline-block mt-6 text-xs text-gray-500 hover:underline"
          >
            로그인 없이 명부 구경하러 가기 →
          </Link>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center text-gray-500 text-sm">
          로그인 화면을 불러오는 중입니다...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}