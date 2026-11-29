const INDIC = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9', '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };

const WORD_NUMBERS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, twenty: 20, fifty: 50,
  half: 0.5, a: 1, an: 1,
  ek: 1, एक: 1, এক: 1,
  do: 2, दो: 2, দুই: 2, দু: 2,
  teen: 3, तीन: 3, তিন: 3,
  char: 4, चार: 4, চার: 4,
  paanch: 5, panch: 5, पांच: 5, পাঁচ: 5,
  chhah: 6, chah: 6, छह: 6, ছয়: 6,
  saat: 7, सात: 7, সাত: 7,
  aath: 8, आठ: 8, আট: 8,
  nau: 9, नौ: 9, নয়: 9,
  das: 10, दस: 10, দশ: 10,
  aadha: 0.5, adha: 0.5, आधा: 0.5, আধ: 0.5,
  dedh: 1.5, डेढ़: 1.5, দেড়: 1.5,
  dhai: 2.5, ढाई: 2.5, আড়াই: 2.5
};

const UNIT_ALIASES = {
  kilo: 'kg', kil: 'kg', kg: 'kg', kgs: 'kg', किलो: 'kg', किल: 'kg', কেজি: 'kg', কিলো: 'kg',
  gram: 'g', gm: 'g', g: 'g', ग्राम: 'g', গ্রাম: 'g',
  litre: 'L', liter: 'L', l: 'L', लीटर: 'L', লিটার: 'L',
  ml: 'ml', मिली: 'ml', মিলি: 'ml',
  piece: 'pcs', pcs: 'pcs', pc: 'pcs', नग: 'pcs', টি: 'pcs', পিস: 'pcs',
  packet: 'packet', पैकेट: 'packet', প্যাকেট: 'packet'
};

const ITEM_ALIASES = [
  ['pyaaj', 'piyaz', 'pyaz', 'piaj', 'piyaj', 'onion', 'प्याज', 'पियाज', 'পেঁয়াজ', 'পেয়াজ'],
  ['chawal', 'rice', 'चावल', 'চাল'],
  ['tel', 'oil', 'तेल', 'তেল'],
  ['cheeni', 'sugar', 'चीनी', 'চিনি'],
  ['namak', 'salt', 'नमक', 'নুন'],
  ['doodh', 'milk', 'दूध', 'দুধ'],
  ['atta', 'flour', 'आटा', 'আটা'],
  ['dal', 'lentil', 'दाल', 'ডাল'],
  ['anda', 'egg', 'अंडा', 'ডিম']
];

const WEEKDAYS = [
  { dow: 1, tokens: ['somvar', 'somwar', 'monday', 'सोमवार', 'সোমবার'] },
  { dow: 2, tokens: ['mangal', 'tuesday', 'मंगलवार', 'মঙ্গলবার'] },
  { dow: 3, tokens: ['budh', 'wednesday', 'बुधवार', 'বুধবার'] },
  { dow: 4, tokens: ['guruvar', 'guruwar', 'thursday', 'गुरुवार', 'বৃহস্পতিবার'] },
  { dow: 5, tokens: ['shukravar', 'shukrawar', 'shukarvar', 'friday', 'शुक्रवार', 'শুক্রবার'] },
  { dow: 6, tokens: ['shani', 'shanivar', 'saturday', 'शनिवार', 'শনিবার'] },
  { dow: 0, tokens: ['ravi', 'ravivar', 'sunday', 'रविवार', 'রবিবার'] }
];

const normalize = (text) => String(text || '')
  .replace(/[০-৯०-९]/g, (c) => INDIC[c] || c)
  .toLowerCase()
  .replace(/\.(?=\s|[a-z\u0900-\u097F\u0980-\u09FF])/g, ' ');

const numberPattern = `(\\d+(?:\\.\\d+)?|${Object.keys(WORD_NUMBERS).join('|')})`;
const unitPattern = `(${Object.keys(UNIT_ALIASES).join('|')})`;
const stopAlt = 'liye|liya|li|lie|liyo|took|take|bought|buy|ne|ko|for|on|udhaar|udaan|udhar|degi|dega|denge|promise|tak|by|will|paid|pay|kharida|kharide|kharidi|kharid|खरीदा|खरीदे|खरीदी|खरीद|কিনল|কিনলেন|কিনে|किनला|किनली|निल|निलो|लिया|ली|लि|নিল|নিলো|নিলাম|নিলেন|দিব|দিল|জমা';
const itemStop = `(?=\\s+(?:${stopAlt})|[.,;]|$)`;
const itemWord = '[a-z\\u0900-\\u097F\\u0980-\\u09FF][a-z\\u0900-\\u097F\\u0980-\\u09FF-]*';

