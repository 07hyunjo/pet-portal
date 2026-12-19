'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

interface DogOption {
  id: string;
  name: string;
  breed: string;
  gender: string | null;
}

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [existingDogs, setExistingDogs] = useState<DogOption[]>([]);

  const [form, setForm] = useState({
    gov_reg_no: '',
    name: '',
    breed: '',
    gender: '수컷',
    is_neutered: false,
    birth_date: '',
    owner_name: '',
    father_id: '',
    mother_id: '',
    father_name_temp: '',
    mother_name_temp: '',
  });

  // 기존 등록된 강아지 목록 불러오기 (부모견 선택용)
 useEffect(() => {
    async function fetchDogs() {
      const { data } = await supabase
        .from('dogs')
        .select('id, name, breed')
        .order('created_at', { ascending: false });
      if (data) setExistingDogs(data);
    }
    fetchDogs();
  }, []);

  // 초대 링크(?father=DOG-... 또는 ?mother=DOG-...)로 접속 시 부모 자동 선택
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fatherParam = params.get('father');
    const motherParam = params.get('mother');
    if (fatherParam || motherParam) {
      setForm((prev) => ({
        ...prev,
        ...(fatherParam ? { father_id: fatherParam } : {}),
        ...(motherParam ? { mother_id: motherParam } : {}),
      }));
    }
  }, []);

  // 동물등록증 사진 업로드 -> OCR 자동입력 처리
  const handleOcrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOcrLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/ocr', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        alert(`자동입력 실패: ${data.error || '알 수 없는 오류'}`);
        return;
      }

      // 추출된 정보만 기존 form state에 반영
      setForm((prev) => ({
        ...prev,
        gov_reg_no: data.gov_reg_no || prev.gov_reg_no,
        name: data.name || prev.name,
        breed: data.breed || prev.breed,
        gender: data.gender === '암컷' ? '암컷' : data.gender === '수컷' ? '수컷' : prev.gender,
        birth_date: data.birth_date || prev.birth_date,
      }));

      alert('동물등록증 정보 추출이 완료되었습니다! 내용을 확인한 뒤 제출해 주세요.');
    } catch (err: any) {
      alert(`오류가 발생했습니다: ${err?.message || err}`);
    } finally {
      setOcrLoading(false);
      // 같은 파일을 다시 선택할 수 있도록 초기화
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.breed.trim()) {
      alert('강아지 이름과 견종은 필수입니다.');
      return;
    }

    setLoading(true);
    try {
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const newId = `DOG-${randomNum}`;

      const { error } = await supabase.from('dogs').insert([
        {
          id: newId,
          gov_reg_no: form.gov_reg_no.trim() || null,
          name: form.name.trim(),
          breed: form.breed.trim(),
          gender: form.gender,
          is_neutered: form.is_neutered,
          birth_date: form.birth_date || null,
          owner_name: form.owner_name.trim() || null,
          father_id: form.father_id || null,
          mother_id: form.mother_id || null,
          father_name_temp: form.father_id ? null : form.father_name_temp.trim() || null,
          mother_name_temp: form.mother_id ? null : form.mother_name_temp.trim() || null,
          status: 'alive',
        },
      ]);

      if (error) {
        alert(`등록 실패: ${error.message}`);
      } else {
        alert(`출생신고가 완료되었습니다!\n발급된 등록번호: ${newId}`);
        router.push('/dogs');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex flex-col text-gray-900">
      <header className="bg-[#003675] text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="bg-white text-[#003675] text-xs px-2 py-0.5 rounded font-extrabold">가상행정</span>
            반려동물 등록포털
          </Link>
          <nav className="flex gap-6 text-sm font-medium">
            <Link href="/register" className="underline">출생신고</Link>
            <Link href="/dogs" className="hover:underline">주민등록 명부</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10">
        <div className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-[#003675] mb-1">반려견 출생신고서</h1>
          <p className="text-sm text-gray-500 mb-6">
            입력하신 정보는 가상 주민등록 명부에 기록됩니다.
          </p>

          {/* OCR 자동입력 박스 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#003675]">동물등록증 사진으로 자동입력 (AI)</p>
              <p className="text-xs text-gray-600 mt-0.5">
                사진은 정보 추출 후 즉시 삭제되며, 보호자 개인정보는 저장하지 않습니다.
              </p>
            </div>
            <label className="cursor-pointer bg-[#003675] hover:bg-[#002857] text-white text-xs font-semibold px-4 py-2.5 rounded-lg text-center shrink-0 transition">
              {ocrLoading ? '분석 중...' : '사진 업로드'}
              <input
                type="file"
                accept="image/*"
                onChange={handleOcrUpload}
                disabled={ocrLoading}
                className="hidden"
              />
            </label>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 기본 정보 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">강아지 이름 *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="예: 보리"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#003675]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">견종 *</label>
                <input
                  type="text"
                  required
                  value={form.breed}
                  onChange={(e) => setForm({ ...form, breed: e.target.value })}
                  placeholder="예: 말티즈, 골든리트리버"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#003675]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">정부 동물등록번호 (선택)</label>
                <input
                  type="text"
                  value={form.gov_reg_no}
                  onChange={(e) => setForm({ ...form, gov_reg_no: e.target.value })}
                  placeholder="15자리 숫자"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#003675]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">생년월일</label>
                <input
                  type="date"
                  value={form.birth_date}
                  onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#003675]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-sm font-semibold mb-1">성별</label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#003675]"
                >
                  <option value="수컷">수컷</option>
                  <option value="암컷">암컷</option>
                </select>
              </div>
              <div className="pt-5">
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_neutered}
                    onChange={(e) => setForm({ ...form, is_neutered: e.target.checked })}
                    className="w-4 h-4 accent-[#003675]"
                  />
                  중성화 완료 여부
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">보호자 이름 (닉네임)</label>
              <input
                type="text"
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                placeholder="예: 홍길동"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#003675]"
              />
            </div>

            {/* 부견 / 모견 연결 */}
            <hr className="border-gray-200 my-4" />
            <h2 className="font-bold text-base text-[#003675]">가족관계(족보) 연결</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">부견(아빠) 선택</label>
                <select
                  value={form.father_id}
                  onChange={(e) => setForm({ ...form, father_id: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white mb-2"
                >
                  <option value="">-- 미등록 / 직접 입력 --</option>
                  {existingDogs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.breed}, {d.id})
                    </option>
                  ))}
                </select>
                {!form.father_id && (
                  <input
                    type="text"
                    value={form.father_name_temp}
                    onChange={(e) => setForm({ ...form, father_name_temp: e.target.value })}
                    placeholder="미등록 부견 이름 (선택)"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">모견(엄마) 선택</label>
                <select
                  value={form.mother_id}
                  onChange={(e) => setForm({ ...form, mother_id: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white mb-2"
                >
                  <option value="">-- 미등록 / 직접 입력 --</option>
                  {existingDogs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.breed}, {d.id})
                    </option>
                  ))}
                </select>
                {!form.mother_id && (
                  <input
                    type="text"
                    value={form.mother_name_temp}
                    onChange={(e) => setForm({ ...form, mother_name_temp: e.target.value })}
                    placeholder="미등록 모견 이름 (선택)"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  />
                )}
              </div>
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-[#003675] hover:bg-[#002857] disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition"
              >
                {loading ? '등록 중...' : '출생신고 제출하기'}
              </button>
              <Link
                href="/"
                className="px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center"
              >
                취소
              </Link>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}