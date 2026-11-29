// ফোন নম্বর থেকে অপ্রয়োজনীয় চিহ্ন সরিয়ে ৯১ সহ ফরম্যাট করা
export function normalizeWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return digits || '';
}

// বিদঘুটে দশমিক (যেমন 3.99e-15) দূর করে সঠিক টাকার অঙ্ক তৈরি
export function formatReminderAmount(rawAmount) {
  const num = Number(rawAmount);
  if (!Number.isFinite(num) || num <= 0.001) return '0';
  // পূর্ণসংখ্যা হলে কোনো দশমিক ছাড়া, না হলে সর্বোচ্চ ২ ঘর দশমিক
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
}

export function createWhatsAppReminderMessage({
  customerId = '',
  customerName = 'Customer',
  amount = 0,
  dueDate = 'Today',
  shopName = 'Hisaab Kitaab Store',
  lang = 'bn'
}) {
  const safeAmount = formatReminderAmount(amount);

  if (lang === 'bn') {
    return (
`নমস্কার ${customerName},
${shopName}-এ আপনার মোট বকেয়া বাকি: ₹${safeAmount}।

অনুগ্রহ করে সুবিধাজনক সময়ে বকেয়া টাকা পরিশোধ করে দেওয়ার অনুরোধ রইল।

ধন্যবাদ,
${shopName}`
    );
  }

  if (lang === 'hi') {
    return (
`नमस्ते ${customerName},
${shopName} से तगादा: आपका कुल बकाया राशि ₹${safeAmount} है।

कृपया समय पर भुगतान करने का कष्ट करें।

धन्यवाद,
${shopName}`
    );
  }

  return (
`Hi ${customerName},
Friendly reminder from ${shopName}:
Your outstanding balance is ₹${safeAmount}.

Please clear the due amount at your earliest convenience.

Thank you,
${shopName}`
  );
}

// মোবাইলের আসল WhatsApp অ্যাপ সরাসরি খোলার জন্য ডিপ-লিঙ্ক
export function getWhatsAppDeepLink(phone, message) {
  const cleanPhone = normalizeWhatsAppPhone(phone);
  return `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
}

// মেটার অফিশিয়াল ওয়েব গেটওয়ে লিঙ্ক (পিসি বা ব্রাউজারের ফলব্যাক)
export function getWhatsAppReminderUrl(phone, message) {
  const cleanPhone = normalizeWhatsAppPhone(phone);
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
}

// মোবাইল হলে সরাসরি আসল অ্যাপ লঞ্চ করবে, পিসি হলে ব্রাউজার ট্যাবে খুলবে
export function openWhatsAppDirect(phone, message) {
  const cleanPhone = normalizeWhatsAppPhone(phone);
  if (!cleanPhone) {
    alert('সঠিক ফোন নম্বর পাওয়া যায়নি!');
    return;
  }

  const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isMobile) {
    // মোবাইলে সরাসরি অরিজিনাল WhatsApp অ্যাপ লঞ্চ করবে
    window.location.href = getWhatsAppDeepLink(cleanPhone, message);
  } else {
    // পিসিতে নতুন ট্যাবে অফিশিয়াল লিঙ্ক খুলবে
    window.open(getWhatsAppReminderUrl(cleanPhone, message), '_blank', 'noopener,noreferrer');
  }
}

// এসএমএস ইউআরএল
export function getSMSReminderUrl(phone, message) {
  const cleanPhone = normalizeWhatsAppPhone(phone);
  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
  return isIOS
    ? `sms:${cleanPhone}&body=${encodeURIComponent(message)}`
    : `sms:${cleanPhone}?body=${encodeURIComponent(message)}`;
}

// ডায়ালপ্যাড খোলার ইউআরএল
export function getCallUrl(phone) {
  const cleanPhone = normalizeWhatsAppPhone(phone);
  return `tel:+${cleanPhone}`;
}

/**
 * সেন্ট্রাল মেথড: WhatsApp, SMS বা সরাসরি Call করার জন্য
 * channel: 'whatsapp' | 'sms' | 'call'
 */
export async function triggerDirectMessage({
  customer,
  amount,
  shopName = 'Hisaab Kitaab Store',
  channel = 'whatsapp',
  lang = 'bn'
}) {
  const phone = customer?.phone || customer?.mobile || '';
  const customerName = customer?.name || 'Customer';
  const currentAmount = amount !== undefined ? amount : (customer?.balance || 0);

  // নম্বর ভ্যালিডেশন
  const cleanPhone = normalizeWhatsAppPhone(phone);
  if (!cleanPhone) {
    alert('এই কাস্টমারের কোনো বৈধ ফোন নম্বর নেই!');
    return;
  }

  // ১. সরাসরি কল
  if (channel === 'call') {
    window.location.href = getCallUrl(cleanPhone);
    return;
  }

  // মেসেজ বডি তৈরি
  const message = createWhatsAppReminderMessage({
    customerName,
    amount: currentAmount,
    shopName,
    lang
  });

  // ২. WhatsApp
  if (channel === 'whatsapp') {
    openWhatsAppDirect(cleanPhone, message);
    return;
  }

  // ৩. SMS
  if (channel === 'sms') {
    window.location.href = getSMSReminderUrl(cleanPhone, message);
  }
}