export interface SocioSearchTarget {
  fullName: string;
  firstName: string;
  lastName: string;
  memberCode: string;
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

function compact(value: string): string {
  return fold(value).replace(/[\s-]/g, '');
}

/** Partial, case- and accent-insensitive match on name or member number. */
export function socioMatchesQuery(socio: SocioSearchTarget, query: string): boolean {
  const folded = fold(query).trim();
  if (!folded) {
    return true;
  }

  const text = fold(
    `${socio.memberCode} ${socio.fullName} ${socio.firstName} ${socio.lastName}`,
  );
  if (text.includes(folded) || compact(text).includes(compact(folded))) {
    return true;
  }

  const digits = folded.replace(/\D/g, '');
  if (!digits) {
    return false;
  }
  return socio.memberCode.replace(/\D/g, '').includes(digits);
}
