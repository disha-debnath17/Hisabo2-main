const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const PromiseModel = require('../models/Promise');
const Task = require('../models/Task');
const DailyClosing = require('../models/DailyClosing');
const Sale = require('../models/Sale');
const InventoryItem = require('../models/InventoryItem');

function getKolkataDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
}

function kolkataStartOfDay(date = new Date()) {
  const { year, month, day } = getKolkataDateParts(date);
  return new Date(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T00:00:00+05:30`);
}

function addDays(date, days) {
  const result = kolkataStartOfDay(date);
  result.setDate(result.getDate() + days);
  return result;
}

function rupees(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function detectLanguage(text) {
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return 'en';
}

function normalize(text) {
  return String(text || '').toLowerCase().trim();
}

function classifyIntent(question, history = []) {
  const text = normalize(question);
  const previous = history
    .filter((item) => item && item.role === 'assistant')
    .slice(-3)
    .map((item) => normalize(item.content))
    .join(' ');

  if (/weather|president|politics|movie|song|recipe|joke|python|javascript|আবহাওয়া|রাজনীতি|গান|রান্না|मौसम|राजनीति|गाना|कहानी|खाना बन/.test(text)) return 'out_of_scope';
  if (/add|delete|remove|edit|mark.*paid|change.*balance|create.*promise|record.*payment|যোগ কর|মুছ|দিলাম|হট|অপসারণ|जोड़|हटा|बदल|भुगतान दर्ज/.test(text)) return 'write_request';
  if (/promise|promised|overdue|expected.*tomorrow|who.*pay.*today|due today|বকেয়া প্রমিজ|প্রমিজ|অতিদেয়|वादा|अतिदेय|कल.*पैसा/.test(text)) return 'promises';

  if (/top\s*([2-9]|[1-9]\d+)?\s*(customer|customers)|सर्वोच्च.*ग्राहক|সেরা.*গ্রাহক|highest.*balance|most.*(owe|owes|outstanding)|owes?\s+me\s+the\s+most|highest.*outstanding|second.*(customer|highest|owe)/.test(text)) return 'top_customers';
  if (/who owes|who (has|has to pay)|owes? me|outstanding|udhaar|pending udhaar|customer.*owe|কার.*বাকি|কাকে.*বাকি|किन ग्राहकों|उधार|बकाया/.test(text)) return 'outstanding';
  if (/how much does .* (owe|pay)|that customer|same (customer|person)|he owes|she owes|they owe|এর বকেয়া|उधार.*वह|उस ग्राहक/.test(text)) return 'individual_balance';

  if (/longest|not paid|haven't paid|paid for the longest|দীর্ঘদিন|सबसे लंबे/.test(text)) return 'longest_unpaid';
  if (/last.*(payment|pay)|most recent payment|recent.*payment|when.*(pay|payment)|শেষ.*পেমেন্ট|কবে.*দিল|পिछला.*भुगतान|कब.*भुगतान/.test(text)) return /that customer|same person|[a-z]+.*last|শেষ|कब|when/.test(text) ? 'individual_last_payment' : 'recent_payments';
  if (/payment.*today|paid.*today|received.*today|money.*today|আজ.*পেমেন্ট|আজ.*টাকা.*পেয়|आज.*भुगतान|आज.*पैसा/.test(text) && !/promise|প্রমিজ|वादा/.test(text)) return 'payments_today';
  if (/payment|paid|receive|collection|জমা|পেমেন্ট|পেমেন্ট পেয়|भुगतान|पैसे मिले/.test(text)) return 'payments';

  if (/promise|promised|overdue|expected.*tomorrow|who.*pay.*today|due today|বকেয়া প্রমিজ|প্রমিজ|অতিদেয়|वादा|अतिदेय|कल.*पैसा/.test(text)) return 'promises';

  if (/latest.*closing|last.*closing|daily closing|cash discrepancy|shortage|surplus|expected cash|actual cash|ক্লোজিং|ঘাটতি|कैश.*अंतर|दैनिक क्लोजिंग/.test(text)) return 'closing';

  if (/task|todo|pending work|pending.*task|কাজ|লম্বিত|काम|ऑर्डर/.test(text)) return 'tasks';

  if (/highest.*sales.*day|day.*highest.*sales|কোন দিন.*বিক্রি|सबसे.*बिक्री.*दिन/.test(text)) return 'highest_sales_day';
  if (/compare|comparison|versus|vs|তুলনা|তুলে|तुलना|बनाम/.test(text) && /sale|sales|বিক্রি|बिक्री/.test(text)) return 'sales_comparison';
  if (/yesterday|গতকাল|कल/.test(text) && /sale|sales|sell|revenue|বিক্রি|बिक्री/.test(text)) return 'sales_yesterday';
  if (/month|monthly|মাস|महीना/.test(text) && /sale|sales|sell|revenue|বিক্রি|बिक्री|earning|earned/.test(text)) return 'sales_month';
  if (/today|আজ|आजकी|आज के/.test(text) && /sale|sales|sell|revenue|বিক্রি|बिक্রী|बिक्री/.test(text)) return 'sales_today';
  if (/sale|sales|sell|sold|revenue|earning|বিক্রি|बিক্রী|बिक्री/.test(text)) return 'sales_today';

  if (/summary|summarise|summarize|performance|shop today|today.*activity|সারাংশ|সংক্ষেপ|सारांश|आज.*खेल/.test(text)) return 'summary';

  if (/that customer|that person|same person|second.*customer|second.*highest|he|she|they/.test(text) && /customer|owe|balance|customer|highest|second/.test(previous)) return 'individual_balance';
  return 'ambiguous';
}

async function salesForRange(ownerId, start, end) {
  const [savedSales, ledgerSales] = await Promise.all([
    Sale.find({ ownerId, date: { $gte: start, $lt: end } }).lean(),
    Transaction.find({
      ownerId,
      type: 'GIVE',
      saleId: { $exists: false },
      note: { $ne: 'Daily sale' },
      'itemDetails.0': { $exists: true },
      date: { $gte: start, $lt: end }
    }).lean()
  ]);
  const savedTotal = savedSales.reduce((sum, sale) => sum + (Number(sale.totalAmount) || 0), 0);
  const ledgerTotal = ledgerSales.reduce((sum, transaction) => sum + (Number(transaction.amount) || 0), 0);
  return {
    total: savedTotal + ledgerTotal,
    savedSalesCount: savedSales.length,
    ledgerSalesCount: ledgerSales.length
  };
}

async function customerRanking(ownerId) {
  return Customer.find({ ownerId }).sort({ balance: -1 }).lean();
}

function findNamedCustomer(question, history, customers) {
  const haystack = `${normalize(question)}\n${history
    .slice(-6)
    .map((item) => normalize(item?.content))
    .join('\n')}`;
  return customers
    .map((customer) => ({ customer, name: normalize(customer.name) }))
    .filter(({ name }) => name && haystack.includes(name))
    .sort((a, b) => b.name.length - a.name.length)[0]?.customer || null;
}

function answerInLanguage(lang, en, hi, bn) {
  return lang === 'hi' ? hi : lang === 'bn' ? bn : en;
}

async function answerAskHisaab(ownerId, question, history = []) {
  const text = String(question || '').trim();
  const lang = detectLanguage(text);
  if (!text) return { text: 'Please enter a question.', facts: {}, intent: 'empty', language: 'en' };

  const intent = classifyIntent(text, history);
  const today = kolkataStartOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  const monthStart = new Date(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01T00:00:00+05:30`);
  const nextMonthStart = new Date(monthStart);
  nextMonthStart.setMonth(nextMonthStart.getMonth() + 1);
  const previousMonthStart = new Date(monthStart);
  previousMonthStart.setMonth(previousMonthStart.getMonth() - 1);

  if (intent === 'out_of_scope') {
    return {
      text: "I'm your Hisabo shop assistant. I can help with your shop's sales, udhaar, payments, promises, tasks and recorded business information.",
      facts: { type: 'out_of_scope' },
      intent,
      language: lang
    };
  }
  if (intent === 'write_request') {
    return {
      text: 'I can help you review this, but financial changes must be confirmed through the existing transaction or AI Review workflow.',
      facts: { type: 'write_request' },
      intent,
      language: lang
    };
  }

  const customers = await customerRanking(ownerId);

  if (intent === 'top_customers' || intent === 'outstanding' || intent === 'individual_balance') {
    const debtors = customers.filter((customer) => Number(customer.balance) > 0);
    if (intent === 'individual_balance') {
      let customer = findNamedCustomer(text, history, customers);
      if (!customer && /second/.test(normalize(text))) customer = debtors[1] || null;
      if (!customer && /\b(that|same|he|she|they|उस|वह|এই|সেই)\b/i.test(text)) customer = debtors[0] || null;
      if (!customer) {
        return { text: 'Which customer are you referring to?', facts: { type: 'customer_clarification' }, intent, language: lang };
      }
      if (/last.*payment|most recent payment|when.*pay|শেষ.*পেমেন্ট|পिछला.*भुगतान/.test(normalize(text))) {
        const lastPayment = await Transaction.findOne({ ownerId, customerId: customer._id, type: 'RECEIVE' }).sort({ date: -1 }).lean();
        if (!lastPayment) {
          return {
            text: `No received payment was found for ${customer.name}.`,
            facts: { type: 'individual_last_payment', customerName: customer.name, found: false },
            intent: 'individual_last_payment',
            language: lang
          };
        }
        const dateLabel = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(lastPayment.date));
        return {
          text: `${customer.name}'s last received payment was ${rupees(lastPayment.amount)} on ${dateLabel}.`,
          facts: { type: 'individual_last_payment', customerName: customer.name, found: true, amount: Number(lastPayment.amount), date: lastPayment.date },
          intent: 'individual_last_payment',
          language: lang
        };
      }
      const balance = Number(customer.balance) || 0;
      return {
        text: answerInLanguage(lang,
          `${customer.name}'s current outstanding balance is ${rupees(balance)}.`,
          `${customer.name} का वर्तमान बकाया बैलेंस ${rupees(balance)} है।`,
          `${customer.name}-এর বর্তমান বকেয়া ব্যালেন্স ${rupees(balance)}।`),
        facts: { type: 'customer_balance', customerName: customer.name, balance },
        intent,
        language: lang
      };
    }
    if (intent === 'top_customers') {
      if (/second.*(customer|highest|one)/.test(normalize(text)) && debtors[1]) {
        const customer = debtors[1];
        return {
          text: `The second-highest outstanding customer is ${customer.name}, at ${rupees(customer.balance)}.`,
          facts: { type: 'customer_balance', rank: 2, customerName: customer.name, balance: Number(customer.balance) },
          intent,
          language: lang
        };
      }
      const match = normalize(text).match(/top\s*(\d+)/);
      const limit = match ? Math.min(Number(match[1]) || 5, 20) : 5;
      const top = debtors.slice(0, limit);
      if (!top.length) {
        return { text: 'No customers currently have an outstanding balance.', facts: { type: 'top_customers', customers: [] }, intent, language: lang };
      }
      const lines = top.map((customer, index) => `${index + 1}. ${customer.name} — ${rupees(customer.balance)}`);
      return {
        text: `Customers with the highest outstanding balances:\n${lines.join('\n')}`,
        facts: { type: 'top_customers', customers: top.map((customer) => ({ name: customer.name, balance: Number(customer.balance) })) },
        intent,
        language: lang
      };
    }
    const total = debtors.reduce((sum, customer) => sum + Number(customer.balance || 0), 0);
    return {
      text: answerInLanguage(lang,
        `The total pending udhaar is ${rupees(total)} across ${debtors.length} customer(s).`,
        `कुल बकाया उधार ${rupees(total)} है, जिसमें ${debtors.length} ग्राहक शामिल हैं।`,
        `মোট বকেয়া উধার ${rupees(total)}; এতে ${debtors.length} জন গ্রাহক আছেন।`),
      facts: { type: 'outstanding', customerCount: debtors.length, totalOutstanding: total },
      intent,
      language: lang
    };
  }

  if (intent === 'longest_unpaid') {
    const [promises, payments] = await Promise.all([
      PromiseModel.find({ ownerId }).populate('customerId', 'name').lean(),
      Transaction.find({ ownerId, type: 'RECEIVE' }).sort({ date: -1 }).lean()
    ]);
    const lastPaymentByCustomer = new Map();
    for (const payment of payments) {
      const key = String(payment.customerId);
      if (!lastPaymentByCustomer.has(key)) lastPaymentByCustomer.set(key, payment.date);
    }
    const ranked = customers
      .filter((customer) => Number(customer.balance) > 0)
      .map((customer) => {
        const overduePromise = promises
          .filter((item) => String(item.customerId?._id || item.customerId) === String(customer._id))
          .filter((item) => !['PAID', 'CANCELLED'].includes(String(item.status).toUpperCase()) && new Date(item.dueDate) < today)
          .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0];
        const lastPayment = lastPaymentByCustomer.get(String(customer._id));
        const referenceDate = overduePromise?.dueDate || lastPayment || customer.createdAt;
        return { name: customer.name, balance: Number(customer.balance), referenceDate };
      })
      .sort((a, b) => new Date(a.referenceDate || 0) - new Date(b.referenceDate || 0))
      .slice(0, 5);
    if (!ranked.length) {
      return { text: 'No outstanding customers were found.', facts: { type: 'longest_unpaid', customers: [] }, intent, language: lang };
    }
    const lines = ranked.map((customer) => `${customer.name} — ${rupees(customer.balance)}`);
    return {
      text: `Customers most needing follow-up based on outstanding balances and overdue promises:\n${lines.join('\n')}`,
      facts: { type: 'longest_unpaid', customers: ranked },
      intent,
      language: lang
    };
  }

  if (intent === 'individual_last_payment') {
    let customer = findNamedCustomer(text, history, customers);
    if (!customer) customer = customers.filter((item) => Number(item.balance) > 0)[0] || null;
    if (!customer) {
      return { text: 'Which customer are you referring to?', facts: { type: 'customer_clarification' }, intent, language: lang };
    }
    const lastPayment = await Transaction.findOne({ ownerId, customerId: customer._id, type: 'RECEIVE' }).sort({ date: -1 }).lean();
    if (!lastPayment) {
      return { text: `No received payment was found for ${customer.name}.`, facts: { type: 'individual_last_payment', customerName: customer.name, found: false }, intent, language: lang };
    }
    const dateLabel = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(lastPayment.date));
    return {
      text: `${customer.name}'s last received payment was ${rupees(lastPayment.amount)} on ${dateLabel}.`,
      facts: { type: 'individual_last_payment', customerName: customer.name, found: true, amount: Number(lastPayment.amount), date: lastPayment.date },
      intent,
      language: lang
    };
  }

  if (intent === 'sales_today' || intent === 'sales_yesterday' || intent === 'sales_month' || intent === 'sales_comparison' || intent === 'highest_sales_day' || intent === 'summary') {
    if (intent === 'sales_comparison') {
      const todaySales = await salesForRange(ownerId, today, tomorrow);
      const yesterdaySales = await salesForRange(ownerId, yesterday, today);
      return {
        text: `Recorded sales today are ${rupees(todaySales.total)}, compared with ${rupees(yesterdaySales.total)} yesterday.`,
        facts: { type: 'sales_comparison', today: todaySales.total, yesterday: yesterdaySales.total },
        intent,
        language: lang
      };
    }
    if (intent === 'highest_sales_day') {
      const [saved, ledger] = await Promise.all([
        Sale.find({ ownerId, date: { $gte: monthStart, $lt: nextMonthStart } }).lean(),
        Transaction.find({
          ownerId,
          type: 'GIVE',
          saleId: { $exists: false },
          note: { $ne: 'Daily sale' },
          'itemDetails.0': { $exists: true },
          date: { $gte: monthStart, $lt: nextMonthStart }
        }).lean()
      ]);
      const totals = new Map();
      for (const sale of saved) {
        const key = kolkataStartOfDay(new Date(sale.date)).toISOString();
        totals.set(key, (totals.get(key) || 0) + Number(sale.totalAmount || 0));
      }
      for (const transaction of ledger) {
        const key = kolkataStartOfDay(new Date(transaction.date)).toISOString();
        totals.set(key, (totals.get(key) || 0) + Number(transaction.amount || 0));
      }
      if (!totals.size) return { text: 'No sales records were found for this month.', facts: { type: 'highest_sales_day', found: false }, intent, language: lang };
      const [dayKey, amount] = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
      const date = new Date(dayKey);
      const dateLabel = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }).format(date);
      return { text: `The highest recorded sales day this month was ${dateLabel}, at ${rupees(amount)}.`, facts: { type: 'highest_sales_day', date: dateLabel, total: amount }, intent, language: lang };
    }
    if (intent === 'sales_today' || intent === 'sales_yesterday' || intent === 'sales_month') {
      let start = today;
      let end = tomorrow;
      let label = 'today';
      if (intent === 'sales_yesterday') {
        start = yesterday;
        end = today;
        label = 'yesterday';
      }
      if (intent === 'sales_month') {
        start = monthStart;
        end = nextMonthStart;
        label = 'this month';
      }
      const sales = await salesForRange(ownerId, start, end);
      const textAnswer = intent === 'sales_yesterday'
        ? `Recorded sales yesterday were ${rupees(sales.total)}.`
        : intent === 'sales_month'
          ? `Recorded sales this month are ${rupees(sales.total)}.`
          : `Recorded sales today are ${rupees(sales.total)}.`;
      return { text: textAnswer, facts: { type: 'sales', period: label, total: sales.total, ...sales }, intent, language: lang };
    }
  }

  if (intent === 'payments_today' || intent === 'payments' || intent === 'recent_payments') {
    const [transactions, recentHistory] = await Promise.all([
      Transaction.find({ ownerId, type: 'RECEIVE', date: { $gte: today, $lt: tomorrow } }).lean(),
      Transaction.find({ ownerId, type: 'RECEIVE' }).sort({ date: -1 }).limit(10).lean()
    ]);
    if (intent === 'recent_payments') {
      if (!recentHistory.length) return { text: 'No received customer payments were found.', facts: { type: 'recent_payments', payments: [] }, intent, language: lang };
      const payments = recentHistory.map((item) => ({ amount: Number(item.amount), date: item.date }));
      const lines = payments.map((item) => `${rupees(item.amount)} — ${new Date(item.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}`);
      return { text: `Recent received payments:\n${lines.join('\n')}`, facts: { type: 'recent_payments', payments }, intent, language: lang };
    }
    const total = transactions.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return {
      text: `${transactions.length} received payment(s) today total ${rupees(total)}.`,
      facts: { type: 'payments_today', paymentCount: transactions.length, total },
      intent,
      language: lang
    };
  }

  if (intent === 'promises') {
    const promises = await PromiseModel.find({ ownerId }).populate('customerId', 'name').sort({ dueDate: 1 }).lean();
    const active = promises.filter((item) => !['PAID', 'CANCELLED'].includes(String(item.status).toUpperCase()));
    const overdue = active.filter((item) => new Date(item.dueDate) < today);
    const dueToday = active.filter((item) => kolkataStartOfDay(new Date(item.dueDate)).getTime() === today.getTime());
    const dueTomorrow = active.filter((item) => kolkataStartOfDay(new Date(item.dueDate)).getTime() === tomorrow.getTime());
    if (/today/.test(normalize(text)) || /আজ|आज/.test(text)) {
      return { text: `${dueToday.length} payment promise(s) totalling ${rupees(dueToday.reduce((sum, item) => sum + Number(item.amount || 0), 0))} are due today.`, facts: { type: 'promises_due_today', count: dueToday.length, total: dueToday.reduce((sum, item) => sum + Number(item.amount || 0), 0) }, intent, language: lang };
    }
    if (/overdue|অতিদেয়|बकाया|अतिदेय/.test(text)) {
      const total = overdue.reduce((sum, item) => sum + Number(item.amount || 0), 0);
      return { text: `${overdue.length} overdue payment promise(s) total ${rupees(total)}.`, facts: { type: 'overdue_promises', count: overdue.length, total, promises: overdue.map((item) => ({ customerName: item.customerId?.name || 'Customer', amount: Number(item.amount), dueDate: item.dueDate })) }, intent, language: lang };
    }
    if (/tomorrow|kal|কাল|कल/.test(normalize(text))) {
      const total = dueTomorrow.reduce((sum, item) => sum + Number(item.amount || 0), 0);
      return { text: `${rupees(total)} is expected tomorrow from ${dueTomorrow.length} payment promise(s).`, facts: { type: 'promises_tomorrow', count: dueTomorrow.length, total }, intent, language: lang };
    }
    const total = active.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return { text: `${active.length} pending payment promise(s) total ${rupees(total)}.`, facts: { type: 'pending_promises', count: active.length, total }, intent, language: lang };
  }

  if (intent === 'tasks') {
    const tasks = await Task.find({ ownerId }).lean();
    const pending = tasks.filter((task) => !task.isCompleted);
    const overdue = pending.filter((task) => task.dueDate && kolkataStartOfDay(new Date(task.dueDate)).getTime() < today.getTime());
    if (/overdue|অতিদেয়|अतिदेय/.test(text)) {
      return { text: `${overdue.length} task(s) are overdue.`, facts: { type: 'overdue_tasks', count: overdue.length, tasks: overdue.map((task) => task.title) }, intent, language: lang };
    }
    return { text: `${pending.length} task(s) are pending.`, facts: { type: 'pending_tasks', count: pending.length, tasks: pending.map((task) => task.title) }, intent, language: lang };
  }

  if (intent === 'closing') {
    const closing = await DailyClosing.findOne({ ownerId }).sort({ date: -1 }).lean();
    if (!closing) return { text: 'No daily closing record was found.', facts: { type: 'closing', found: false }, intent, language: lang };
    return {
      text: `The latest closing recorded ${rupees(closing.recordedCash)} as recorded cash and ${rupees(closing.actualCash)} as actual cash. The difference is ${rupees(closing.difference)} (${closing.status}).`,
      facts: { type: 'closing', found: true, recordedCash: closing.recordedCash, actualCash: closing.actualCash, difference: closing.difference, status: closing.status, date: closing.date },
      intent,
      language: lang
    };
  }

  if (intent === 'summary') {
    const [todaySales, todayTransactions, promises, tasks] = await Promise.all([
      salesForRange(ownerId, today, tomorrow),
      Transaction.find({ ownerId, date: { $gte: today, $lt: tomorrow } }).lean(),
      PromiseModel.find({ ownerId }).lean(),
      Task.find({ ownerId }).lean()
    ]);
    const received = todayTransactions.filter((item) => item.type === 'RECEIVE').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const outstanding = customers.filter((customer) => Number(customer.balance) > 0).reduce((sum, customer) => sum + Number(customer.balance || 0), 0);
    const overduePromises = promises.filter((item) => !['PAID', 'CANCELLED'].includes(String(item.status).toUpperCase()) && new Date(item.dueDate) < today);
    const pendingTasks = tasks.filter((task) => !task.isCompleted);
    return {
      text: `Today's shop summary: recorded sales ${rupees(todaySales.total)}, received payments ${rupees(received)}, outstanding udhaar ${rupees(outstanding)}, ${overduePromises.length} overdue promise(s), and ${pendingTasks.length} pending task(s).`,
      facts: { type: 'summary', salesToday: todaySales.total, receivedToday: received, outstanding, overduePromiseCount: overduePromises.length, pendingTaskCount: pendingTasks.length },
      intent,
      language: lang
    };
  }

  return {
    text: 'I could not identify a specific shop record from that question. Ask about sales, udhaar, payments, promises, tasks or daily closing.',
    facts: { type: 'ambiguous' },
    intent: 'ambiguous',
    language: lang
  };
}

module.exports = {
  answerAskHisaab,
  salesForRange,
  classifyIntent,
  kolkataStartOfDay,
  addDays
};
