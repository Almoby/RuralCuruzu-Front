const DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Calendar date from a backend LocalDate or date-time prefix.
 * The `YYYY-MM-DD` prefix is kept as written, so a UTC midnight value
 * does not move to the previous day.
 */
export function calendarDateFromBackend(
  value: string | null | undefined,
): { iso: string; label: string } | null {
  const match = DATE_PREFIX.exec(value?.trim() ?? '');
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return null;
  }

  return {
    iso: `${match[1]}-${match[2]}-${match[3]}`,
    label: `${day}/${month}/${year}`,
  };
}

/**
 * Due-date sentence for Mis Pagos.
 * `VENCIDA` is always past tense and `PENDIENTE` is always present tense.
 * Every other state follows the calendar date against `todayIso`.
 * Returns an empty string when the backend date is missing or not a real day.
 */
export function cuotaDuePhrase(
  estado: string | null | undefined,
  fechaVencimiento: string | null | undefined,
  todayIso: string,
): string {
  const date = calendarDateFromBackend(fechaVencimiento);
  const today = calendarDateFromBackend(todayIso);
  if (!date || !today) {
    return '';
  }

  const past = date.iso < today.iso;
  const verb =
    estado === 'VENCIDA'
      ? 'Venció el'
      : estado === 'PENDIENTE'
        ? 'Vence el'
        : past
          ? 'Venció el'
          : 'Vence el';

  return `${verb} ${date.label}`;
}
