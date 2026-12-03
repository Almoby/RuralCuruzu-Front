export type SocioPaymentsSummaryKind =
  | 'empty'
  | 'quiet'
  | 'clear'
  | 'current'
  | 'single-overdue'
  | 'review'
  | 'open'
  | 'overdue';

export interface SocioPaymentsSummaryInput {
  cuotaCount: number;
  paidCount: number;
  owedEstados: readonly (string | null)[];
  reviewCount: number;
  debtTotal: number;
  pendingTotal: number;
  inReviewTotal: number;
}

export interface SocioPaymentsSummary {
  kind: SocioPaymentsSummaryKind;
  /** Owed row the hero represents on its own, without a debt breakdown. */
  focusOwedIndex: number | null;
  showDebtTotal: boolean;
  showPendingSplit: boolean;
  showReviewSplit: boolean;
}

const HIDDEN: Pick<
  SocioPaymentsSummary,
  'focusOwedIndex' | 'showDebtTotal' | 'showPendingSplit' | 'showReviewSplit'
> = {
  focusOwedIndex: null,
  showDebtTotal: false,
  showPendingSplit: false,
  showReviewSplit: false,
};

/**
 * Chooses the Mis Pagos hero. Totals stay in `cuotaTotalsForCuotas()`.
 * A line is shown only when it adds a non-zero amount the title does not already state.
 */
export function resolveSocioPaymentsSummary(
  input: SocioPaymentsSummaryInput,
): SocioPaymentsSummary {
  const owed = input.owedEstados;
  const openCount = owed.length + input.reviewCount;
  const overdueCount = owed.filter((estado) => estado === 'VENCIDA').length;

  if (input.cuotaCount <= 0) {
    return { kind: 'empty', ...HIDDEN };
  }

  if (input.debtTotal === 0 && openCount === 0) {
    return input.paidCount > 0
      ? { kind: 'clear', ...HIDDEN }
      : { kind: 'quiet', ...HIDDEN };
  }

  if (owed.length === 1 && owed[0] === 'PENDIENTE' && input.reviewCount === 0) {
    return { kind: 'current', ...HIDDEN, focusOwedIndex: 0 };
  }

  if (owed.length === 1 && owed[0] === 'VENCIDA' && input.reviewCount === 0) {
    return { kind: 'single-overdue', ...HIDDEN, focusOwedIndex: 0 };
  }

  if (owed.length === 1 && owed[0] === 'RECHAZADA' && input.reviewCount === 0) {
    return { kind: 'open', ...HIDDEN, focusOwedIndex: 0 };
  }

  if (owed.length === 0 && input.reviewCount > 0) {
    return { kind: 'review', ...HIDDEN, showDebtTotal: true };
  }

  if (overdueCount > 0) {
    return {
      kind: 'overdue',
      focusOwedIndex: null,
      showDebtTotal: true,
      showPendingSplit: input.pendingTotal > 0,
      showReviewSplit: input.inReviewTotal > 0,
    };
  }

  const bothSides = input.pendingTotal > 0 && input.inReviewTotal > 0;
  return {
    kind: 'open',
    focusOwedIndex: null,
    showDebtTotal: true,
    showPendingSplit: bothSides,
    showReviewSplit: bothSides,
  };
}
