import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWhatsAppReminderMessage,
  getSMSReminderUrl,
  getWhatsAppReminderUrl,
  normalizeWhatsAppPhone
} from './whatsappReminder.js';

test('normalizes Indian phone numbers and rejects incomplete numbers', () => {
  assert.equal(normalizeWhatsAppPhone('+91 98765 43210'), '919876543210');
  assert.equal(normalizeWhatsAppPhone('09876543210'), '919876543210');
  assert.equal(normalizeWhatsAppPhone('9876543210'), '919876543210');
  assert.equal(normalizeWhatsAppPhone('12345'), '');
});

test('builds a personalized reminder with the due date and shop signature', () => {
  const message = createWhatsAppReminderMessage({
    customerName: 'Ramesh Patel',
    amount: 1250,
    dueDate: '2026-11-25',
    shopName: 'Hisabo Store',
    lang: 'en'
  });

  assert.match(message, /Hi Ramesh,/);
  assert.match(message, /₹1,250/);
  assert.match(message, /25 Nov 2026/);
  assert.match(message, /promised to pay/);
  assert.match(message, /Hisabo Store/);
});

test('creates a prefilled WhatsApp URL only when a valid phone is available', () => {
  const url = getWhatsAppReminderUrl('9876543210', 'Please pay ₹500');

  assert.equal(url, 'https://wa.me/919876543210?text=Please%20pay%20%E2%82%B9500');
  assert.equal(getWhatsAppReminderUrl('', 'Reminder'), '');
});

test('creates an SMS composer link with the personalized reminder', () => {
  assert.equal(
    getSMSReminderUrl('9876543210', 'Please pay ₹500'),
    'sms:+919876543210?body=Please%20pay%20%E2%82%B9500'
  );
  assert.equal(getSMSReminderUrl('', 'Reminder'), '');
});
