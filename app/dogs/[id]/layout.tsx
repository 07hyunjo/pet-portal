import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      title: '반려동물 행정포털',
      description: '우리 애 족보 확인하기',
    };
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data: dog } = await supabase
    .from('dogs')
    .select('name, breed, photo_url')
    .eq('id', id)
    .single();

  if (!dog) {
    return {
      title: '반려동물 행정포털',
      description: '우리 애 족보 확인하기',
    };
  }

  const title = `${dog.name} (${dog.breed}) - 반려동물 행정포털`;
  const description = `${dog.name}의 주민등록 정보와 우리 애 족보 확인하기`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      ...(dog.photo_url ? { images: [{ url: dog.photo_url, alt: dog.name }] } : {}),
    },
    twitter: {
      card: dog.photo_url ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(dog.photo_url ? { images: [dog.photo_url] } : {}),
    },
  };
}

export default function DogDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}