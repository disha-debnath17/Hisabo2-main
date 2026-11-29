export function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function createValidLocalDate(year, month, day) {
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

export function parsePromiseDueDate(value, referenceDate = new Date()) {
  if (!value) return null;

  const text = value instanceof Date ? '' : String(value).trim();
  const normalized = text.toLowerCase();
  const today = startOfLocalDay(referenceDate);

  if (normalized === 'today') return today;
  if (normalized === 'tomorrow') {
    today.setDate(today.getDate() + 1);
    return today;
  }

  const isoDate = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoDate) {
    return createValidLocalDate(Number(isoDate[1]), Number(isoDate[2]), Number(isoDate[3]));
  }

  const localDate = normalized.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (localDate) {
    return createValidLocalDate(Number(localDate[3]), Number(localDate[2]), Number(localDate[1]));
  }

  const parsed = value instanceof Date ? new Date(value.getTime()) : new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : startOfLocalDay(parsed);
}

export function classifyPromiseDueDate(value, referenceDate = new Date()) {
  const dueDate = parsePromiseDueDate(value, referenceDate);
  if (!dueDate) return 'upcoming';

  const today = startOfLocalDay(referenceDate);
  if (dueDate.getTime() === today.getTime()) return 'today';
  return dueDate < today ? 'overdue' : 'upcoming';
}

export function findPendingPromiseDueToday(promises, referenceDate = new Date()) {
  if (!Array.isArray(promises)) return null;

  return promises.find((promise) => {
    if (!promise || typeof promise !== 'object') return false;
    const status = String(promise.status || '').toLowerCase();
    const amount = Number(promise.amount);
    return !['paid', 'cancelled'].includes(status) &&
      Number.isFinite(amount) &&
      amount > 0 &&
      classifyPromiseDueDate(promise.dueDate, referenceDate) === 'today';
  }) || null;
}
