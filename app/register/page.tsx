'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

interface DogOption {
  id: string;
  name: string;
  breed: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [existingDogs, setExistingDogs] = useState<DogOption[]>([]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      } else {
        setUserId(data.user.id);
      }
    });
  }, [router]);
  const [saving, setSaving] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);

  const [form, setForm] = useState({
    gov_reg_no: '',
    name: '',
    breed: '',
    gender: '수컷',
    is_neutered: false,
    birth_date: '',
    owner_name: '',
    pedigree_code: '',
    father_id: '',
    mother_id: '',
    father_name_temp: '',
    mother_name_temp: '',
    father_code_input: '',
    mother_code_input: '',
  });

  useEffect(() => {
    async function loadDogs() {
      const { data } = await supabase
        .from('dogs')
        .select('id, name, breed')
        .order('created_at', { ascending: false });
      if (data) setExistingDogs(data);
    }
    loadDogs();

    // 초대 링크(?father=...&code=... 또는 ?mother=...&code=...) 자동 반영
    const params = new URLSearchParams(window.location.search);
    const fatherParam = params.get('father');
    const motherParam = params.get('mother');
    const codeParam = params.get('code');
    if (fatherParam || motherParam || codeParam) {
      setForm((prev) => ({
        ...prev,
        ...(fatherParam ? { father_id: fatherParam } : {}),
        ...(motherParam ? { mother_id: motherParam } : {}),
        ...(fatherParam && codeParam ? { father_code_input: codeParam } : {}),
        ...(motherParam && codeParam ? { mother_code_input: codeParam } : {}),
      }));
    }
  }, []);

  const handleOcrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOcrLoading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch('/api/ocr', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || '등록증 인식에 실패했습니다.');
        return;
      }

      setForm((prev) => ({
        ...prev,
        gov_reg_no: data.gov_reg_no || prev.gov_reg_no,
        name: data.name || prev.name,
        breed: data.breed || prev.breed,
        gender: data.gender || prev.gender,
        birth_date: data.birth_date || prev.birth_date,
      }));
      alert('등록증 정보가 자동으로 입력되었습니다!');
    } catch {
      alert('OCR 처리 중 오류가 발생했습니다.');
    } finally {
      setOcrLoading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.breed.trim()) {
      alert('강아지 이름과 견종은 필수입니다.');
      return;
    }

    setSaving(true);
    try {
      // 부견 인증코드 검증
      if (form.father_id) {
        const { data: fData } = await supabase
          .from('dogs')
          .select('pedigree_code, name')
          .eq('id', form.father_id)
          .single();
        if (fData?.pedigree_code && fData.pedigree_code !== form.father_code_input.trim()) {
          alert(`부견(${fData.name})의 족보 인증코드가 일치하지 않습니다.`);
          setSaving(false);
          return;
        }
      }

      // 모견 인증코드 검증
      if (form.mother_id) {
        const { data: mData } = await supabase
          .from('dogs')
          .select('pedigree_code, name')
          .eq('id', form.mother_id)
          .single();
        if (mData?.pedigree_code && mData.pedigree_code !== form.mother_code_input.trim()) {
          alert(`모견(${mData.name})의 족보 인증코드가 일치하지 않습니다.`);
          setSaving(false);
          return;
        }
      }

      const newId = `DOG-${Math.floor(100000 + Math.random() * 900000)}`;

     const { error } = await supabase.from('dogs').insert({
        id: newId,
        user_id: userId,
        gov_reg_no: form.gov_reg_no.trim() || null,
        name: form.name.trim(),
        breed: form.breed.trim(),
        gender: form.gender,
        is_neutered: form.is_neutered,
        birth_date: form.birth_date || null,
        owner_name: form.owner_name.trim() || null,
        pedigree_code: form.pedigree_code.trim() || null,
        father_id: form.father_id || null,
        mother_id: form.mother_id || null,
        father_name_temp: form.father_id ? null : form.father_name_temp.trim() || null,
        mother_name_temp: form.mother_id ? null : form.mother_name_temp.trim() || null,
        status: 'alive',
      });

      if (error) {
        alert(`등록 실패: ${error.message}`);
        return;
      }

      alert(`출생신고가 완료되었습니다! (등록번호: ${newId})`);
      router.push('/dogs');
    } finally {
      setSaving(false);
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
            <Link href="/register" className="underline">출생신고</Link>
            <Link href="/dogs" className="hover:underline">주민등록 명부</Link>
            <Link href="/memorial" className="hover:underline">별빛언덕</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10">
        <div className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-[#003675] mb-1">반려견 출생신고서</h1>
          <p className="text-sm text-gray-500 mb-6">
            정부 동물등록증을 올리면 AI가 강아지 정보를 자동으로 채워드립니다.
          </p>

          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#003675]">AI 동물등록증 자동입력</p>
              <p className="text-xs text-gray-600">사진은 인식 후 즉시 폐기되며 저장되지 않습니다.</p>
            </div>
            <label className="cursor-pointer bg-[#003675] hover:bg-[#002857] text-white text-xs font-semibold px-4 py-2.5 rounded-lg text-center transition">
              {ocrLoading ? '인식 중...' : '등록증 사진 올리기'}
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">강아지 이름 *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                  중성화 완료
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">보호자 이름 (닉네임)</label>
              <input
                type="text"
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#003675]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">
                내 강아지 족보 인증코드 (선택)
              </label>
              <input
                type="text"
                value={form.pedigree_code}
                onChange={(e) => setForm({ ...form, pedigree_code: e.target.value })}
                placeholder="다른 사람이 무단으로 부모 연결하는 걸 막는 비밀번호"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#003675]"
              />
            </div>

            <hr className="border-gray-200 my-4" />
            <h2 className="font-bold text-base text-[#003675]">가족관계(족보) 연결</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">부견(아빠) 선택</label>
                <select
                  value={form.father_id}
                  onChange={(e) => setForm({ ...form, father_id: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- 미등록 / 직접 입력 --</option>
                  {existingDogs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.breed}, {d.id})
                    </option>
                  ))}
                </select>
                {form.father_id ? (
                  <input
                    type="text"
                    value={form.father_code_input}
                    onChange={(e) => setForm({ ...form, father_code_input: e.target.value })}
                    placeholder="부견 족보 인증코드 (설정된 경우 입력)"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-2"
                  />
                ) : (
                  <input
                    type="text"
                    value={form.father_name_temp}
                    onChange={(e) => setForm({ ...form, father_name_temp: e.target.value })}
                    placeholder="미등록 부견 이름 (선택)"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-2"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">모견(엄마) 선택</label>
                <select
                  value={form.mother_id}
                  onChange={(e) => setForm({ ...form, mother_id: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- 미등록 / 직접 입력 --</option>
                  {existingDogs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.breed}, {d.id})
                    </option>
                  ))}
                </select>
                {form.mother_id ? (
                  <input
                    type="text"
                    value={form.mother_code_input}
                    onChange={(e) => setForm({ ...form, mother_code_input: e.target.value })}
                    placeholder="모견 족보 인증코드 (설정된 경우 입력)"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-2"
                  />
                ) : (
                  <input
                    type="text"
                    value={form.mother_name_temp}
                    onChange={(e) => setForm({ ...form, mother_name_temp: e.target.value })}
                    placeholder="미등록 모견 이름 (선택)"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-2"
                  />
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-[#003675] hover:bg-[#002857] disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition mt-4"
            >
              {saving ? '등록 중...' : '출생신고 제출하기'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}