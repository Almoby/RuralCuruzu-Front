import type { AdminCuotaFilter, CuotaEstado } from '../interfaces/admin-cuota.interface';

export interface CuotaFilterCounts {
  all: number;
  overdue: number;
  pending: number;
  review: number;
  paid: number;
  rejected: number;
}

const EMPTY_STATE_MESSAGE: Record<AdminCuotaFilter, string> = {
  all: 'No hay cuotas cargadas.',
  overdue: 'No hay cuotas vencidas.',
  pending: 'No hay cuotas pendientes.',
  review: 'No hay cuotas en revisión.',
  paid: 'No hay cuotas pagadas.',
  rejected: 'No hay cuotas rechazadas.',
};

export const CUOTA_SEARCH_EMPTY_MESSAGE = 'No se encontraron cuotas para esta búsqueda.';

/** Tabs split cuota states. ANULADA stays out of every tab except Todos. */
export function cuotaFilterBucket(estado: CuotaEstado): AdminCuotaFilter | 'other' {
  switch (estado) {
    case 'VENCIDA':
      return 'overdue';
    case 'PENDIENTE':
      return 'pending';
    case 'EN_REVISION':
    case 'INFORMADA':
      return 'review';
    case 'PAGADA':
      return 'paid';
    case 'RECHAZADA':
      return 'rejected';
    default:
      return 'other';
  }
}

export function matchesCuotaEstado(estado: CuotaEstado, filter: AdminCuotaFilter): boolean {
  if (filter === 'all') {
    return true;
  }
  return cuotaFilterBucket(estado) === filter;
}

/** Totals per tab from the full loaded list. Search does not change these numbers. */
export function countCuotasByFilter(estados: readonly CuotaEstado[]): CuotaFilterCounts {
  const counts: CuotaFilterCounts = {
    all: estados.length,
    overdue: 0,
    pending: 0,
    review: 0,
    paid: 0,
    rejected: 0,
  };

  for (const estado of estados) {
    const bucket = cuotaFilterBucket(estado);
    if (bucket !== 'other') {
      counts[bucket] += 1;
    }
  }

  return counts;
}

export function selectCuotas<T extends { estado: CuotaEstado }>(
  items: readonly T[],
  filter: AdminCuotaFilter,
  query: string,
  matchesQuery: (item: T, query: string) => boolean,
): T[] {
  return items.filter(
    (item) => matchesCuotaEstado(item.estado, filter) && matchesQuery(item, query),
  );
}

/**
 * Empty copy for the selected state after search.
 * A state with no cuotas keeps its own message, even if the search box has text.
 */
export function cuotaListEmptyMessage(
  filter: AdminCuotaFilter,
  stateCount: number,
  hasQuery: boolean,
): string {
  if (stateCount === 0 || !hasQuery) {
    return EMPTY_STATE_MESSAGE[filter];
  }
  return CUOTA_SEARCH_EMPTY_MESSAGE;
}
