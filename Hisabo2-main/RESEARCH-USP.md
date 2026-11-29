# Hisabo2 — Market Research & USP Opportunities
*Researched 2026-11-29 · Sources: okcredit.in, vyaparapp.in, voicekhata.com, aawazai.com, shelflifepro.in, bazaar-iq.com, press coverage of Khatabook*

---

## 1. Competitor landscape

| Product | Scale | Core strength | Voice | AI | Offline | Weakness we can exploit |
|---|---|---|---|---|---|---|
| **OkCredit** | 1 Cr+ downloads, 11 languages, free | Simple udhaar ledger, SMS/WhatsApp reminders, UPI QR auto-reconcile | ❌ | ❌ | ✅ | No voice, no AI, no credit limits, no aging playbook; SMS limits on free tier |
| **Vyapar** | 1.5 Cr+ businesses | GST billing, inventory, POS, accounting, desktop+mobile | ❌ | OCR only | ✅ (offline-first) | Heavy/complex for a kirana counter; desktop is paid; no voice |
| **Khatabook** | Stalled — 2023 layoffs, no funding in ~5 yrs, lending model hit by RBI crackdown | Brand recognition | ❌ | ❌ | ✅ | Effectively coasting; trust gap and an opening for a modern alternative |
| **VoiceKhata** | Early (Android-only, iOS waitlist) | Voice itemised billing + **voice corrections** ("chawal 10 kilo kar do"), 10 voice languages, GST, OCR purchase-bill scan | ✅ | ✅ NLU | ❌ **requires internet** | English-only UI, no offline, no credit limits, no recovery automation |
| **AawazAI** | Early | Voice/chat "AI accountant", due dates by voice, aging-sorted receivables screen, CA workspace | ✅ (5 langs) | ✅ | not stated | **Credit limits explicitly "a conversation, not a system feature"**; follow-up routine is manual advice, not automated |

**Market read:** the big players (OkCredit, Vyapar) have no voice/AI. The voice players (VoiceKhata, AawazAI) are early, online-only, and stop at *recording* — none of them automate *recovery*. Khatabook's stall leaves a trust vacuum. Hisabo2's combination (voice + promises + inventory + WhatsApp + offline queue + desktop web) is already unusual; the gap is that recovery is still manual.

---

## 2. Real pain points (evidence-backed)

1. **₹2–5 lakhs locked in udhaar per store.** Documented case (Tirunelveli, ₹4.5L/month revenue): ₹3.2L outstanding = 71% of one month's revenue, owed by just 47 families, average age **52 days**, some 120+ days. Industry norm: udhaar = 40–90% of monthly revenue. *(shelflifepro.in)*
2. **The problem is invisible until crisis.** No aggregate view, no aging buckets. Small debts (₹200–₹1,200) feel trivial individually. *(shelflifepro.in)*
3. **Social discomfort drives deferral.** Customers are neighbours with 3+ alternative kiranas; asking feels riskier than extending more credit. "Settling next Tuesday" repeats for six Tuesdays. *(shelflifepro.in)*
4. **Customers genuinely don't know their balance.** Monthly WhatsApp statements were the single most effective tool: **₹1.8L (56%) recovered in 30 days**, collection period **52 → 23 days** after 3 months of statements. *(shelflifepro.in case study)*
5. **No credit limits → uncollectable balances.** Recommended rule: ceiling ≈ customer's typical monthly spend, told to the customer, enforced at the counter ("cash today until you pay something down"). *(bazaar-iq.com)*
6. **No settle-by date.** "Baad mein de denge" has no end point. Salaried → first week of month; daily-wage → weekly. *(bazaar-iq.com)*
7. **Family accounts.** Husband/wife/son all buy on one name; nobody knows who took what → disputes. *(bazaar-iq.com)*
8. **Entries written later from memory** after the rush → mistakes, lost slips, disputed balances. Best habit: record at the counter and **say the balance aloud** ("Aapka total ₹4,860 ho gaya"). *(bazaar-iq.com, unilyx.com)*
9. **Typing apps are slower than paper at a busy counter** — "a dozen taps per item" is why billing apps get abandoned. Voice is the fix. *(voicekhata.com)*
10. **Part payments not tied to bills**; round-offs unrecorded; one copy of the diary = lose it, lose the money. *(bazaar-iq.com)*
11. **Working-capital death spiral:** capital locked in udhaar → smaller orders → no bulk pricing → stockouts → customers defect → revenue drops. Recovered capital in the case study funded 35 new SKUs ≈ ₹28,000/month extra revenue. *(shelflifepro.in)*

