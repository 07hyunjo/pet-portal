'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { toPng } from 'html-to-image';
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
  photo_url: string | null;
  father_id: string | null;
  mother_id: string | null;
  father_name_temp: string | null;
  mother_name_temp: string | null;
  status: string;
  created_at: string;
}

type DocType = 'resident' | 'family' | 'birth' | 'memorial';

function CertificateContent() {
  const params = useParams();
  const id = params?.id as string;

 const certRef = useRef<HTMLDivElement>(null);
  const [savingImg, setSavingImg] = useState(false);
  const [docType, setDocType] = useState<DocType>('resident');
  const [dog, setDog] = useState<Dog | null>(null);
  const [father, setFather] = useState<Dog | null>(null);
  const [mother, setMother] = useState<Dog | null>(null);
  const [children, setChildren] = useState<Dog[]>([]);
  const [loading, setLoading] = useState(true);

  const today = new Date();
  const issuedDate = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;

  useEffect(() => {
    if (!id) return;

    async function fetchData() {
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
        const { data } = await supabase.from('dogs').select('*').eq('id', currentDog.father_id).single();
        if (data) setFather(data);
      }

      if (currentDog.mother_id) {
        const { data } = await supabase.from('dogs').select('*').eq('id', currentDog.mother_id).single();
        if (data) setMother(data);
      }

      const { data: kids } = await supabase
        .from('dogs')
        .select('*')
        .or(`father_id.eq.${currentDog.id},mother_id.eq.${currentDog.id}`)
        .order('birth_date', { ascending: true });
      if (kids) setChildren(kids);

      setLoading(false);
    }

    fetchData();
  }, [id]);

  // 증명서 영역을 고화질 PNG 이미지로 저장
  const handleSaveImage = async () => {
    if (!certRef.current || !dog || savingImg) return;
    setSavingImg(true);
    try {
      const dataUrl = await toPng(certRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `${dog.name}_${docType}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      alert('이미지 저장 중 오류가 발생했습니다. 외부 사진 CORS 문제일 수 있습니다.');
    } finally {
      setSavingImg(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center text-gray-500 text-sm">
        증명서를 준비하는 중입니다...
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
    <div className="min-h-screen bg-gray-100 text-gray-900 pb-16 print:bg-white print:pb-0">
      <div className="bg-[#003675] text-white shadow-md print:hidden">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href={`/dogs/${dog.id}`} className="text-sm font-medium hover:underline">
            ← {dog.name} 상세 페이지로
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveImage}
              disabled={savingImg}
              className="bg-amber-400 text-[#002857] hover:bg-amber-300 font-bold text-sm px-4 py-2 rounded-lg transition cursor-pointer disabled:opacity-60"
            >
              {savingImg ? '저장 중...' : '이미지(PNG) 저장'}
            </button>
            <button
              onClick={() => window.print()}
              className="bg-white text-[#003675] hover:bg-blue-50 font-bold text-sm px-4 py-2 rounded-lg transition cursor-pointer"
            >
              인쇄 / PDF 저장
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[210mm] mx-auto px-4 pt-6 pb-4 flex flex-wrap gap-2 print:hidden">
        <button
          onClick={() => setDocType('resident')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold border transition cursor-pointer ${
            docType === 'resident'
              ? 'bg-[#003675] text-white border-[#003675]'
              : 'bg-white text-gray-700 border-gray-300 hover:border-[#003675]'
          }`}
        >
          반려견 기본등록표
        </button>
        <button
          onClick={() => setDocType('family')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold border transition cursor-pointer ${
            docType === 'family'
              ? 'bg-[#003675] text-white border-[#003675]'
              : 'bg-white text-gray-700 border-gray-300 hover:border-[#003675]'
          }`}
        >
          가족관계증명서
        </button>
        <button
          onClick={() => setDocType('birth')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold border transition cursor-pointer ${
            docType === 'birth'
              ? 'bg-[#003675] text-white border-[#003675]'
              : 'bg-white text-gray-700 border-gray-300 hover:border-[#003675]'
          }`}
        >
          출생확인서 (기념용)
        </button>
        {dog.status === 'memorial' && (
          <button
            onClick={() => setDocType('memorial')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border transition cursor-pointer ${
              docType === 'memorial'
                ? 'bg-[#1e293b] text-amber-300 border-[#1e293b]'
                : 'bg-white text-slate-700 border-slate-300 hover:border-slate-700'
            }`}
          >
            별빛언덕 영구보존 확인서
          </button>
        )}
      </div>

      <div
        ref={certRef}
        className="max-w-[210mm] min-h-[270mm] mx-auto bg-white shadow-lg border border-gray-300 p-10 md:p-14 flex flex-col justify-between print:shadow-none print:border-0 print:p-8 print:m-0"
      >        <div>
          <div className="flex items-start justify-between border-b-2 border-black pb-4 mb-8">
            <div className="text-xs text-gray-600 space-y-0.5">
              <p>발급번호: {dog.id}-{today.getFullYear()}</p>
              <p>발급구분: 온라인 열람 · 기념용</p>
            </div>
            <div className="text-right text-xs text-gray-600">
              <p>반려동물 행정포털</p>
              <p className="font-mono">{issuedDate}</p>
            </div>
          </div>

          {docType === 'resident' && (
            <div>
              <h1 className="text-3xl font-bold text-center tracking-[0.25em] mb-8">
                반려견 기본등록표
              </h1>

              {dog.photo_url && (
                <div className="flex justify-center mb-6">
                  <div className="w-28 h-32 border border-gray-400 p-1 bg-white">
                    <img src={dog.photo_url} alt={dog.name} className="w-full h-full object-cover" />
                  </div>
                </div>
              )}

              <table className="w-full border-collapse border border-black text-sm mb-8">
                <tbody>
                  <tr>
                    <th className="border border-black bg-gray-100 py-3 px-4 w-1/4 text-left">등록번호</th>
                    <td className="border border-black py-3 px-4 w-1/4 font-mono font-bold">{dog.id}</td>
                    <th className="border border-black bg-gray-100 py-3 px-4 w-1/4 text-left">등록상태</th>
                    <td className="border border-black py-3 px-4 w-1/4 font-semibold">
                      {dog.status === 'memorial' ? '별빛언덕 (기념)' : '생존 (등록됨)'}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-gray-100 py-3 px-4 text-left">성명 (이름)</th>
                    <td className="border border-black py-3 px-4 font-bold text-base">{dog.name}</td>
                    <th className="border border-black bg-gray-100 py-3 px-4 text-left">견종 (품종)</th>
                    <td className="border border-black py-3 px-4">{dog.breed}</td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-gray-100 py-3 px-4 text-left">성별</th>
                    <td className="border border-black py-3 px-4">{dog.gender || '미상'}</td>
                    <th className="border border-black bg-gray-100 py-3 px-4 text-left">중성화 여부</th>
                    <td className="border border-black py-3 px-4">{dog.is_neutered ? '완료' : '미완료'}</td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-gray-100 py-3 px-4 text-left">생년월일</th>
                    <td className="border border-black py-3 px-4">{dog.birth_date || '미기재'}</td>
                    <th className="border border-black bg-gray-100 py-3 px-4 text-left">연 나이</th>
                    <td className="border border-black py-3 px-4 font-semibold">{calculateAge(dog.birth_date)}</td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-gray-100 py-3 px-4 text-left">정부 동물등록번호</th>
                    <td colSpan={3} className="border border-black py-3 px-4 font-mono">
                      {dog.gov_reg_no || '미등록'}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-black bg-gray-100 py-3 px-4 text-left">보호자 (닉네임)</th>
                    <td colSpan={3} className="border border-black py-3 px-4">
                      {dog.owner_name || '미기재'}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="text-center text-sm leading-relaxed text-gray-700 mt-10">
                위 반려견은 반려동물 행정포털 주민등록 명부에 위와 같이 등록되어 있음을 확인합니다.
              </p>
            </div>
          )}

          {docType === 'family' && (
            <div>
              <h1 className="text-3xl font-bold text-center tracking-[0.25em] mb-10">
                가족관계증명서
              </h1>

              <h2 className="text-sm font-bold mb-2">1. 본인 사항</h2>
              <table className="w-full border-collapse border border-black text-sm mb-8">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black py-2 px-3">등록번호</th>
                    <th className="border border-black py-2 px-3">이름</th>
                    <th className="border border-black py-2 px-3">견종</th>
                    <th className="border border-black py-2 px-3">성별 / 나이</th>
                    <th className="border border-black py-2 px-3">보호자</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-center">
                    <td className="border border-black py-2.5 px-3 font-mono">{dog.id}</td>
                    <td className="border border-black py-2.5 px-3 font-bold">{dog.name}</td>
                    <td className="border border-black py-2.5 px-3">{dog.breed}</td>
                    <td className="border border-black py-2.5 px-3">
                      {dog.gender || '미상'} / {calculateAge(dog.birth_date)}
                    </td>
                    <td className="border border-black py-2.5 px-3">{dog.owner_name || '미기재'}</td>
                  </tr>
                </tbody>
              </table>

              <h2 className="text-sm font-bold mb-2">2. 부모 및 자녀 사항</h2>
              <table className="w-full border-collapse border border-black text-sm mb-8">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black py-2 px-3 w-24">구분</th>
                    <th className="border border-black py-2 px-3">이름</th>
                    <th className="border border-black py-2 px-3">견종</th>
                    <th className="border border-black py-2 px-3">등록번호</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-center">
                    <td className="border border-black py-2.5 px-3 font-semibold">부견 (아빠)</td>
                    <td className="border border-black py-2.5 px-3 font-bold">
                      {father ? father.name : dog.father_name_temp || '미등록'}
                    </td>
                    <td className="border border-black py-2.5 px-3">{father ? father.breed : '-'}</td>
                    <td className="border border-black py-2.5 px-3 font-mono">{father ? father.id : '-'}</td>
                  </tr>
                  <tr className="text-center">
                    <td className="border border-black py-2.5 px-3 font-semibold">모견 (엄마)</td>
                    <td className="border border-black py-2.5 px-3 font-bold">
                      {mother ? mother.name : dog.mother_name_temp || '미등록'}
                    </td>
                    <td className="border border-black py-2.5 px-3">{mother ? mother.breed : '-'}</td>
                    <td className="border border-black py-2.5 px-3 font-mono">{mother ? mother.id : '-'}</td>
                  </tr>
                  {children.length === 0 ? (
                    <tr className="text-center text-gray-500">
                      <td className="border border-black py-2.5 px-3 font-semibold">자녀</td>
                      <td colSpan={3} className="border border-black py-2.5 px-3">
                        등록된 자녀가 없습니다.
                      </td>
                    </tr>
                  ) : (
                    children.map((kid) => (
                      <tr key={kid.id} className="text-center">
                        <td className="border border-black py-2.5 px-3 font-semibold">자녀</td>
                        <td className="border border-black py-2.5 px-3 font-bold">{kid.name}</td>
                        <td className="border border-black py-2.5 px-3">{kid.breed}</td>
                        <td className="border border-black py-2.5 px-3 font-mono">{kid.id}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {docType === 'birth' && (
            <div className="border-4 border-double border-[#003675] p-8 md:p-10 text-center">
              <p className="text-xs font-bold tracking-[0.3em] text-[#003675] mb-2">
                BIRTH CERTIFICATE
              </p>
              <h1 className="text-3xl font-bold tracking-[0.25em] mb-8">
                출 생 확 인 서
              </h1>

              {dog.photo_url && (
                <div className="flex justify-center mb-6">
                  <div className="w-28 h-28 rounded-full border-2 border-[#003675] overflow-hidden">
                    <img src={dog.photo_url} alt={dog.name} className="w-full h-full object-cover" />
                  </div>
                </div>
              )}

              <div className="max-w-md mx-auto space-y-4 text-left text-sm border-y border-gray-300 py-6 mb-8">
                <div className="flex justify-between">
                  <span className="text-gray-500">이름</span>
                  <span className="font-bold text-lg">{dog.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">견종</span>
                  <span className="font-semibold">{dog.breed}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">성별</span>
                  <span className="font-semibold">{dog.gender || '미상'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">생년월일</span>
                  <span className="font-semibold">{dog.birth_date || '미기재'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">보호자</span>
                  <span className="font-semibold">{dog.owner_name || '미기재'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">등록번호</span>
                  <span className="font-mono font-bold text-[#003675]">{dog.id}</span>
                </div>
              </div>

              <p className="text-base leading-loose text-gray-800">
                위 반려견은 소중한 가족으로 세상에 태어나<br />
                반려동물 행정포털에 정식 등록되었음을<br />
                따뜻한 마음을 담아 확인합니다.
              </p>
            </div>
          )}

          {docType === 'memorial' && (
            <div className="border-4 border-double border-slate-700 p-8 md:p-10 text-center bg-slate-50/60">
              <p className="text-xs font-bold tracking-[0.3em] text-slate-600 mb-2">
                STARLIGHT HILL MEMORIAL CERTIFICATE
              </p>
              <h1 className="text-3xl font-bold tracking-[0.2em] text-slate-900 mb-8">
                영구보존 확인서
              </h1>

              {dog.photo_url && (
                <div className="flex justify-center mb-6">
                  <div className="w-32 h-32 rounded-full border-4 border-amber-400/70 overflow-hidden shadow-sm">
                    <img src={dog.photo_url} alt={dog.name} className="w-full h-full object-cover" />
                  </div>
                </div>
              )}

              <div className="max-w-md mx-auto space-y-3 text-left text-sm border-y border-slate-300 py-5 mb-8">
                <div className="flex justify-between">
                  <span className="text-slate-500">성명</span>
                  <span className="font-bold text-lg text-slate-900">{dog.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">견종 / 성별</span>
                  <span className="font-semibold">{dog.breed} / {dog.gender || '미상'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">생년월일</span>
                  <span className="font-semibold">{dog.birth_date || '미기재'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">보호자</span>
                  <span className="font-semibold">{dog.owner_name || '미기재'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">등록번호</span>
                  <span className="font-mono font-bold text-slate-800">{dog.id}</span>
                </div>
              </div>

              <p className="text-base leading-loose text-slate-800">
                위 반려견은 함께한 모든 날의 따뜻한 추억을 남기고<br />
                별빛언덕의 빛나는 별로 영구 보존되었으며,<br />
                가족의 마음속에 오래도록 기억될 것을 확인합니다.
              </p>
            </div>
          )}
        </div>

        <div className="mt-12 pt-6 border-t border-gray-300">
          <div className="flex items-center justify-center gap-5 mb-6">
            <div className="text-center">
              <p className="text-sm font-semibold mb-1">{issuedDate}</p>
              <p className="text-xl font-bold tracking-[0.15em]">
                반려동물 행정포털장 <span className="ml-2 tracking-[0.35em]">정현조</span>
              </p>
            </div>
            <div className="w-[72px] h-[72px] shrink-0 rotate-[-3deg] opacity-90">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <rect
                  x="4"
                  y="4"
                  width="92"
                  height="92"
                  rx="6"
                  fill="none"
                  stroke="#c81e1e"
                  strokeWidth="6"
                />
                <rect
                  x="11"
                  y="11"
                  width="78"
                  height="78"
                  rx="3"
                  fill="none"
                  stroke="#c81e1e"
                  strokeWidth="1.5"
                />
                <text
                  x="50"
                  y="46"
                  textAnchor="middle"
                  fill="#c81e1e"
                  fontSize="24"
                  fontWeight="900"
                  fontFamily="'Noto Serif KR', 'Batang', 'MingLiU', serif"
                  letterSpacing="2"
                >
                  行政
                </text>
                <text
                  x="50"
                  y="78"
                  textAnchor="middle"
                  fill="#c81e1e"
                  fontSize="28"
                  fontWeight="900"
                  fontFamily="'Noto Serif KR', 'Batang', 'MingLiU', serif"
                  letterSpacing="2"
                >
                  之印
                </text>
              </svg>
            </div>
          </div>

          <p className="text-center text-[11px] text-gray-500">
            ※ 본 문서는 반려가족 커뮤니티 및 기념용 포털에서 발급된 비공식 문서이며, 어떠한 법적·행정적 효력도 없습니다.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CertificatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center text-gray-500 text-sm">
          증명서를 준비하는 중입니다...
        </div>
      }
    >
      <CertificateContent />
    </Suspense>
  );
}