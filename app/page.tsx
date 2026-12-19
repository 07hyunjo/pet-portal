import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f5f7fa] flex flex-col text-gray-900">
      {/* 상단 네비게이션 바 (정부24 스타일 남색) */}
      <header className="bg-[#003675] text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="bg-white text-[#003675] text-xs px-2 py-0.5 rounded font-extrabold">가상행정</span>
            반려동물 등록포털
          </Link>
          <nav className="flex gap-6 text-sm font-medium">
            <Link href="/register" className="hover:underline">출생신고</Link>
            <Link href="/dogs" className="hover:underline">주민등록 명부</Link>
          </nav>
        </div>
      </header>

      {/* 메인 본문 */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-12">
        <div className="bg-white border border-gray-200 rounded-xl p-8 md:p-12 shadow-sm text-center mb-8">
          <p className="text-sm font-semibold text-[#003675] mb-2">반려가족 기념 · 커뮤니티 포털</p>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            우리 아이의 첫 주민등록과 족보를<br className="hidden sm:block" /> 기록으로 남겨보세요
          </h1>
          <p className="text-gray-600 mb-8 max-w-xl mx-auto">
            동물등록증 사진 한 장으로 간편하게 출생신고를 하고, 부견·모견을 연결해 가족관계증명서와 가계도를 한눈에 확인할 수 있습니다.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/register"
              className="bg-[#003675] hover:bg-[#002857] text-white font-semibold px-8 py-3.5 rounded-lg transition"
            >
              출생신고 하기
            </Link>
            <Link
              href="/dogs"
              className="bg-white hover:bg-gray-50 text-[#003675] border-2 border-[#003675] font-semibold px-8 py-3.5 rounded-lg transition"
            >
              우리 애 조회 / 족보
            </Link>
          </div>
        </div>

        {/* 주요 서비스 안내 카드 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="font-bold text-lg text-[#003675] mb-2">1. 간편 출생신고</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              정부 동물등록증 사진을 올리면 등록번호, 이름, 견종 등 필요한 정보만 자동으로 입력됩니다.
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="font-bold text-lg text-[#003675] mb-2">2. 모·부견 족보 연결</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              이미 등록된 부모견을 검색해 연결하면 가계도 트리와 가족관계가 자동으로 연동됩니다.
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="font-bold text-lg text-[#003675] mb-2">3. 증명서 발급</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              등록된 정보를 바탕으로 가족관계증명서 등 기념용 가상 증명서를 열람할 수 있습니다.
            </p>
          </div>
        </div>
      </main>

      {/* 하단 법적 고지 (Footer) */}
      <footer className="bg-white border-t border-gray-200 py-6 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center text-xs text-gray-500">
          본 서비스는 반려가족 커뮤니티 및 기념용 가상 행정포털이며, 법적 효력이 없습니다.
        </div>
      </footer>
    </div>
  );
}