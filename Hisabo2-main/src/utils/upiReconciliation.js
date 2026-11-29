export const VPA_STORAGE = 'hisaab_shop_upi_vpa';
export const RECON_LOG_STORAGE = 'hisaab_upi_recon_log';

export const getShopVpa = () => localStorage.getItem(VPA_STORAGE) || '';
export const setShopVpa = (vpa) => localStorage.setItem(VPA_STORAGE, String(vpa || '').trim());

export const getReconLog = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECON_LOG_STORAGE) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const appendReconLog = (entries) => {
  const log = [...getReconLog(), ...entries].slice(-200);
  localStorage.setItem(RECON_LOG_STORAGE, JSON.stringify(log));
  return log;
};

const INDIC = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9', '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
const normalizeDigits = (text) => String(text || '').replace(/[০-৯०-९]/g, (c) => INDIC[c] || c);

export const customerRef = (customerId) => String(customerId || '').slice(-6);

// UPI collect intent carrying the exact amount and a customer reference in the note.
export function buildUpiIntent({ vpa, payeeName = 'Shop', amount = 0, customerId = '' }) {
  const ref = customerRef(customerId);
  const params = new URLSearchParams({
    pa: String(vpa || '').trim(),
    pn: String(payeeName || 'Shop').slice(0, 60),
    am: String(Number(amount) || 0),
    cu: 'INR',
    tn: `HISABO-${ref}`
  });
  const uri = `upi://pay?${params.toString()}`;
  return {
    uri,
    ref,
    qrUrl: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(uri)}`
  };
}

// Extracts amount, payer VPA/name and UPI reference from bank/UPI credit messages.
export function parseUpiNotification(rawText) {
  const text = normalizeDigits(rawText || '');
  if (!text.trim()) return null;

  let amount = null;
  const currencyMatch = text.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (currencyMatch) {
    amount = parseFloat(currencyMatch[1].replace(/,/g, ''));
  } else {
    const verbMatch = text.match(/(?:received|credited|deposited)[^\d]{0,24}([\d,]+(?:\.\d{1,2})?)/i);
    if (verbMatch) amount = parseFloat(verbMatch[1].replace(/,/g, ''));
  }

  const vpaMatch = text.match(/([a-z0-9][a-z0-9.\-_]{1,}@[a-z]{2,})/i);
  const vpa = vpaMatch ? vpaMatch[1].toLowerCase() : '';

  let ref = '';
  const refMatch = text.match(/(?:ref(?:erence)?(?:\s*(?:no|number|id))?|upi\s*(?:ref|transaction\s*id)|txn\s*(?:id)?)[:\s.#]*([0-9]{8,22})/i);
  if (refMatch) ref = refMatch[1];
  else {
    const bare = text.match(/\b([0-9]{12})\b/);
    if (bare) ref = bare[1];
  }

  const hisaboMatch = text.match(/HISABO-([A-Za-z0-9]{4,})/i);
  const hisaboRef = hisaboMatch ? hisaboMatch[1] : '';

  let payerName = '';
  const nameMatch = text.match(/(?:from|by)\s+([A-Za-z\u0980-\u09FF\u0900-\u097F][A-Za-z\u0980-\u09FF\u0900-\u097F .]{2,40}?)(?=\s+(?:via|on|through|ref|upi)|[.,;\n]|$)/i);
  if (nameMatch) payerName = nameMatch[1].trim();
  if (!payerName && vpa) payerName = vpa.split('@')[0].replace(/[.\-_]/g, ' ');

  if (!amount || amount <= 0) return null;
  return { amount, vpa, payerName, ref, hisaboRef, raw: String(rawText || '') };
}

const normName = (name) => String(name || '').toLowerCase().replace(/[^a-z\u0980-\u09FF\u0900-\u097F ]/g, '').replace(/\s+/g, ' ').trim();

// Reference first, then phone-in-VPA, then name similarity.
export function matchPayment(parsed, customers = []) {
  if (!parsed) return null;

  if (parsed.hisaboRef) {
    const customer = customers.find((c) => customerRef(c._id || c.id).toLowerCase() === parsed.hisaboRef.toLowerCase());
    if (customer) return { customer, confidence: 'exact', reason: 'Customer reference in UPI note' };
  }

  if (parsed.vpa) {
    const local = parsed.vpa.split('@')[0].replace(/\D/g, '');
    if (local.length >= 10) {
      const customer = customers.find((c) => {
        const phone = String(c.phone || c.mobile || '').replace(/\D/g, '');
        return phone.length >= 10 && (local.endsWith(phone.slice(-10)) || phone.endsWith(local.slice(-10)));
      });
      if (customer) return { customer, confidence: 'high', reason: 'Payer VPA matches customer phone' };
    }
  }

  const payer = normName(parsed.payerName);
  if (payer.length >= 3) {
    let best = null;
    for (const customer of customers) {
      const name = normName(customer.name);
      if (!name) continue;
      const first = name.split(' ')[0];
      if (name.includes(payer) || payer.includes(name) || (first.length >= 3 && payer.includes(first))) {
        const score = name === payer ? 3 : payer.includes(name) || name.includes(payer) ? 2 : 1;
        if (!best || score > best.score) best = { customer, score };
      }
    }
    if (best) {
      return {
        customer: best.customer,
        confidence: best.score >= 2 ? 'medium' : 'low',
        reason: 'Payer name resembles customer name'
      };
    }
  }

  return null;
}