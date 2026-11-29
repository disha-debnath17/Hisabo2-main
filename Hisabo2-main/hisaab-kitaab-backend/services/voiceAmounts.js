function convertIndicNumerals(str) {
  const map = {
    '০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9',
    '०':'0','१':'1','२':'2','३':'3','४':'4','५':'5','६':'6','७':'7','८':'8','९':'9'
  };
  return String(str || '').replace(/[০-৯०-९]/g, (c) => map[c] || c);
}

function parseWordAmounts(rawText) {
  const text = convertIndicNumerals(rawText || '').toLowerCase();
  const wordsMap = [
    { words: ['হাজার', 'हज़ार', 'thousand', 'one thousand', 'hajar'], val: 1000 },
    { words: ['নয়শো', 'नौ सौ', 'nine hundred'], val: 900 },
    { words: ['আটশো', 'आठ सौ', 'eight hundred'], val: 800 },
    { words: ['সাতশো', 'सात सौ', 'seven hundred'], val: 700 },
    { words: ['ছশো', 'छह सौ', 'six hundred'], val: 600 },
    { words: ['পাঁচশো', 'पांच सौ', 'five hundred', 'panchsho'], val: 500 },
    { words: ['চারশো', 'चार सौ', 'four hundred'], val: 400 },
    { words: ['তিনশো', 'तीन सौ', 'three hundred'], val: 300 },
    { words: ['আড়াইশো', 'ढाई सौ', 'dhai sau'], val: 250 },
    { words: ['দুশো', 'दो सौ', 'two hundred', 'dusho'], val: 200 },
    { words: ['দেড়শো', 'डेढ़ सौ', 'dedh sau'], val: 150 },
    { words: ['একশো', 'एक सौ', 'one hundred', 'hundred', 'eksho'], val: 100 },
    { words: ['পঞ্চাশ', 'पचास', 'fifty'], val: 50 }
  ];

  for (const item of wordsMap) {
    for (const w of item.words) {
      if (text.includes(w)) return item.val;
    }
  }
  return null;
}

function extractAnyNumber(rawText) {
  const text = convertIndicNumerals(rawText || '').toLowerCase();
  const numMatch = text.match(/(?:₹|rs\.?|taka|টাকা|रुपये?)?\s*(\d+(?:[.,]\d+)?)/i);
  if (numMatch) return parseFloat(numMatch[1].replace(',', '.'));
  return parseWordAmounts(text);
}

module.exports = { convertIndicNumerals, parseWordAmounts, extractAnyNumber };