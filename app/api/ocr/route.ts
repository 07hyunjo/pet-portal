import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY가 .env.local에 설정되지 않았습니다.' },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: '사진 파일이 없습니다.' }, { status: 400 });
    }

    // 사진 파일을 메모리에서만 base64로 변환 (디스크/DB 저장 안 함)
    const arrayBuffer = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = file.type || 'image/jpeg';

    const prompt = `
첨부된 동물등록증 이미지에서 강아지의 정보만 추출해서 반드시 순수 JSON 객체로만 반환해 줘. 마크다운 코드블록(\`\`\`) 없이 JSON만 출력해.
추출할 항목:
- gov_reg_no: 15자리 동물등록번호 (숫자만, 없으면 빈 문자열 "")
- name: 강아지 이름 (없으면 "")
- breed: 품종/견종 (없으면 "")
- gender: "수컷" 또는 "암컷" (없으면 "수컷")
- birth_date: 생년월일 YYYY-MM-DD 형식 (없으면 "")

주의: 보호자의 성명, 주소, 전화번호, 생년월일 등 개인정보는 절대 추출하지 마.
`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            response_mime_type: 'application/json',
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json({ error: `Gemini 호출 실패: ${errText}` }, { status: 500 });
    }

    const result = await geminiRes.json();
    const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return NextResponse.json(parsed);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'OCR 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}