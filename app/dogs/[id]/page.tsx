'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { calculateAge } from '@/lib/age';

interface Dog {
  id: string;
  gov_reg_no: string | null;
  name: string;
  breed: string;
  gender: string | null;
  is_neutered: boolean;
  birth_date: string | null;
  owner_name: string | null;
  photo_url?: string | null;
  pedigree_code?: string | null;
  father_id: string | null;
  mother_id: string | null;
  father_name_temp: string | null;
  mother_name_temp: string | null;
  status: string;
  created_at: string;
}

function DogDetailContent() {
  const params = useParams();
  const id = params?.id as string;

  const [dog, setDog] = useState<Dog | null>(null);
  const [father, setFather] = useState<Dog | null>(null);
  const [mother, setMother] = useState<Dog | null>(null);
  const [children, setChildren] = useState<Dog[]>([]);
  const [siblings, setSiblings] = useState<Dog[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [preordered, setPreordered] = useState(false);
  const [preorderLoading, setPreorderLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    async function fetchFamily() {
      setLoading(true);
      const { data: currentDog, error } = await supabase
        .from('dogs')
        .select('*')
        .eq('id', id)
        .single();

      if (error || !currentDog) {
        setDog(null);
        setLoading(false);
        return;
      }

      setDog(currentDog);

      if (currentDog.father_id) {
        const { data } = await supabase
          .from('dogs')
          .select('*')
          .eq('id', currentDog.father_id)
          .single();
        if (data) setFather(data);
      }

      if (currentDog.mother_id) {
        const { data } = await supabase
          .from('dogs')
          .select('*')
          .eq('id', currentDog.mother_id)
          .single();
        if (data) setMother(data);
      }

      const { data: kids } = await supabase
        .from('dogs')
        .select('*')
        .or(`father_id.eq.${currentDog.id},mother_id.eq.${currentDog.id}`)
        .order('birth_date', { ascending: true });
      if (kids) setChildren(kids);

      // 같은 부견 또는 모견을 가진 형제·자매 자동 매칭
      const parentConditions: string[] = [];
      if (currentDog.father_id) parentConditions.push(`father_id.eq.${currentDog.father_id}`);
      if (currentDog.mother_id) parentConditions.push(`mother_id.eq.${currentDog.mother_id}`);

      if (parentConditions.length > 0) {
        const { data: sibs } = await supabase
          .from('dogs')
          .select('*')
          .or(parentConditions.join(','))
          .neq('id', currentDog.id)
          .order('birth_date', { ascending: true });
        if (sibs) setSiblings(sibs);
      } else {
        setSiblings([]);
      }

      setLoading(false);
    }

    fetchFamily();
  }, [id]);

  // 카톡 공유용 가족 초대 링크 복사 (인증코드 자동 포함)
  const copyInviteLink = async (role: 'father' | 'mother') => {
    if (!dog) return;
    const baseUrl = window.location.origin;
    const codeQuery = dog.pedigree_code
      ? `&code=${encodeURIComponent(dog.pedigree_code)}`
      : '';
    const inviteUrl = `${baseUrl}/register?${role}=${dog.id}${codeQuery}`;
    const roleLabel = role === 'father' ? '부견(아빠)' : '모견(엄마)';
    const message = `[반려동물 행정포털] ${dog.name}(${dog.id})의 자녀 출생신고 초대장\n아래 링크로 등록하면 ${roleLabel}가 자동으로 인증·연결됩니다!\n${inviteUrl}`;

    try {
      await navigator.clipboard.writeText(message);
      setCopied(role);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      alert(`복사에 실패했습니다. 아래 주소를 직접 복사해 주세요:\n${inviteUrl}`);
    }
  };

  // 실물 주민등록증 사전등록 수요체크 클릭 기록
  const handlePreorderClick = async () => {
    if (!dog || preordered || preorderLoading) return;
    setPreorderLoading(true);
    try {
      const { error } = await supabase
        .from('card_preorders')
        .insert({ dog_id: dog.id });

      if (error) {
        alert('요청 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
      } else {
        setPreordered(true);
        alert('사전등록 신청(수요조사)이 접수되었습니다!\n실물 주민등록증 출시 시 정식 안내드리겠습니다.');
      }
    } finally {
      setPreorderLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center text-gray-500 text-sm">
        정보를 불러오는 중입니다...
      </div>
    );
  }

  if (!dog) {
    return (
      <div className="min-h-screen bg-[#f5f7fa] flex flex-col items-center justify-center gap-4">
        <p className="text-gray-700 font-medium">해당 등록번호({id})의 강아지를 찾을 수 없습니다.</p>
        <Link href="/dogs" className="bg-[#003675] text-white text-sm px-5 py-2.5 rounded-lg">
          주민등록 명부로 돌아가기
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex flex-col text-gray-900">
      <header className="bg-[#003675] text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="bg-white text-[#003675] text-xs px-2 py-0.5 rounded font-extrabold">행정</span>
            반려동물 등록포털
          </Link>
          <nav className="flex gap-6 text-sm font-medium">
            <Link href="/register" className="hover:underline">출생신고</Link>
            <Link href="/dogs" className="hover:underline">주민등록 명부</Link>
            <Link href="/memorial" className="hover:underline">별빛언덕</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <Link href="/dogs" className="text-sm text-[#003675] hover:underline font-medium">
            ← 목록으로 돌아가기
          </Link>
          <div className="flex items-center gap-2">
            {dog.status === 'memorial' && (
              <a
                href={`${process.env.NEXT_PUBLIC_STARLIGHT_HILL_URL || 'http://localhost:5173'}/?${new URLSearchParams({
                  id: dog.id,
                  name: dog.name,
                  breed: dog.breed,
                  epitaph: dog.birth_date
                    ? `${dog.birth_date} 출생 · 영원한 별 ${dog.name}`
                    : `영원히 기억할 소중한 가족, ${dog.name}`,
                  ...(dog.photo_url ? { photo: dog.photo_url } : {}),
                }).toString()}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-amber-300 px-3 py-1.5 rounded-lg transition"
              >
                별빛언덕 3D 가기
              </a>
            )}
            <Link
              href={`/dogs/${dog.id}/certificate`}
              className="text-xs font-semibold bg-[#003675] hover:bg-[#002857] text-white px-3 py-1.5 rounded-lg transition"
            >
              증명서 발급
            </Link>
            <Link
              href={`/dogs/${dog.id}/edit`}
              className="text-xs font-semibold bg-white border border-gray-300 hover:border-[#003675] text-gray-700 hover:text-[#003675] px-3 py-1.5 rounded-lg transition"
            >
              정보 수정
            </Link>
            <span className="text-xs font-mono bg-blue-50 text-[#003675] px-2.5 py-1 rounded font-bold">
              {dog.id}
            </span>
          </div>
        </div>

        <section className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-4">
              {dog.photo_url && (
                <img
                  src={dog.photo_url}
                  alt={dog.name}
                  className="w-16 h-16 rounded-full object-cover border border-gray-200"
                />
              )}
              <div>
                <span className="text-xs font-semibold text-[#003675]">반려견 주민등록표</span>
                <h1 className="text-3xl font-bold text-gray-900 mt-0.5">{dog.name}</h1>
              </div>
            </div>
            <span
              className={`text-xs px-3 py-1 rounded-full font-semibold ${
                dog.status === 'memorial'
                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                  : 'bg-green-50 text-green-700 border border-green-200'
              }`}
            >
              {dog.status === 'memorial' ? '별빛언덕 (기념)' : '생존 (등록됨)'}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-y-5 gap-x-4 text-sm">
            <div>
              <p className="text-gray-500 text-xs mb-1">견종</p>
              <p className="font-semibold">{dog.breed}</p>
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-1">성별 / 중성화</p>
              <p className="font-semibold">
                {dog.gender || '미상'} ({dog.is_neutered ? '중성화 완료' : '미완료'})
              </p>
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-1">생년월일 (연 나이)</p>
              <p className="font-semibold">
                {dog.birth_date || '미기재'} ({calculateAge(dog.birth_date)})
              </p>
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-1">정부 동물등록번호</p>
              <p className="font-semibold font-mono">{dog.gov_reg_no || '미등록'}</p>
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-1">보호자 (닉네임)</p>
              <p className="font-semibold">{dog.owner_name || '미기재'}</p>
            </div>
          </div>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm">
          <h2 className="text-lg font-bold text-[#003675] mb-6">가족관계 (족보 가계도)</h2>

          <div className="mb-6">
            <p className="text-xs font-semibold text-gray-500 mb-3 text-center">부모 세대</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
              {father ? (
                <Link
                  href={`/dogs/${father.id}`}
                  className="border-2 border-blue-200 hover:border-[#003675] bg-blue-50/40 rounded-lg p-4 text-center transition"
                >
                  <span className="text-[11px] font-bold text-[#003675]">부견 (아빠)</span>
                  <p className="font-bold text-lg mt-1">{father.name}</p>
                  <p className="text-xs text-gray-600">{father.breed} · {father.id}</p>
                </Link>
              ) : (
                <div className="border border-dashed border-gray-300 bg-gray-50 rounded-lg p-4 text-center">
                  <span className="text-[11px] font-bold text-gray-400">부견 (아빠)</span>
                  <p className="font-semibold text-gray-600 mt-1">
                    {dog.father_name_temp || '미등록'}
                  </p>
                </div>
              )}

              {mother ? (
                <Link
                  href={`/dogs/${mother.id}`}
                  className="border-2 border-pink-200 hover:border-pink-500 bg-pink-50/40 rounded-lg p-4 text-center transition"
                >
                  <span className="text-[11px] font-bold text-pink-700">모견 (엄마)</span>
                  <p className="font-bold text-lg mt-1">{mother.name}</p>
                  <p className="text-xs text-gray-600">{mother.breed} · {mother.id}</p>
                </Link>
              ) : (
                <div className="border border-dashed border-gray-300 bg-gray-50 rounded-lg p-4 text-center">
                  <span className="text-[11px] font-bold text-gray-400">모견 (엄마)</span>
                  <p className="font-semibold text-gray-600 mt-1">
                    {dog.mother_name_temp || '미등록'}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-center my-2">
            <div className="w-0.5 h-6 bg-gray-300"></div>
          </div>

          <div className="max-w-xs mx-auto border-2 border-[#003675] bg-[#003675]/5 rounded-lg p-4 text-center">
            <span className="text-[11px] font-bold text-[#003675]">본인</span>
            <p className="font-bold text-xl mt-0.5">{dog.name}</p>
            <p className="text-xs text-gray-600">{dog.breed}</p>
          </div>

          <div className="flex justify-center my-2">
            <div className="w-0.5 h-6 bg-gray-300"></div>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-500 mb-3 text-center">
              자녀 ({children.length}마리)
            </p>
            {children.length === 0 ? (
              <p className="text-center text-xs text-gray-400 py-3">
                아직 연결된 자녀가 없습니다.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-2xl mx-auto">
                {children.map((kid) => (
                  <Link
                    key={kid.id}
                    href={`/dogs/${kid.id}`}
                    className="border border-gray-200 hover:border-[#003675] rounded-lg p-3 text-center transition bg-white"
                  >
                    <p className="font-bold text-sm">{kid.name}</p>
                    <p className="text-[11px] text-gray-500">{kid.breed}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 형제·자매 자동 매칭 */}
          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 mb-3 text-center">
              형제·자매 ({siblings.length}마리)
            </p>
            {siblings.length === 0 ? (
              <p className="text-center text-xs text-gray-400 py-2">
                같은 부모로 등록된 형제·자매가 아직 없습니다.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-2xl mx-auto">
                {siblings.map((sib) => (
                  <Link
                    key={sib.id}
                    href={`/dogs/${sib.id}`}
                    className="border border-gray-200 hover:border-[#003675] rounded-lg p-3 text-center transition bg-white"
                  >
                    <p className="font-bold text-sm">{sib.name}</p>
                    <p className="text-[11px] text-gray-500">{sib.breed}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 가족 초대 / 족보 인증 링크 공유 */}
          <div className="mt-8 pt-6 border-t border-gray-100 bg-blue-50/50 rounded-xl p-5 text-center">
            <p className="text-sm font-bold text-[#003675] mb-1">
              우리 애 족보 초대장 보내기 (카톡 공유)
            </p>
            <p className="text-xs text-gray-600 mb-4">
              지인이나 브리더에게 아래 링크를 보내면 {dog.name}이(가) 부모로 자동 선택된 상태로 출생신고가 열립니다.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => copyInviteLink(dog.gender === '암컷' ? 'mother' : 'father')}
                className="bg-[#003675] hover:bg-[#002857] text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition cursor-pointer"
              >
                {copied
                  ? '초대 링크가 복사되었습니다!'
                  : `${dog.name}을(를) ${dog.gender === '암컷' ? '모견' : '부견'}으로 연결하는 링크 복사`}
              </button>
            </div>
          </div>
          {/* 실물 주민등록증 사전등록 신청 (수요체크용) */}
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-5 text-center">
            <p className="text-sm font-bold text-amber-900 mb-1">
              실물 반려견 주민등록증 (출시 예정)
            </p>
            <p className="text-xs text-amber-800/80 mb-4">
              카드 제작 및 결제 시스템 준비 중입니다. 관심이 있으시면 사전등록 버튼을 눌러주세요!
            </p>
            <button
              type="button"
              onClick={handlePreorderClick}
              disabled={preordered || preorderLoading}
              className={`text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer ${
                preordered
                  ? 'bg-gray-300 text-gray-600 cursor-default'
                  : 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm'
              }`}
            >
              {preorderLoading
                ? '접수 중...'
                : preordered
                ? '사전등록 신청 완료!'
                : '실물 주민등록증 사전등록 신청'}
            </button>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-gray-200 py-6 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center text-xs text-gray-500">
          본 서비스는 반려가족 커뮤니티 및 기념용 포털이며, 법적 효력이 없습니다.
        </div>
      </footer>
    </div>
  );
}

export default function DogDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center text-gray-500 text-sm">
          정보를 불러오는 중입니다...
        </div>
      }
    >
      <DogDetailContent />
    </Suspense>
  );
}