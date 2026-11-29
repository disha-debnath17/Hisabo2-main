const normalizePhone = (value) => {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
};

const normalizeName = (value) => String(value || '')
  .normalize('NFKC')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
  .replace(/[.,/#!$%^&*;:{}=\-_`~"'()[\]|]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .toLocaleLowerCase('en-IN');

const levenshtein = (left, right) => {
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let current = [i];
    for (let j = 1; j <= right.length; j += 1) {
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[right.length];
};

const maskedPhone = (value) => {
  const digits = normalizePhone(value);
  if (!digits) return '';
  if (digits.length <= 4) return '*'.repeat(digits.length);
  return `${'*'.repeat(digits.length - 4)}${digits.slice(-4)}`;
};

const findCustomerMatches = (customers, name, phone = '') => {
  const normalizedInput = normalizeName(name);
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedInput && !normalizedPhone) return [];

  return (customers || [])
    .map((customer) => {
      const customerName = normalizeName(customer.name);
      const customerPhone = normalizePhone(customer.phone);
      const exactName = normalizedInput && customerName && normalizedInput === customerName;
      const phoneMatch = normalizedPhone && customerPhone && normalizedPhone === customerPhone;

      let similarName = false;
      let nameDistance = Number.POSITIVE_INFINITY;
      if (normalizedInput && customerName) {
        nameDistance = levenshtein(normalizedInput, customerName);
        const maxLength = Math.max(normalizedInput.length, customerName.length);
        if (maxLength >= 6) {
          similarName = nameDistance <= (maxLength >= 12 ? 2 : 1);
        }
      }

      if (!exactName && !phoneMatch && !similarName) return null;

      const reasons = [];
      if (exactName) reasons.push('The customer name matches exactly.');
      else if (similarName) reasons.push('The customer name has a small spelling difference.');
      if (phoneMatch) reasons.push('The mobile number matches.');

      return {
        customerId: String(customer._id),
        name: customer.name,
        maskedPhone: maskedPhone(customer.phone),
        matchType: exactName || phoneMatch ? 'EXACT' : 'SIMILAR',
        reason: reasons.join(' ')
      };
    })
    .filter(Boolean)
    .sort((left, right) => {
      if (left.matchType !== right.matchType) return left.matchType === 'EXACT' ? -1 : 1;
      return left.name.localeCompare(right.name);
    });
};

module.exports = {
  normalizeName,
  normalizePhone,
  maskedPhone,
  findCustomerMatches
};
