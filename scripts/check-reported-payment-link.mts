import assert from 'node:assert/strict';
import {
  cuotasFilterFromQuery,
  cuotasFilterQueryValue,
  reportedPaymentClickAction,
} from '../src/app/core/mappers/reported-payment-link.ts';

assert.deepEqual(reportedPaymentClickAction('ADMIN', 'PAGO_INFORMADO', false), {
  openReview: true,
  markAsRead: true,
});
assert.deepEqual(reportedPaymentClickAction('ADMIN', 'PAGO_INFORMADO', true), {
  openReview: true,
  markAsRead: false,
});
assert.deepEqual(reportedPaymentClickAction('SOCIO', 'PAGO_INFORMADO', false), {
  openReview: false,
  markAsRead: true,
});
assert.deepEqual(reportedPaymentClickAction('COMERCIO', 'PAGO_INFORMADO', true), {
  openReview: false,
  markAsRead: false,
});
assert.deepEqual(reportedPaymentClickAction('ADMIN', 'PAGO_APROBADO', false), {
  openReview: false,
  markAsRead: true,
});
assert.deepEqual(reportedPaymentClickAction('ADMIN', 'CUOTA_VENCIDA', true), {
  openReview: false,
  markAsRead: false,
});

assert.equal(cuotasFilterFromQuery('revision'), 'review');
assert.equal(cuotasFilterFromQuery('pendientes'), null);
assert.equal(cuotasFilterFromQuery(null), null);
assert.equal(cuotasFilterFromQuery(''), null);

assert.equal(cuotasFilterQueryValue('review'), 'revision');
assert.equal(cuotasFilterQueryValue('pending'), null);
assert.equal(cuotasFilterQueryValue('paid'), null);
assert.equal(cuotasFilterQueryValue('all'), null);

let filter = 'pending';
let query: string | null = null;

function applyQuery(value: string | null): void {
  const next = cuotasFilterFromQuery(value);
  if (next) {
    filter = next;
  }
}

function selectTab(next: 'pending' | 'review' | 'paid'): void {
  filter = next;
  query = cuotasFilterQueryValue(next);
  applyQuery(query);
}

function clickNotification(role: string, type: string, read: boolean): void {
  const action = reportedPaymentClickAction(role, type, read);
  if (action.openReview) {
    query = 'revision';
    applyQuery(query);
  }
}

clickNotification('ADMIN', 'PAGO_INFORMADO', false);
assert.equal(filter, 'review');
assert.equal(query, 'revision');

selectTab('paid');
assert.equal(filter, 'paid');
assert.equal(query, null);

clickNotification('ADMIN', 'PAGO_INFORMADO', true);
assert.equal(filter, 'review');
assert.equal(query, 'revision');

selectTab('pending');
clickNotification('SOCIO', 'PAGO_INFORMADO', false);
assert.equal(filter, 'pending');

clickNotification('ADMIN', 'PAGO_RECHAZADO', false);
assert.equal(filter, 'pending');

console.log('reported payment link: ok');
