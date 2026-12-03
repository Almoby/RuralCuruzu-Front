import assert from 'node:assert/strict';
import { socioMatchesQuery } from '../src/app/pages/admin/dues/add-owed-fees-modal/socio-search.ts';

const socio = {
  fullName: 'María López',
  firstName: 'María',
  lastName: 'López',
  memberCode: 'SOC-000211',
};

assert.equal(socioMatchesQuery(socio, ''), true);
assert.equal(socioMatchesQuery(socio, 'maria'), true);
assert.equal(socioMatchesQuery(socio, 'LÓPEZ'), true);
assert.equal(socioMatchesQuery(socio, 'SOC-000211'), true);
assert.equal(socioMatchesQuery(socio, '211'), true);
assert.equal(socioMatchesQuery(socio, 'soc 000211'), true);
assert.equal(socioMatchesQuery(socio, '999'), false);
assert.equal(socioMatchesQuery(socio, 'juan'), false);

console.log('socio search: ok');
