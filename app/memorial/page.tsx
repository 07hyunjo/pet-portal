'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { calculateAge } from '@/lib/age';

interface Dog {
  id: string;
  name: string;
  breed: string;
  gender: string | null;
  birth_date: string | null;
  owner_name: string | null;
  photo_url: string | null;
  status: string;
}

const STARLIGHT_HILL_URL =
  process.env.NEXT_PUBLIC_STARLIGHT_HILL_URL || 'http://localhost:5173';

function buildStarlightUrl(dog: Dog) {
  const epitaph = dog.birth_date
    ? `${dog.birth_date} 출생 · 영원한 별 ${dog.name}`
    : `영원히 기억할 소중한 가족, ${dog.name}`;

  const params = new URLSearchParams({
    id: dog.id,
    name: dog.name,
    breed: dog.breed,
    epitaph,
    ...(dog.photo_url ? { photo: dog.photo_url } : {}),
  });

  return `${STARLIGHT_HILL_URL}/?${params.toString()}`;
}

export default function MemorialPage() {
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMemorialDogs() {
      setLoading(true);
      const { data, error } = await supabase
        .from('dogs')
        .select('id, name, breed, gender, birth_date, owner_name, photo_url, status')
        .eq('status', 'memorial')
        .order('created_at', { ascending: false });

      if (!error && data) setDogs(data);
      setLoading(false);
    }
    fetchMemorialDogs();
  }, []);

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col">
      <header className="bg-[#0b1120]/90 border-b border-slate-800 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight text-white">
            <span className="bg-amber-300 text-slate-950 text-xs px-2 py-0.5 rounded font-extrabold">별빛언덕</span>
            반려동물 추모관
          </Link>
          <nav className="flex gap-6 text-sm font-medium text-slate-300">
            <Link href="/register" className="hover:text-white transition">출생신고</Link>
            <Link href="/dogs" className="hover:text-white transition">주민등록 명부</Link>
            <Link href="/memorial" className="text-amber-300 underline">별빛언덕</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <p className="text-xs tracking-[0.3em] text-amber-300/90 font-semibold mb-2">
            STARLIGHT HILL MEMORIAL
          </p>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">별빛언덕</h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            카드를 누르면 해당 아이의 3D 별빛언덕 추모 공간으로 이동합니다.
          </p>
        </div>

        {loading ? (
          <div className="text-center text-slate-400 py-16 text-sm">별빛언덕을 불러오는 중입니다...</div>
        ) : dogs.length === 0 ? (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-14 text-center">
            <p className="text-slate-300 mb-2">아직 별빛언덕에 등록된 아이가 없습니다.</p>
            <p className="text-xs text-slate-500">
              강아지 상세 페이지 → [정보 수정]에서 등록 상태를 &lsquo;별빛언덕 (기념)&rsquo;으로 변경하면 이곳에 모셔집니다.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dogs.map((dog) => {
              const starlightUrl = buildStarlightUrl(dog);
              return (
                <div
                  key={dog.id}
                  className="group bg-slate-900/80 border border-slate-800 hover:border-amber-300/60 rounded-2xl overflow-hidden transition flex flex-col"
                >
                  <a
                    href={starlightUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex flex-col"
                  >
                    <div className="h-48 bg-slate-800/80 flex items-center justify-center overflow-hidden">
                      {dog.photo_url ? (
                        <img
                          src={dog.photo_url}
                          alt={dog.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <span className="text-4xl opacity-60">✨</span>
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-mono text-amber-300/90 bg-amber-300/10 px-2 py-0.5 rounded">
                            {dog.id}
                          </span>
                          <span className="text-[11px] text-amber-300 font-semibold">3D 입장 →</span>
                        </div>
                        <h2 className="text-xl font-bold text-white mb-1">{dog.name}</h2>
                        <p className="text-xs text-slate-400">
                          {dog.breed} · {dog.gender || '미상'} · {calculateAge(dog.birth_date)}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
                        <span>보호자: {dog.owner_name || '미기재'}</span>
                        <span>{dog.birth_date || '생일 미기재'}</span>
                      </div>
                    </div>
                  </a>
                  <div className="px-5 py-2.5 bg-slate-950/60 border-t border-slate-800 text-right">
                    <Link
                      href={`/dogs/${dog.id}`}
                      className="text-[11px] text-slate-400 hover:text-white transition"
                    >
                      프로필 · 증명서 보기 →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-6 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center text-xs text-slate-500">
          본 공간은 반려가족 커뮤니티 및 기념용 포털에서 제공되며, 법적 효력이 없습니다.
        </div>
      </footer>
    </div>
  );
}