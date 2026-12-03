const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;
const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

function formatPeriodLabel(period: string): string {
  const [year, month] = period.split('-');
  const monthIndex = Number(month) - 1;
  if (!year || monthIndex < 0 || monthIndex > 11) {
    return period;
  }
  return `${MONTHS[monthIndex]} ${year}`;
}
export const OWED_RANGE_MAX_MONTHS = 36;

export interface OwedPeriodRangeCheck {
  desdeError: string;
  hastaError: string;
  formError: string;
  monthCount: number;
}

export interface OwedCuotasResultView {
  summary: string;
  created: string[];
  existingPeriods: string[];
  skippedPeriods: string[];
}

const EMPTY_RANGE: OwedPeriodRangeCheck = {
  desdeError: '',
  hastaError: '',
  formError: '',
  monthCount: 0,
};

function periodIndex(period: string): number {
  const [year, month] = period.split('-');
  return Number(year) * 12 + (Number(month) - 1);
}

/**
 * Client checks that match the confirmed backend rules:
 * `AAAA-MM`, chronological order, no future month, and at most 36 months.
 * It does not decide which months match the member's periodicity.
 */
export function checkOwedPeriodRange(
  desde: string,
  hasta: string,
  currentPeriod: string,
): OwedPeriodRangeCheck {
  const from = desde.trim();
  const to = hasta.trim();
  const result: OwedPeriodRangeCheck = { ...EMPTY_RANGE };

  if (!PERIOD.test(from)) {
    result.desdeError = 'Elegí un mes Desde con formato AAAA-MM.';
  }
  if (!PERIOD.test(to)) {
    result.hastaError = 'Elegí un mes Hasta con formato AAAA-MM.';
  }
  if (result.desdeError || result.hastaError) {
    return result;
  }

  if (from > currentPeriod || to > currentPeriod) {
    result.formError = 'No se pueden elegir meses futuros.';
    return result;
  }

  if (from > to) {
    result.formError = 'El mes Desde no puede ser posterior al mes Hasta.';
    return result;
  }

  const monthCount = periodIndex(to) - periodIndex(from) + 1;
  if (monthCount > OWED_RANGE_MAX_MONTHS) {
    result.formError = 'El rango no puede superar 36 meses.';
    return result;
  }

  result.monthCount = monthCount;
  return result;
}

function formatMaybePeriod(value: string): string {
  const trimmed = value.trim();
  return PERIOD.test(trimmed) ? formatPeriodLabel(trimmed) : trimmed;
}

function formatImporte(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

function estadoLabel(estado: string): string {
  switch (estado) {
    case 'PENDIENTE':
      return 'Pendiente';
    case 'VENCIDA':
      return 'Vencida';
    case 'RECHAZADA':
      return 'Rechazada';
    case 'INFORMADA':
      return 'Informada';
    case 'EN_REVISION':
      return 'En revisión';
    case 'PAGADA':
      return 'Pagada';
    case 'ANULADA':
      return 'Anulada';
    default:
      return estado;
  }
}

function periodLabels(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === 'string' && !!item.trim())
    .map((item) => formatMaybePeriod(item));
}

function createdLabels(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => {
      if (typeof item === 'string' && item.trim()) {
        return formatMaybePeriod(item);
      }
      if (!item || typeof item !== 'object') {
        return null;
      }
      const record = item as Record<string, unknown>;
      const period =
        typeof record['periodo'] === 'string' ? formatMaybePeriod(record['periodo']) : null;
      const amount =
        typeof record['importe'] === 'number' && Number.isFinite(record['importe'])
          ? formatImporte(record['importe'])
          : null;
      const estado =
        typeof record['estado'] === 'string' && record['estado'].trim()
          ? estadoLabel(record['estado'])
          : null;
      const parts = [period, amount, estado].filter((part): part is string => !!part);
      return parts.length > 0 ? parts.join(' · ') : null;
    })
    .filter((item): item is string => !!item);
}

function resultSummary(createdCount: number, existingCount: number, skippedCount: number): string {
  if (createdCount > 0) {
    return createdCount === 1 ? 'Se agregó 1 cuota.' : `Se agregaron ${createdCount} cuotas.`;
  }
  if (existingCount > 0 && skippedCount === 0) {
    return 'No se agregó ninguna cuota porque esos períodos ya estaban registrados.';
  }
  if (existingCount === 0 && skippedCount > 0) {
    return 'No se agregó ninguna cuota. Esos períodos no corresponden según la periodicidad.';
  }
  if (existingCount > 0 && skippedCount > 0) {
    return 'No se agregó ninguna cuota. Algunos períodos ya tenían cuota y otros no corresponden según la periodicidad.';
  }
  return 'No se agregó ninguna cuota.';
}

/**
 * Friendly view of POST /admin/cuotas/adeudadas.
 * Uses only the confirmed fields: cuotasCreadas, periodosYaExistentes
 * and periodosFueraDePeriodicidad.
 */
export function mapOwedCuotasResponse(dto: unknown): OwedCuotasResultView {
  const empty: OwedCuotasResultView = {
    summary: 'No se agregó ninguna cuota.',
    created: [],
    existingPeriods: [],
    skippedPeriods: [],
  };
  if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
    return empty;
  }

  const record = dto as Record<string, unknown>;
  const created = createdLabels(record['cuotasCreadas']);
  const existingPeriods = periodLabels(record['periodosYaExistentes']);
  const skippedPeriods = periodLabels(record['periodosFueraDePeriodicidad']);
  const createdCount = Array.isArray(record['cuotasCreadas'])
    ? record['cuotasCreadas'].length
    : created.length;

  return {
    summary: resultSummary(createdCount, existingPeriods.length, skippedPeriods.length),
    created,
    existingPeriods,
    skippedPeriods,
  };
}
