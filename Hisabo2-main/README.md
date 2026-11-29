# Hisabo

> **"Your shop's memory. Beyond the khata."**  
> An intelligent Hisabo and voice-driven shop assistant designed specifically for Indian Kirana dukaan owners.

---

## 📱 About The Project

**Hisabo** bridges traditional paper ledger habits with modern voice AI and smart promise tracking. Designed with an **8dp rhythm**, **48dp touch targets**, and multi-language support (English, Hindi, Bengali), it empowers shopkeepers to:

- 🎙️ **Record Shop Memories via Voice**: Speak naturally in Hindi, English, or mixed vernacular (*"Sunita took rice for ₹350. She'll pay ₹500 tomorrow. Remind me to order oil tomorrow morning."*).
- 🧠 **AI Review Centre**: Converts voice notes into multi-action items (Udhaar entries, Payment Promises, and Shop Tasks) without silently creating balance changes.
- 🤝 **Promise Tracker & Gentle Reminders**: Keep track of customer payment commitments with 1-tap friendly WhatsApp/SMS preview templates.
- 💰 **Daily Closing Assistant**: Reconcile daily recorded cash against actual cash drawer counts with automated shortage diagnostics.
- ⚡ **Offline-First Resilience**: Safely records transactions offline and syncs reliably when connectivity is restored.

---

## 🎨 Design System

- **Brand Green**: `#135d47` (Forest Green)
- **Ink Primary**: `#1b2e25` (Dark Slate Text)
- **Soft Mint**: `#e5efe8` (Secondary Action Background)
- **Amber Soft**: `#fef4db` (Advisory / Inferred Note Tint)
- **Red Soft**: `#feeceb` (Overdue / Cash Shortage Alert)
- **Paper**: `#fbf9f4` (Off-White Background Canvas)
- **Typography**: Inter + Noto Sans Devanagari + Noto Sans Bengali

---

## 🛠️ Tech Stack

- **Framework**: React 18
- **Bundler & Dev Server**: Vite 6
- **Icons**: Lucide React
- **Styling**: Pure CSS with Custom Design Tokens & Mobile Simulator
- **Localization**: English, हिन्दी (Hindi), বাংলা (Bengali)

---

## 📋 Features & Screen Flows (26 Screens)

1. **Onboarding & Setup**: Welcome & Language Picker (`en`, `hi`, `bn`), Shop Setup.
2. **Shop Dashboard**: Udhaar totals, daily cash/digital stats, voice assistant CTA, today's promises list, and daily overview chart.
3. **Customer Khata**: Searchable customer ledger, balance filter, transaction history, and zero-state empty khata.
4. **Transactions**: Give udhaar, receive payments, auto-generated payment receipts with share capabilities.
5. **Shop Memory & Speech AI**: Live audio visualizer waveform, speech transcript parsing, multi-record review (Udhaar + Promise + Task), edit suggestions, and AI review centre.
6. **Promise & Follow-up Tracker**: Track due dates (Today, Overdue, Upcoming), reschedule dates, and preview friendly reminders.
7. **Shop Tasks**: Keep track of non-balance to-dos (supplier calls, delivery checks, stock orders).
8. **Daily Closing Assistant**: Reconcile cash drawer, identify cash discrepancies, and view 7-day payment bar charts.
9. **Offline Sync**: Local ledger queue protection and retry sync flow.

## Backend Transaction Read APIs

## Shopkeeper Accounts

Create an account with the shopkeeper's name, phone number, Gmail address, password, and preferred language. Sign in with the phone number and password. Passwords are stored as scrypt hashes; the browser receives a persistent, HttpOnly session cookie. Sign out from the app settings to end that session.

All data APIs require an authenticated session and isolate customers, transactions, promises, tasks, and daily closings by account. The first registered account claims existing unowned database records. Later accounts start with separate shop data.

For local development, run the frontend with `npm run dev` and the backend with `npm start` from `hisaab-kitaab-backend`. Vite prints a network URL for testing on a phone on the same network and proxies `/api` requests to the backend on port `5000`. Start MongoDB before registering or signing in. For deployments that use a separate API origin, set `CLIENT_ORIGIN` in the backend environment to a comma-separated list of the frontend origins.

### `GET /api/transactions?customerId=<customerId>`

Returns that customer's transactions, newest first by `date` (ties are ordered by transaction ID). A valid customer ID with no transactions returns an empty array.

```json
[
  {
    "_id": "665f1a2b3c4d5e6f708192a3",
    "customerId": "665f1a2b3c4d5e6f708192a2",
    "type": "GIVE",
    "amount": 350,
    "paymentMode": "NONE",
    "note": "Groceries",
    "date": "2026-11-24T04:00:00.000Z"
  }
]
```

`type` is `GIVE` or `RECEIVE`; `paymentMode` is `CASH`, `UPI`, or `NONE`; `date` is the transaction timestamp in ISO 8601 format. An invalid customer ID returns HTTP 400 with `{ "error": "<message>" }`.

### `GET /api/transactions/stats`

Returns customer totals and transaction sums for the current Asia/Kolkata business day, from midnight inclusive to the next midnight exclusive. Outstanding dues sum only positive customer balances; negative balances do not reduce another customer's dues.

```json
{
  "totalToCollect": 18450,
  "customerCount": 24,
  "receivedToday": 3200,
  "udhaarToday": 2150
}
```

`receivedToday` is the sum of today's `RECEIVE` amounts; `udhaarToday` is the sum of today's `GIVE` amounts. An empty database returns the same object with all values set to `0`. API errors return HTTP 500 with `{ "error": "<message>" }`.
