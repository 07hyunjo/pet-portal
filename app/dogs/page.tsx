'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { calculateAge } from '@/lib/age';

interface Dog {
  id: string;
  gov_reg_no: string | null;
  name: string;
  breed: string;
  gender: string | null;
  birth_date: string | null;
  owner_name: string | null;
  status: string;
  created_at: string;
}

export default function DogsListPage() {
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function fetchDogs() {
      setLoading(true);
      const { data, error } = await supabase
        .from('dogs')
        .select('id, gov_reg_no, name, breed, gender, birth_date, owner_name, status, created_at')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('목록 조회 오류:', error.message);
      } else if (data) {
        setDogs(data);
      }
      setLoading(false);
    }
    fetchDogs();
  }, []);

  const filteredDogs = dogs.filter((dog) => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return true;
    return (
      dog.name.toLowerCase().includes(keyword) ||
      dog.breed.toLowerCase().includes(keyword) ||
      dog.id.toLowerCase().includes(keyword) ||
      (dog.owner_name && dog.owner_name.toLowerCase().includes(keyword))
    );
  });

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex flex-col text-gray-900">
      <header className="bg-[#003675] text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="bg-white text-[#003675] text-xs px-2 py-0.5 rounded font-extrabold">가상행정</span>
            반려동물 등록포털
          </Link>
         <nav className="flex gap-6 text-sm font-medium">
            <Link href="/register" className="hover:underline">출생신고</Link>
            <Link href="/dogs" className="hover:underline">주민등록 명부</Link>
            <Link href="/memorial" className="hover:underline">별빛언덕</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[#003675] mb-1">주민등록 명부</h1>
            <p className="text-sm text-gray-500">
              총 <span className="font-bold text-gray-800">{dogs.length}</span>마리의 반려견이 등록되어 있습니다.
            </p>
          </div>
          <Link
            href="/register"
            className="bg-[#003675] hover:bg-[#002857] text-white text-sm font-semibold px-5 py-2.5 rounded-lg text-center transition"
          >
            + 새 출생신고
          </Link>
        </div>

        <div className="mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="이름, 견종, 등록번호(DOG-...), 보호자 이름으로 검색"
            className="w-full bg-white border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#003675] shadow-sm"
          />
        </div>

        {loading ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-500 text-sm">
            명부를 불러오는 중입니다...
          </div>
        ) : filteredDogs.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <p className="text-gray-600 mb-4">
              {search ? '검색 조건에 맞는 반려견이 없습니다.' : '아직 등록된 반려견이 없습니다.'}
            </p>
            {!search && (
              <Link
                href="/register"
                className="inline-block bg-[#003675] text-white text-sm font-semibold px-5 py-2.5 rounded-lg"
              >
                첫 번째 출생신고 하러 가기
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDogs.map((dog) => (
              <Link
                key={dog.id}
                href={`/dogs/${dog.id}`}
                className="bg-white border border-gray-200 hover:border-[#003675] rounded-xl p-5 shadow-sm transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-semibold text-[#003675] bg-blue-50 px-2 py-0.5 rounded">
                      {dog.id}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
                        dog.status === 'memorial'
                          ? 'bg-purple-50 text-purple-700'
                          : 'bg-green-50 text-green-700'
                      }`}
                    >
                      {dog.status === 'memorial' ? '별빛언덕' : '생존'}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">{dog.name}</h2>
                  <p className="text-sm text-gray-600">
                    {dog.breed} · {dog.gender || '미상'} · <span className="font-semibold text-[#003675]">{calculateAge(dog.birth_date)}</span>
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span>보호자: {dog.owner_name || '미기재'}</span>
                  <span>{dog.birth_date || '생일 미기재'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-gray-200 py-6 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center text-xs text-gray-500">
          본 서비스는 반려가족 커뮤니티 및 기념용 가상 행정포털이며, 법적 효력이 없습니다.
        </div>
      </footer>
    </div>
  );
}