import type { AdminCuotaFilter } from '../interfaces/admin-cuota.interface';

export const ADMIN_CUOTAS_FILTER_PARAM = 'filtro';
export const ADMIN_CUOTAS_REVIEW_PARAM = 'revision';

export function reportedPaymentClickAction(
  role: string | null | undefined,
  type: string | null | undefined,
  read: boolean,
): { openReview: boolean; markAsRead: boolean } {
  return {
    openReview: role === 'ADMIN' && type === 'PAGO_INFORMADO',
    markAsRead: !read,
  };
}

/** Only the review deep link changes the selected tab. Other values leave it as it is. */
export function cuotasFilterFromQuery(
  value: string | null | undefined,
): Extract<AdminCuotaFilter, 'review'> | null {
  return value === ADMIN_CUOTAS_REVIEW_PARAM ? 'review' : null;
}

/** Query value written for a tab. Only En revisión has a deep link. */
export function cuotasFilterQueryValue(filter: AdminCuotaFilter): string | null {
  return filter === 'review' ? ADMIN_CUOTAS_REVIEW_PARAM : null;
}
