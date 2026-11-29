/**
 * বাংলা সংখ্যাকে ইংরেজি সংখ্যায় রূপান্তর (১, ২, ৩ -> 1, 2, 3)
 */
export function convertBengaliToEnglishNumbers(str = '') {
  const banglaDigits = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
    '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
    '५': '5', '६': '6', '७': '7', '८': '8', '९': '9'
  };
  return String(str).replace(/[০-৯०-९]/g, (match) => banglaDigits[match] || match);
}

/**
 * মুখের কথা পার্স করে স্বয়ংক্রিয় অবজেক্ট তৈরি
 * যেমন: "রমেশ ৫০ টাকা দিল" -> { customerName: 'রমেশ', amount: 50, type: 'RECEIVE' }
 */
export function parseSpokenLedger(transcript = '') {
  if (!transcript || typeof transcript !== 'string') {
    return { customerName: 'Customer', amount: 0, type: 'GIVE', note: '' };
  }

  // ১. বাংলা ও দেবনাগরী সংখ্যা থাকলে সাধারণ সংখ্যায় আনা
  let normalizedText = convertBengaliToEnglishNumbers(transcript.trim());

  // ২. টাকার অঙ্ক বের করা
  const amountMatch = normalizedText.match(/\b\d+(\.\d+)?\b/);
  const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;

  // ৩. ট্রানজ্যাকশন টাইপ (জমা / রিসিভ নাকি উধার / গিভ)
  const isReceive = /(জমা|দিল|পেলাম|দিয়েছে|টাকা পেল|got|receive|received|paid|payment|जमा|मिला|दिया)/i.test(
    normalizedText
  );
  const type = isReceive ? 'RECEIVE' : 'GIVE';

  // ৪. টেক্সট থেকে অপ্রয়োজনীয় সাধারণ শব্দ ও সংখ্যা বাদ দিয়ে নাম বের করা
  let cleanName = normalizedText
    .replace(/\b\d+(\.\d+)?\b/g, '') // সংখ্যা মুছে ফেলা
    .replace(/(টাকা|টাকার|রুপি|রুপে|টাকার বাকি|হিসাব|উধার|বাকি|জমা|দিল|নিল|দিয়েছে|পেল|পেলাম|দাও|নিল|কে|থেকে|theke|rs|rupees|paid|got|given|take|जमा|उधार|रुपये)/gi, '')
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '') // বিরামচিহ্ন মুছে ফেলা
    .trim();

  // নামের প্রথম অক্ষর ক্যাপিটাল করা
  const customerName = cleanName.length > 0
    ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
    : 'Customer';

  return {
    customerName,
    amount: Number.isFinite(amount) ? amount : 0,
    type,
    note: transcript,
    rawText: transcript
  };
}