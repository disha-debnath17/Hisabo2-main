function normalizeCustomerText(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

function containsExactName(text, name) {
  const normalizedText = normalizeCustomerText(text);
  const normalizedName = normalizeCustomerText(name);
  return Boolean(normalizedName) && ` ${normalizedText} `.includes(` ${normalizedName} `);
}

function findMentionedCustomerName(text, customers) {
  for (const customer of customers) {
    const customerName = String(customer.name || '').trim();
    if (containsExactName(text, customerName)) return customerName;
  }

  for (const customer of customers) {
    const customerName = String(customer.name || '').trim();
    const firstName = customerName.split(/\s+/)[0];
    if (firstName && containsExactName(text, firstName)) return customerName;
  }

  return '';
}

// কথা থেকে নতুন কাস্টমারের নাম বের করার স্টপ-ওয়ার্ড তালিকা
const NAME_STOP_WORDS = new Set([
  // English / Hinglish grammar & filler
  'a', 'an', 'the', 'to', 'of', 'on', 'in', 'at', 'for', 'and', 'or', 'from', 'by', 'with',
  'is', 'was', 'are', 'were', 'has', 'have', 'had', 'will', 'shall', 'can', 'could',
  'please', 'hello', 'hi', 'hey', 'ji', 'bhai', 'babu', 'dada', 'didi', 'di', 'saheb',
  'ke', 'ka', 'ki', 'ko', 'se', 'me', 'mein', 'ne', 'aur', 'ya', 'er', 'theke', 'jonno',
  'sathe', 'ebong', 'kache', 'naam', 'name', 'customer',
  // money & transaction words
  'rupees', 'rupee', 'rupaye', 'rupya', 'rs', 'inr', 'taka', 'takar', 'paisa', 'paise',
  'money', 'cash', 'online', 'upi', 'payment', 'credit', 'udhar', 'udhaar', 'udhaari',
  'udhari', 'dhar', 'baki', 'baaki', 'jama', 'joma', 'shodh', 'balance', 'due', 'dues',
  'took', 'take', 'takes', 'taking', 'gave', 'give', 'gives', 'giving', 'got', 'get',
  'paid', 'pay', 'pays', 'paying', 'received', 'receive', 'receiving', 'borrowed',
  'borrow', 'lent', 'lend', 'nilo', 'nilam', 'nibe', 'dilo', 'dilam', 'dibe', 'debe',
  'diben', 'diyechhi', 'diyechi', 'diyeche', 'pelo', 'pelam',
  // number words
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'fifty', 'hundred', 'thousand', 'hajar', 'hazaar', 'sau', 'dusho', 'tinisho',
  'charsho', 'panchsho', 'eksho', 'dedhsho', 'araisho', 'panchash',
  // time & task words
  'kal', 'aaj', 'parso', 'parson', 'tomorrow', 'today', 'yesterday', 'debe',
  'remind', 'reminder', 'order', 'stock', 'kinte', 'hobe', 'lagbe', 'note',
  'khata', 'hisaab', 'hisab', 'item', 'items',
  // common kirana items
  'rice', 'chal', 'oil', 'tel', 'sugar', 'chini', 'dal', 'atta', 'flour', 'salt',
  'nun', 'milk', 'dudh', 'tea', 'cha',
  // Bengali
  'টাকা', 'টাকার', 'টাকাটা', 'দিল', 'দিলো', 'দিলেন', 'দিলাম', 'দিয়েছে', 'দিবে', 'দেবে',
  'দেবেন', 'নিল', 'নিলো', 'নিলেন', 'নিলাম', 'নিয়েছে', 'নেবে', 'পেল', 'পেলাম', 'পেয়েছে',
  'জমা', 'শোধ', 'বাকি', 'ধার', 'উধার', 'কাল', 'আজ', 'পরশু', 'এবং', 'ও', 'কে', 'এর',
  'তার', 'আমার', 'থেকে', 'জন্য', 'সাথে', 'কাছে', 'নাম', 'বলুন', 'বলো', 'শুনুন',
  'হাজার', 'শো', 'দুশো', 'তিনশো', 'চারশো', 'পাঁচশো', 'ছশো', 'সাতশো', 'আটশো', 'নয়শো',
  'একশো', 'দেড়শো', 'আড়াইশো', 'পঞ্চাশ', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়',
  'সাত', 'আট', 'নয়', 'দশ', 'চাল', 'তেল', 'চিনি', 'ডাল', 'নুন', 'দুধ',
  // Hindi
  'रुपये', 'रुपया', 'रूपये', 'दिए', 'दिया', 'दी', 'लिया', 'लिये', 'ली', 'उधार', 'बाकी',
  'जमा', 'कल', 'आज', 'परसों', 'और', 'का', 'की', 'के', 'को', 'से', 'में', 'ने', 'नाम',
  'हजार', 'सौ', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ', 'दस',
  'पचास', 'चावल', 'तेल', 'चीनी', 'दाल', 'नमक', 'दूध', 'जी', 'भाई', 'बाबू'
]);

function extractSpokenCustomerName(text) {
  const tokens = String(text || '')
    .normalize('NFKC')
    .split(/[\s,.;:!?।\-()"“”'’₹]+/)
    .filter(Boolean);

  const isStopWord = (token) =>
    token.length < 2 ||
    /[\d০-৯०-९]/.test(token) ||
    NAME_STOP_WORDS.has(token.toLocaleLowerCase());

  const nameTokens = [];
  let started = false;
  for (const token of tokens) {
    if (isStopWord(token)) {
      if (started) break;
      continue;
    }
    started = true;
    nameTokens.push(token);
    if (nameTokens.length >= 3) break;
  }

  return nameTokens
    .map((token) => (/^[a-z]/.test(token) ? token.charAt(0).toUpperCase() + token.slice(1) : token))
    .join(' ');
}

module.exports = { containsExactName, findMentionedCustomerName, extractSpokenCustomerName };
