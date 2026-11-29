const { GoogleGenerativeAI } = require('@google/generative-ai');

const GEMINI_MODEL = (process.env.GEMINI_MODEL || '').trim() || 'gemini-2.5-flash';

function localRegexParser(transcript) {
  const text = transcript.toLowerCase();
  
  const numbers = transcript.match(/\d+/g) || [];
  const amount = numbers.length > 0 ? parseInt(numbers[0], 10) : 100;
  const promiseAmount = numbers.length > 1 ? parseInt(numbers[1], 10) : 0;

  
  let customerName = 'Customer';
  const nameMatch = transcript.match(/^([A-Z][a-z]+)/);
  if (nameMatch) {
    customerName = nameMatch[1];
  } else {
    const words = transcript.split(' ');
    if (words.length > 0 && words[0].length > 2) customerName = words[0];
  }

  const transactions = [];
  const promises = [];
  const tasks = [];

 
  if (text.includes('took') || text.includes('nilo') || text.includes('diyechhi') || text.includes('udhaar') || text.includes('baki') || amount > 0) {
    let items = ['items'];
    if (text.includes('rice') || text.includes('chal')) items = ['Rice'];
    else if (text.includes('oil') || text.includes('tel')) items = ['Oil'];

    transactions.push({
      customerName: customerName,
      amount: amount,
      type: 'GIVE',
      items: items
    });
  }

  
  if (text.includes('pay') || text.includes('debe') || text.includes('kal') || text.includes('tomorrow') || promiseAmount > 0) {
    promises.push({
      customerName: customerName,
      amount: promiseAmount > 0 ? promiseAmount : amount,
      dueInDays: text.includes('tomorrow') || text.includes('kal') ? 1 : 2
    });
  }

  
  if (text.includes('remind') || text.includes('order') || text.includes('stock') || text.includes('kinte hobe')) {
    tasks.push({
      title: 'Order oil and store inventory',
      category: 'STOCK'
    });
  }

  return { transactions, promises, tasks };
}

async function parseShopVoiceTranscript(transcript) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  
  if (apiKey) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

      const prompt = `
You are an intelligent Kirana ledger assistant.
Extract structured ledger details from this shopkeeper's voice transcript:
"${transcript}"

Output ONLY a valid JSON object matching this exact structure:
{
  "transactions": [
    { "customerName": "string", "amount": 0, "type": "GIVE", "items": ["string"] }
  ],
  "promises": [
    { "customerName": "string", "amount": 0, "dueInDays": 1 }
  ],
  "tasks": [
    { "title": "string", "category": "STOCK" }
  ]
}
No markdown blocks. Raw JSON only.`;

      const result = await model.generateContent(prompt);
      let resText = result.response.text().trim();
      if (resText.startsWith('```')) {
        resText = resText.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '').trim();
      }
      return JSON.parse(resText);
    } catch (err) {
      console.warn('⚠️ Gemini API Call Failed, switching seamlessly to local parsing:', err.message);
      return localRegexParser(transcript);
    }
  }

  
  return localRegexParser(transcript);
}

module.exports = { parseShopVoiceTranscript };