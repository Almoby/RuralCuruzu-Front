import assert from 'node:assert/strict';
import {
  countCuotasByFilter,
  cuotaListEmptyMessage,
  CUOTA_SEARCH_EMPTY_MESSAGE,
  selectCuotas,
} from '../src/app/core/mappers/cuota-filter.ts';
import { socioMatchesQuery } from '../src/app/pages/admin/dues/add-owed-fees-modal/socio-search.ts';
import type { CuotaEstado } from '../src/app/core/interfaces/admin-cuota.interface.ts';

interface Sample {
  estado: CuotaEstado;
  memberName: string;
  memberCode: string;
}

const items: Sample[] = [
  { estado: 'VENCIDA', memberName: 'María López', memberCode: 'SOC-000211' },
  { estado: 'PENDIENTE', memberName: 'María López', memberCode: 'SOC-000211' },
  { estado: 'EN_REVISION', memberName: 'Juan Pérez', memberCode: 'SOC-000100' },
  { estado: 'INFORMADA', memberName: 'Ana Gómez', memberCode: 'SOC-000333' },
  { estado: 'PAGADA', memberName: 'María López', memberCode: 'SOC-000211' },
  { estado: 'RECHAZADA', memberName: 'Pedro Díaz', memberCode: 'SOC-000044' },
  { estado: 'ANULADA', memberName: 'Lucía Núñez', memberCode: 'SOC-000055' },
];

function matches(item: Sample, query: string): boolean {
  return socioMatchesQuery(
    {
      fullName: item.memberName,
      firstName: '',
      lastName: '',
      memberCode: item.memberCode,
    },
    query,
  );
}

function visible(filter: Parameters<typeof selectCuotas>[1], query: string): Sample[] {
  return selectCuotas(items, filter, query, matches);
}

const counts = countCuotasByFilter(items.map((item) => item.estado));
assert.deepEqual(counts, {
  all: 7,
  overdue: 1,
  pending: 1,
  review: 2,
  paid: 1,
  rejected: 1,
});

assert.equal(visible('all', '').length, 7);
assert.equal(visible('overdue', '').length, 1);
assert.equal(visible('pending', '').length, 1);
assert.deepEqual(
  visible('review', '').map((item) => item.estado),
  ['EN_REVISION', 'INFORMADA'],
);
assert.equal(visible('paid', '')[0]?.estado, 'PAGADA');
assert.equal(visible('rejected', '')[0]?.estado, 'RECHAZADA');
assert.equal(visible('overdue', '').some((item) => item.estado === 'ANULADA'), false);

assert.equal(visible('all', 'maria').length, 3);
assert.equal(visible('all', 'LÓPEZ').length, 3);
assert.equal(visible('all', 'SOC-000211').length, 3);
assert.equal(visible('all', '211').length, 3);
assert.equal(visible('all', 'soc 000211').length, 3);
assert.equal(visible('pending', '211').length, 1);
assert.equal(visible('pending', '211')[0]?.estado, 'PENDIENTE');
assert.equal(visible('overdue', 'lopez').length, 1);
assert.equal(visible('review', 'juan').length, 1);
assert.equal(visible('review', 'gomez').length, 1);
assert.equal(visible('paid', 'SOC-000211').length, 1);
assert.equal(visible('rejected', 'diaz').length, 1);
assert.equal(visible('rejected', '044').length, 1);
assert.equal(visible('all', 'nunez').length, 1);
assert.equal(visible('overdue', 'juan').length, 0);
assert.equal(visible('pending', '999').length, 0);

assert.equal(
  countCuotasByFilter(items.map((item) => item.estado)).pending,
  1,
);
assert.equal(visible('all', '211').length, 3);

assert.equal(cuotaListEmptyMessage('overdue', 1, true), CUOTA_SEARCH_EMPTY_MESSAGE);
assert.equal(cuotaListEmptyMessage('overdue', 0, true), 'No hay cuotas vencidas.');
assert.equal(cuotaListEmptyMessage('pending', 0, false), 'No hay cuotas pendientes.');
assert.equal(cuotaListEmptyMessage('review', 0, false), 'No hay cuotas en revisión.');
assert.equal(cuotaListEmptyMessage('paid', 0, false), 'No hay cuotas pagadas.');
assert.equal(cuotaListEmptyMessage('rejected', 0, false), 'No hay cuotas rechazadas.');
assert.equal(cuotaListEmptyMessage('all', 0, false), 'No hay cuotas cargadas.');
assert.equal(cuotaListEmptyMessage('all', 7, false), 'No hay cuotas cargadas.');

console.log('cuota filters: ok');
