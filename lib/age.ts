export function calculateAge(birthDate: string | null): string {
  if (!birthDate) return '나이 미상';

  const birthYear = parseInt(birthDate.slice(0, 4), 10);
  if (Number.isNaN(birthYear)) return '나이 미상';

  const currentYear = new Date().getFullYear();
  const age = currentYear - birthYear;

  if (age < 0) return '출생 예정';
  return `${age}세`;
}