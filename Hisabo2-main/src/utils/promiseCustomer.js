const isMongoId = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));

const normalizePhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
};

export function resolvePromiseCustomerId(promise, customers) {
  const linkedId = typeof promise?.customerId === 'object'
    ? promise.customerId?._id || promise.customerId?.id
    : promise?.customerId;
  if (isMongoId(linkedId)) return String(linkedId);

  const name = String(
    promise?.customerName || promise?.name || promise?.customerId?.name || ''
  ).trim().toLowerCase();
  const phone = normalizePhone(promise?.phone || promise?.customerId?.phone);

  const match = (Array.isArray(customers) ? customers : []).find((customer) => {
    const customerPhone = normalizePhone(customer?.phone);
    if (phone && customerPhone && phone === customerPhone) return true;
    return Boolean(name && String(customer?.name || '').trim().toLowerCase() === name);
  });
  const customerId = match?._id || match?.id;
  return isMongoId(customerId) ? String(customerId) : '';
}