// "paanch kilo pyaaj", "5 kg onion", "৫ কেজি পেঁয়াজ" → { quantity, unit, item }
export function parseQuantityItem(rawText) {
  const text = normalize(rawText);
  if (!text.trim()) return null;
  const regex = new RegExp(`(?<![a-z\\u0900-\\u097F\\u0980-\\u09FF])${numberPattern}\\s*${unitPattern}\\.?\\s+(${itemWord}(?:\\s+(?!(?:${stopAlt})(?:\\s|$))${itemWord})?)${itemStop}`, 'i');
  const match = text.match(regex);
  if (!match) return null;
  const quantity = WORD_NUMBERS[match[1]] !== undefined ? WORD_NUMBERS[match[1]] : parseFloat(match[1]);
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  const unit = UNIT_ALIASES[match[2]] || match[2];
  const item = match[3].trim();
  if (!item) return null;
  return { quantity, unit, item };
}

// "Shukravar tak" → the upcoming Friday (today if it is Friday).
export function parsePromiseWeekday(rawText, now = new Date()) {
  const text = normalize(rawText);
  for (const { dow, tokens } of WEEKDAYS) {
    if (tokens.some((token) => text.includes(token))) {
      const ahead = (dow - now.getDay() + 7) % 7;
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead, 12, 0, 0);
      return date;
    }
  }
  return null;
}

const normName = (name) => String(name || '').toLowerCase().replace(/[^a-z\u0900-\u097F\u0980-\u09FF ]/g, '').replace(/\s+/g, ' ').trim();

const aliasGroupOf = (name) => {
  const normalized = normName(name);
  return ITEM_ALIASES.find((group) => group.some((alias) => normalized.includes(alias))) || null;
};

export function matchInventoryItem(itemName, inventory = []) {
  const wanted = normName(itemName);
  const wantedGroup = aliasGroupOf(itemName);
  let best = null;
  for (const item of inventory) {
    const name = normName(item.name);
    if (!name) continue;
    let score = 0;
    if (name === wanted) score = 4;
    else if (wantedGroup && aliasGroupOf(item.name) === wantedGroup) score = 3;
    else if (name.includes(wanted) || wanted.includes(name)) score = 2;
    else if (name.split(' ')[0] === wanted.split(' ')[0]) score = 1;
    if (score && (!best || score > best.score)) best = { item, score };
  }
  return best ? best.item : null;
}

export function priceQuantity(quantity, inventory = []) {
  const item = matchInventoryItem(quantity.item, inventory);
  if (!item) return null;
  const unitPrice = Number(item.unitPrice) || 0;
  if (unitPrice <= 0) return null;
  return {
    inventoryItem: item,
    unitPrice,
    amount: Math.round(quantity.quantity * unitPrice * 100) / 100
  };
}

// Review entry for quantity-only speech: priced from stock when possible,
// editable amount otherwise; weekday promise rides along via entry.promises.
export function buildQuantityReview({ text, customers = [], backendName = '', backendBalance = 0, inventory = [], now = new Date() }) {
  const quantity = parseQuantityItem(text);
  if (!quantity) return null;
  const priced = priceQuantity(quantity, inventory);
  const due = parsePromiseWeekday(text, now);
  const note = `${quantity.quantity} ${quantity.unit} ${quantity.item}`;
  const customerName = backendName && backendName !== 'Customer' ? backendName : 'Customer';
  const matched = customers.find((c) => normName(c.name) === normName(customerName));
  const saleUnits = ['g', 'kg', 'ml', 'L', 'pcs'];
  const saleItems = priced && saleUnits.includes(quantity.unit) ? [{
    inventoryItemId: priced.inventoryItem._id || priced.inventoryItem.id,
    quantity: quantity.quantity,
    unitPrice: priced.unitPrice
  }] : [];
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueStart = due ? new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() : 0;
  const dueInDays = due ? Math.max(1, Math.round((dueStart - startOfToday) / 86400000)) : 0;
  return {
    transcript: text,
    customerName,
    openingBalance: Number(backendBalance ?? matched?.balance ?? 0),
    transactions: [{
      type: 'GIVE',
      amount: priced ? String(priced.amount) : '',
      note: priced ? `${note} @ ₹${priced.unitPrice}/${quantity.unit}` : note
    }],
    saleItems,
    promises: priced && due ? [{
      amount: priced.amount,
      dueDate: due.toISOString(),
      dueInDays,
      note: `Spoken promise: ${note}`
    }] : []
  };
}