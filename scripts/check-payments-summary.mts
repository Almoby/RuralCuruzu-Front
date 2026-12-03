import assert from 'node:assert/strict';
import { cuotaDuePhrase } from '../src/app/core/mappers/socio-due-date.ts';
import { resolveSocioPaymentsSummary } from '../src/app/core/mappers/socio-payments.summary.ts';

function summary(partial) {
  return resolveSocioPaymentsSummary({
    cuotaCount: 1,
    paidCount: 0,
    owedEstados: [],
    reviewCount: 0,
    debtTotal: 0,
    pendingTotal: 0,
    inReviewTotal: 0,
    ...partial,
  });
}

const empty = summary({ cuotaCount: 0 });
assert.equal(empty.kind, 'empty');
assert.equal(empty.showDebtTotal, false);

const clear = summary({
  cuotaCount: 3,
  paidCount: 3,
});
assert.equal(clear.kind, 'clear');
assert.equal(clear.showDebtTotal, false);
assert.equal(clear.showPendingSplit, false);

const annulledOnly = summary({ cuotaCount: 1, paidCount: 0 });
assert.equal(annulledOnly.kind, 'quiet');
assert.equal(annulledOnly.showDebtTotal, false);

const current = summary({
  cuotaCount: 4,
  paidCount: 3,
  owedEstados: ['PENDIENTE'],
  debtTotal: 45000,
  pendingTotal: 45000,
});
assert.equal(current.kind, 'current');
assert.equal(current.focusOwedIndex, 0);
assert.equal(current.showDebtTotal, false);
assert.equal(current.showPendingSplit, false);
assert.equal(current.showReviewSplit, false);

const singleOverdue = summary({
  owedEstados: ['VENCIDA'],
  debtTotal: 45000,
  pendingTotal: 45000,
});
assert.equal(singleOverdue.kind, 'single-overdue');
assert.equal(singleOverdue.focusOwedIndex, 0);
assert.equal(singleOverdue.showPendingSplit, false);

const severalPending = summary({
  cuotaCount: 3,
  owedEstados: ['PENDIENTE', 'PENDIENTE', 'RECHAZADA'],
  debtTotal: 135000,
  pendingTotal: 135000,
});
assert.equal(severalPending.kind, 'open');
assert.equal(severalPending.showDebtTotal, true);
assert.equal(severalPending.showPendingSplit, false);
assert.equal(severalPending.showReviewSplit, false);

const severalOverdue = summary({
  cuotaCount: 4,
  owedEstados: ['VENCIDA', 'VENCIDA', 'PENDIENTE'],
  reviewCount: 1,
  debtTotal: 225000,
  pendingTotal: 180000,
  inReviewTotal: 45000,
});
assert.equal(severalOverdue.kind, 'overdue');
assert.equal(severalOverdue.showDebtTotal, true);
assert.equal(severalOverdue.showPendingSplit, true);
assert.equal(severalOverdue.showReviewSplit, true);
assert.equal(180000 + 45000, 225000);

const reviewOnly = summary({
  cuotaCount: 2,
  reviewCount: 2,
  debtTotal: 90000,
  inReviewTotal: 90000,
});
assert.equal(reviewOnly.kind, 'review');
assert.equal(reviewOnly.showDebtTotal, true);
assert.equal(reviewOnly.showPendingSplit, false);
assert.notEqual(reviewOnly.kind, 'clear');

const pendingAndReview = summary({
  cuotaCount: 3,
  owedEstados: ['PENDIENTE', 'RECHAZADA'],
  reviewCount: 1,
  debtTotal: 135000,
  pendingTotal: 90000,
  inReviewTotal: 45000,
});
assert.equal(pendingAndReview.kind, 'open');
assert.equal(pendingAndReview.showDebtTotal, true);
assert.equal(pendingAndReview.showPendingSplit, true);
assert.equal(pendingAndReview.showReviewSplit, true);
assert.equal(90000 + 45000, 135000);

const overdueWithoutReview = summary({
  cuotaCount: 2,
  owedEstados: ['VENCIDA', 'PENDIENTE'],
  debtTotal: 90000,
  pendingTotal: 90000,
});
assert.equal(overdueWithoutReview.kind, 'overdue');
assert.equal(overdueWithoutReview.showPendingSplit, true);
assert.equal(overdueWithoutReview.showReviewSplit, false);

const today = '2026-12-03';
const past = '2026-06-15';
const future = '2027-01-10';

assert.equal(cuotaDuePhrase('VENCIDA', past, today), 'Venció el 15/6/2026');
assert.equal(cuotaDuePhrase('VENCIDA', today, today), 'Venció el 3/12/2026');
assert.equal(cuotaDuePhrase('VENCIDA', future, today), 'Venció el 10/1/2027');

assert.equal(cuotaDuePhrase('PENDIENTE', past, today), 'Vence el 15/6/2026');
assert.equal(cuotaDuePhrase('PENDIENTE', today, today), 'Vence el 3/12/2026');
assert.equal(cuotaDuePhrase('PENDIENTE', future, today), 'Vence el 10/1/2027');

for (const estado of ['RECHAZADA', 'EN_REVISION', 'INFORMADA', 'PAGADA']) {
  assert.equal(cuotaDuePhrase(estado, past, today), 'Venció el 15/6/2026');
  assert.equal(cuotaDuePhrase(estado, today, today), 'Vence el 3/12/2026');
  assert.equal(cuotaDuePhrase(estado, future, today), 'Vence el 10/1/2027');
}

assert.equal(
  cuotaDuePhrase('PAGADA', '2026-06-15T00:00:00.000Z', today),
  'Venció el 15/6/2026',
);
assert.equal(cuotaDuePhrase('PENDIENTE', ' 2027-01-10 ', today), 'Vence el 10/1/2027');
assert.equal(cuotaDuePhrase('PAGADA', '2024-02-29', today), 'Venció el 29/2/2024');
assert.equal(cuotaDuePhrase('PAGADA', '', today), '');
assert.equal(cuotaDuePhrase('PAGADA', null, today), '');
assert.equal(cuotaDuePhrase('VENCIDA', 'sin-fecha', today), '');
assert.equal(cuotaDuePhrase('RECHAZADA', '2026-02-31', today), '');
assert.equal(cuotaDuePhrase('PAGADA', '2026-02-29', today), '');

console.log('socio payments summary scenarios: ok');