---

## 3. What Hisabo2 already has (verified in code)

Voice entry (bn/hi/en + local fallback parsing) · promise tracker with due dates · inventory + low-stock alerts · daily sales · WhatsApp reminders + UPI QR pay link · offline queue · customer duplicate matching · Ask Hisaab chat · 3-language UI · desktop-first web · persistent local DB.

**Nobody else combines voice + promises + inventory + offline.** But today Hisabo2 *records* the problem; it doesn't yet *solve* recovery.

---

## 4. Recommended USPs (prioritized)

### Tier 1 — build these; they are the differentiator

**U1. Recovery Command Centre (aging + automated dunning protocol)**
- Aging buckets per customer: 0–30 / 31–60 / 60+ days, total-at-risk, recovery rate trend.
- One-tap **7-day recovery protocol** (proven in the case study): Day 1 polite WhatsApp statement → Day 3 call-list for 60+ → Day 5 offer instalment plan → Day 7 set/pause credit.
- Pre-written **polite scripts in Bengali/Hindi/English** with exact amounts and dates ("₹3,150 across three bills since the 2nd"), never a generic demand.
- *Why it wins:* OkCredit sends bulk reminders but has no aging-driven playbook; AawazAI's routine is manual advice. This turns Hisabo from a ledger into a collection agent.

**U2. Enforced credit limits + settle-by dates (voice-settable)**
- Per-customer ceiling (default suggestion ≈ their monthly spend) and settle-by rhythm (weekly / month-start).
- At the counter, exceeding the limit triggers a calm warning: "Limit ₹5,000, balance ₹5,420 — cash today?" Voice: *"Ramesh ka limit 5000 rakho"*.
- *Why it wins:* AawazAI explicitly does NOT enforce limits; OkCredit/Vyapar don't either. This directly prevents the ₹25,000 uncollectable balance.

**U3. Auto monthly statements on WhatsApp (1st of every month)**
- Itemised PDF/statement + running balance + UPI pay link, sent automatically to every customer with a balance.
- *Why it wins:* the single most effective recovery tool in the research (56% recovered in 30 days). "Accountability through visibility." Hisabo already has the WhatsApp pipeline — this is scheduling + a statement template.

**U4. Promise intelligence (extends the existing promise tracker)**
- Broken-promise streaks per customer → reliability badge (green/amber/red).
- Auto follow-up the day a promise breaks, with an instalment suggestion ("₹1,000 now, rest on the 10th").
- *Why it wins:* Hisabo is the only app that already records promises; closing the loop is a natural moat.

### Tier 2 — strong, cheap extensions of existing code

**U5. Speak-the-balance confirmation (TTS)** — after saving, the app says "Ramesh-er mot baki ₹4,860" aloud. 3-second counter habit, prevents disputes, works for low-literacy users. Browser SpeechSynthesis, zero backend cost.

**U6. Voice corrections & voice queries** — *"chawal 10 kilo kar do"* on the review screen (VoiceKhata has this; we should too), and Ask Hisaab answers spoken aloud: *"Ramesh kitna deta hai?"* → voice reply.

**U7. True offline voice** — market it loudly: VoiceKhata dies without internet; Hisabo's local parser + offline queue already work. Add an explicit "offline — will sync" badge during recording.

**U8. Family/household khata** — sub-members under one customer ("Ramesh — wife, son"), record who took goods by voice. No competitor handles this; it's pain point #7.

### Tier 3 — later / harder

- **U9. Supplier khata (dena/payables)** — OkCredit & VoiceKhata have it; doubles the app's daily usefulness.
- **U10. UPI auto-reconciliation** — OkCredit's killer convenience; needs a payment-webhook partner, so plan as a phase.
- **U11. Cash-only mode & bad-debt write-off** — pause credit for chronic defaulters, close truly lost accounts cleanly.
- **U12. One-tap export/backup (PDF/Excel)** — answers the "lose the diary, lose the money" fear and Khatabook's trust vacuum.

---

## 5. Positioning statement (draft)

> **"The khata that collects for you."** OkCredit records udhaar. Vyapar prints bills. Hisabo hears your voice, remembers every promise, and runs the polite follow-ups that bring your money back — even when the internet doesn't work.

Suggested build order: **U3 → U1 → U2 → U4** (statements first: smallest effort, biggest proven recovery effect; then the command centre, limits, and promise intelligence).