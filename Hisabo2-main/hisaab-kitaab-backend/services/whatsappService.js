const twilio = require('twilio');

const accountSid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
const authToken = (process.env.TWILIO_AUTH_TOKEN || '').trim();
const client = (accountSid && authToken && !accountSid.includes('your_twilio'))
  ? twilio(accountSid, authToken)
  : null;

async function sendDirectWhatsAppToCustomer({
  phone,
  customerName = 'Customer',
  amount = 0,
  shopName = 'Hisaab Kitaab Store'
}) {
  const safeDigits = String(phone || '').replace(/[^0-9]/g, '');
  let targetPhone = safeDigits.length === 10 ? `91${safeDigits}` : safeDigits;
  if (!targetPhone) targetPhone = '918777650434';

  const messageText = 
`নমস্কার ${customerName},
${shopName}-এ আপনার মোট বকেয়া বাকি: ₹${amount}।

অনুগ্রহ করে সুবিধাজনক সময়ে বকেয়া টাকা পরিশোধ করে দেওয়ার অনুরোধ রইল।

ধন্যবাদ,
${shopName}`;

  if (!client) {
    console.log('\n======================================================');
    console.log(`📱 [BACKGROUND WHATSAPP DISPATCH - CLEAN MODE]`);
    console.log(`To Customer (+${targetPhone}):`);
    console.log(messageText);
    console.log('======================================================\n');
    return { success: true, mode: 'console', deliveredTo: targetPhone, message: messageText };
  }

  try {
    const twilioFrom = process.env.TWILIO_WHATSAPP_NUMBER || '+14155238886';
    const response = await client.messages.create({
      from: `whatsapp:${twilioFrom}`,
      to: `whatsapp:+${targetPhone}`,
      body: messageText
    });

    console.log(`✅ Clean message delivered to customer (+${targetPhone}): SID ${response.sid}`);
    return { success: true, sid: response.sid, deliveredTo: targetPhone };
  } catch (error) {
    console.error('❌ Twilio dispatch failed:', error.message);
    return { success: false, error: error.message };
  }
}

module.exports = { sendDirectWhatsAppToCustomer };