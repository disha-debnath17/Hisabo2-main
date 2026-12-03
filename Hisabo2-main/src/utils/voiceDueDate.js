const INDIC = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9', '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
const normalize = (text) => String(text || '').replace(/[০-৯०-९]/g, (c) => INDIC[c] || c).toLowerCase();

const atNoon = (year, month, day) => new Date(year, month, day, 12, 0, 0);

const WEEKDAYS = [
  { dow: 1, tokens: ['somvar', 'somwar', 'monday', 'सोमवार', 'সোমবার'] },
  { dow: 2, tokens: ['mangal', 'tuesday', 'मंगलवार', 'মঙ্গলবার'] },
  { dow: 3, tokens: ['budh', 'wednesday', 'बुधवार', 'বুধবার'] },
  { dow: 4, tokens: ['guruvar', 'guruwar', 'thursday', 'गुरुवार', 'বৃহস্পতিবার'] },
  { dow: 5, tokens: ['shukravar', 'shukrawar', 'shukarvar', 'friday', 'शुक्रवार', 'শুক্রবার'] },
  { dow: 6, tokens: ['shani', 'shanivar', 'saturday', 'शनिवार', 'শনিবার'] },
  { dow: 0, tokens: ['ravi', 'ravivar', 'sunday', 'रविवार', 'রবিবার'] }
];

// "Shukravar tak" → the upcoming Friday (today if it is Friday).
export function parsePromiseWeekday(rawText, now = new Date()) {
  const text = normalize(rawText);
  for (const { dow, tokens } of WEEKDAYS) {
    if (tokens.some((token) => text.includes(token))) {
      const ahead = (dow - now.getDay() + 7) % 7;
      return atNoon(now.getFullYear(), now.getMonth(), now.getDate() + ahead);
    }
  }
  return null;
}

// Spoken due dates: weekdays, tomorrow/kal, "in N days", "N tarikh", "next month".
export function extractDueDate(rawText, now = new Date()) {
  const text = normalize(rawText);
  if (!text.trim()) return null;

  const relative = text.match(/(?:in|after)\s+(\d{1,3})\s*(?:days?|din|দিন)/)
    || text.match(/(\d{1,3})\s*(?:din|দিন)\s*(?:baad|par|পর)/);
  if (relative) {
    const days = parseInt(relative[1], 10);
    if (days > 0 && days <= 365) {
      return atNoon(now.getFullYear(), now.getMonth(), now.getDate() + days);
    }
  }

  if (/\b(?:tomorrow|kal)\b/.test(text) || text.includes('আগামীকাল') || text.includes('कल')) {
    return atNoon(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  }

  const nextMonth = /next month|আগামী মাস|अगले महीने|अगला महीना/.test(text);

  const dayOfMonth = text.match(/(\d{1,2})\s*(?:tarikh|tareekh|তারিখ|तारीख)/);
  if (dayOfMonth) {
    const day = parseInt(dayOfMonth[1], 10);
    if (day >= 1 && day <= 31) {
      let target = atNoon(now.getFullYear(), now.getMonth(), day);
      const todayNoon = atNoon(now.getFullYear(), now.getMonth(), now.getDate());
      if (nextMonth || target.getTime() < todayNoon.getTime()) {
        target = atNoon(now.getFullYear(), now.getMonth() + 1, day);
      }
      return target;
    }
  }

  if (nextMonth) return atNoon(now.getFullYear(), now.getMonth() + 1, 1);

  return parsePromiseWeekday(rawText, now);
}