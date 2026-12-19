'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

interface DogOption {
  id: string;
  name: string;
  breed: string;
}

function EditDogContent() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [existingDogs, setExistingDogs] = useState<DogOption[]>([]);

  const [form, setForm] = useState({
    gov_reg_no: '',
    name: '',
    breed: '',
    gender: '수컷',
    is_neutered: false,
    birth_date: '',
    owner_name: '',
    status: 'alive',
    photo_url: '',
    pedigree_code: '',
    father_id: '',
    mother_id: '',
    father_name_temp: '',
    mother_name_temp: '',
  });

  useEffect(() => {
    if (!id) return;

    async function loadData() {
      setLoading(true);

      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        alert('로그인이 필요한 기능입니다.');
        router.replace(`/login?next=${encodeURIComponent(`/dogs/${id}/edit`)}`);
        return;
      }

      const [{ data: currentDog, error }, { data: allDogs }] = await Promise.all([
        supabase.from('dogs').select('*').eq('id', id).single(),
        supabase.from('dogs').select('id, name, breed').neq('id', id).order('created_at', { ascending: false }),
      ]);

      if (allDogs) setExistingDogs(allDogs);

      if (error || !currentDog) {
        alert('해당 강아지 정보를 불러올 수 없습니다.');
        router.push('/dogs');
        return;
      }

      if (currentDog.user_id && currentDog.user_id !== authData.user.id) {
        alert('본인이 등록한 강아지만 수정할 수 있습니다.');
        router.replace(`/dogs/${id}`);
        return;
      }

      setForm({
        gov_reg_no: currentDog.gov_reg_no || '',
        name: currentDog.name || '',
        breed: currentDog.breed || '',
        gender: currentDog.gender || '수컷',
        is_neutered: Boolean(currentDog.is_neutered),
        birth_date: currentDog.birth_date || '',
        owner_name: currentDog.owner_name || '',
        status: currentDog.status || 'alive',
        photo_url: currentDog.photo_url || '',
        pedigree_code: currentDog.pedigree_code || '',
        father_id: currentDog.father_id || '',
        mother_id: currentDog.mother_id || '',
        father_name_temp: currentDog.father_name_temp || '',
        mother_name_temp: currentDog.mother_name_temp || '',
      });
      setLoading(false);
    }

    loadData();
  }, [id, router]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const filePath = `${id}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('pet-photos')
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        alert(`사진 업로드 실패: ${uploadError.message}`);
        return;
      }

      const { data } = supabase.storage.from('pet-photos').getPublicUrl(filePath);
      setForm((prev) => ({ ...prev, photo_url: data.publicUrl }));
    } catch (err: any) {
      alert(`오류가 발생했습니다: ${err?.message || err}`);
    } finally {
      setUploading(false);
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
      const { error } = await supabase
        .from('dogs')
        .update({
          gov_reg_no: form.gov_reg_no.trim() || null,
          name: form.name.trim(),
          breed: form.breed.trim(),
          gender: form.gender,
          is_neutered: form.is_neutered,
          birth_date: form.birth_date || null,
          owner_name: form.owner_name.trim() || null,
          status: form.status,
          photo_url: form.photo_url || null,
          pedigree_code: form.pedigree_code.trim() || null,
          father_id: form.father_id || null,
          mother_id: form.mother_id || null,
          father_name_temp: form.father_id ? null : form.father_name_temp.trim() || null,
          mother_name_temp: form.mother_id ? null : form.mother_name_temp.trim() || null,
        })
        .eq('id', id);

      if (error) {
        alert(`수정 실패: ${error.message}`);
      } else {
        alert('정보가 성공적으로 수정되었습니다.');
        router.push(`/dogs/${id}`);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center text-gray-500 text-sm">
        정보를 불러오는 중입니다...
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

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10">
        <div className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
            <div>
              <h1 className="text-2xl font-bold text-[#003675]">반려견 정보 수정</h1>
              <p className="text-sm text-gray-500 mt-1">고유 등록번호는 변경할 수 없습니다.</p>
            </div>
            <span className="text-xs font-mono bg-blue-50 text-[#003675] px-2.5 py-1 rounded font-bold">
              {id}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="w-20 h-20 rounded-lg bg-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                {form.photo_url ? (
                  <img src={form.photo_url} alt={form.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs text-gray-400">사진 없음</span>
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-800 mb-1">프로필 사진</p>
                <p className="text-xs text-gray-500 mb-2">별빛언덕 추모관과 기본등록표에 함께 표시됩니다.</p>
                <label className="inline-block cursor-pointer bg-white border border-gray-300 hover:border-[#003675] text-xs font-semibold px-3 py-1.5 rounded-lg transition">
                  {uploading ? '업로드 중...' : '사진 선택'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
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
              <div>
                <label className="block text-sm font-semibold mb-1">등록 상태</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#003675]"
                >
                  <option value="alive">생존 (등록됨)</option>
                  <option value="memorial">별빛언덕 (기념)</option>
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
                족보 인증코드 (부모 승인용 비밀번호, 선택)
              </label>
              <input
                type="text"
                value={form.pedigree_code}
                onChange={(e) => setForm({ ...form, pedigree_code: e.target.value })}
                placeholder="예: 1234 또는 영문/숫자 (설정 시 코드가 있어야 부모 연결 가능)"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#003675]"
              />
              <p className="text-xs text-gray-500 mt-1">
                다른 사람이 우리 강아지를 무단으로 부모로 등록하지 못하게 막는 코드입니다.
              </p>
            </div>

            <hr className="border-gray-200 my-4" />
            <h2 className="font-bold text-base text-[#003675]">가족관계(족보) 수정</h2>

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
                disabled={saving}
                className="flex-1 bg-[#003675] hover:bg-[#002857] disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition"
              >
                {saving ? '저장 중...' : '수정 내용 저장'}
              </button>
              <Link
                href={`/dogs/${id}`}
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

export default function EditDogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center text-gray-500 text-sm">
          정보를 불러오는 중입니다...
        </div>
      }
    >
      <EditDogContent />
    </Suspense>
  );
}