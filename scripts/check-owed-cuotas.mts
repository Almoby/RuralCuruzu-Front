import assert from 'node:assert/strict';
import {
  checkOwedPeriodRange,
  mapOwedCuotasResponse,
} from '../src/app/core/mappers/owed-cuotas.ts';

const current = '2026-12';

const ok = checkOwedPeriodRange('2026-06', '2026-10', current);
assert.equal(ok.formError, '');
assert.equal(ok.monthCount, 5);

const sameMonth = checkOwedPeriodRange('2026-12', '2026-12', current);
assert.equal(sameMonth.monthCount, 1);

const inverted = checkOwedPeriodRange('2026-10', '2026-06', current);
assert.match(inverted.formError, /posterior/);

const future = checkOwedPeriodRange('2026-11', '2027-01', current);
assert.match(future.formError, /futuros/);

const tooLong = checkOwedPeriodRange('2023-06', '2026-06', current);
assert.equal(tooLong.monthCount, 0);
assert.match(tooLong.formError, /36/);

const maxRange = checkOwedPeriodRange('2023-01', '2025-12', current);
assert.equal(maxRange.monthCount, 36);
assert.equal(maxRange.formError, '');

const badFormat = checkOwedPeriodRange('2026-13', '2026-10', current);
assert.match(badFormat.desdeError, /AAAA-MM/);

const alreadyThere = mapOwedCuotasResponse({
  mensaje: 'Se agregaron 0 cuotas adeudadas',
  cuotasCreadas: [],
  periodosYaExistentes: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'],
  periodosFueraDePeriodicidad: [],
});
assert.match(alreadyThere.summary, /ya estaban registrados/);
assert.equal(alreadyThere.created.length, 0);
assert.equal(alreadyThere.skippedPeriods.length, 0);
assert.deepEqual(alreadyThere.existingPeriods, [
  'Junio 2026',
  'Julio 2026',
  'Agosto 2026',
  'Septiembre 2026',
  'Octubre 2026',
]);

const mixed = mapOwedCuotasResponse({
  mensaje: 'Se agregaron 2 cuotas adeudadas',
  cuotasCreadas: [
    { periodo: '2026-06', importe: 45000, estado: 'VENCIDA' },
    { periodo: '2026-07', importe: 45000, estado: 'PENDIENTE' },
  ],
  periodosYaExistentes: ['2026-08'],
  periodosFueraDePeriodicidad: [],
});
assert.equal(mixed.summary, 'Se agregaron 2 cuotas.');
assert.deepEqual(mixed.created, ['Junio 2026 · $45,000 · Vencida', 'Julio 2026 · $45,000 · Pendiente']);
assert.deepEqual(mixed.existingPeriods, ['Agosto 2026']);
assert.equal(mixed.skippedPeriods.length, 0);

const skipped = mapOwedCuotasResponse({
  cuotasCreadas: [{ periodo: '2026-06', importe: 45000, estado: 'VENCIDA' }],
  periodosYaExistentes: [],
  periodosFueraDePeriodicidad: ['2026-07', '2026-08'],
});
assert.equal(skipped.summary, 'Se agregó 1 cuota.');
assert.deepEqual(skipped.created, ['Junio 2026 · $45,000 · Vencida']);
assert.equal(skipped.existingPeriods.length, 0);
assert.deepEqual(skipped.skippedPeriods, ['Julio 2026', 'Agosto 2026']);

const onlySkipped = mapOwedCuotasResponse({
  mensaje: 'Se agregaron 0 cuotas adeudadas',
  cuotasCreadas: [],
  periodosYaExistentes: [],
  periodosFueraDePeriodicidad: ['2026-07'],
});
assert.match(onlySkipped.summary, /no corresponden/);
assert.equal(onlySkipped.created.length, 0);
assert.deepEqual(onlySkipped.skippedPeriods, ['Julio 2026']);

const none = mapOwedCuotasResponse({
  mensaje: 'Se agregaron 0 cuotas adeudadas',
  cuotasCreadas: [],
  periodosYaExistentes: [],
  periodosFueraDePeriodicidad: [],
});
assert.equal(none.summary, 'No se agregó ninguna cuota.');
assert.equal(none.created.length, 0);
assert.equal(none.existingPeriods.length, 0);
assert.equal(none.skippedPeriods.length, 0);
assert.equal(mapOwedCuotasResponse(null).summary, 'No se agregó ninguna cuota.');

console.log('owed cuotas checks: ok');
