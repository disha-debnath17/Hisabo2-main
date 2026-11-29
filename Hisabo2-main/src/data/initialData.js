export const initialData = {
  shop: {
    ownerName: "Vijay Sharma",
    shopName: "Sharma Kirana Store",
    mobile: "+91 98765 43210",
    language: "en",
    isSetupComplete: true,
  },
  stats: {
    totalToCollect: 18450,
    customerCount: 24,
    receivedToday: 3200,
    udhaarToday: 2150,
    cashCollected: 3200,
    digitalPayments: 2400,
    expensesCash: 400,
    openingCash: 1000,
    cashCounted: 3600,
  },
  customers: [
    {
      id: "c1",
      name: "Ramesh Patel",
      mobile: "+91 98765 40123",
      balance: 1250,
      promise: {
        id: "p1",
        amount: 500,
        time: "6:00 PM",
        date: "Today, 17 Nov",
        display: "Today, 6:00 PM",
        note: "For groceries • payment promise",
        originalQuote: "I'll bring ₹500 tomorrow evening.",
        recordedAt: "16 Nov, 7:20 PM",
        confirmedByUser: true,
        status: "today"
      },
      transactions: [
        { id: "t1", date: "16 Nov", type: "udhaar", label: "Groceries", note: "Udhaar added", amount: 350 },
        { id: "t2", date: "15 Nov", type: "payment", label: "Cash payment", note: "Payment received", amount: -500 },
        { id: "t3", date: "14 Nov", type: "opening", label: "Opening balance", note: "Balance brought forward", amount: 1400 }
      ]
    },
    {
      id: "c2",
      name: "Meena Joshi",
      mobile: "+91 98765 40124",
      balance: 2700,
      lastPayment: "today",
      promise: {
        id: "p2",
        amount: 1000,
        time: "7:00 PM",
        date: "Today, 17 Nov",
        display: "Today, 7:00 PM",
        note: "Part payment • payment promise",
        status: "today"
      },
      transactions: [
        { id: "t21", date: "Today", type: "payment", label: "UPI payment", note: "Part payment received", amount: -500 },
        { id: "t22", date: "12 Nov", type: "udhaar", label: "Spices & Dal", note: "Monthly items", amount: 1200 }
      ]
    },
    {
      id: "c3",
      name: "Sunita Shah",
      mobile: "+91 98765 84210",
      balance: 800,
      lastEntry: "16 Nov",
      transactions: [
        { id: "t31", date: "16 Nov", type: "udhaar", label: "Oil & Sugar", note: "Udhaar added", amount: 450 },
        { id: "t32", date: "10 Nov", type: "payment", label: "Cash", note: "Paid", amount: -300 }
      ]
    },
    {
      id: "c4",
      name: "Suresh Yadav",
      mobile: "+91 98765 40126",
      balance: 0,
      lastPayment: "today",
      transactions: [
        { id: "t41", date: "Today", type: "payment", label: "Full settlement", note: "Cash received", amount: -450 }
      ]
    },
    {
      id: "c5",
      name: "Asha Verma",
      mobile: "+91 98765 40130",
      balance: 1600,
      promise: {
        id: "p3",
        amount: 600,
        time: "8:00 PM",
        date: "Today, 17 Nov",
        display: "Today, 8:00 PM",
        note: "Weekly khata • payment promise",
        status: "today"
      },
      transactions: [
        { id: "t51", date: "14 Nov", type: "udhaar", label: "Wheat flour", note: "Added", amount: 600 }
      ]
    },
    {
      id: "c6",
      name: "Dev Kumar",
      mobile: "+91 98765 40127",
      balance: 400,
      promise: {
        id: "p4",
        amount: 400,
        display: "Was due 16 Nov • payment",
        status: "overdue",
        overdue: true
      },
      transactions: []
    },
    {
      id: "c7",
      name: "Farida Khan",
      mobile: "+91 98765 40128",
      balance: 650,
      promise: {
        id: "p5",
        amount: 650,
        display: "Was due 15 Nov • payment",
        status: "overdue",
        overdue: true
      },
      transactions: []
    },
    {
      id: "c8",
      name: "Iqbal Ansari",
      mobile: "+91 98765 40129",
      balance: 0,
      pickup: {
        id: "pk1",
        item: "Collect 2 bags of rice",
        time: "18 Nov • 10:00 AM",
        note: "goods reserved"
      },
      transactions: []
    }
  ],
  tasks: [
    {
      id: "task1",
      title: "Call the rice supplier",
      time: "11:00 AM",
      category: "stock follow-up",
      isNextUp: true,
      completed: false,
      date: "today"
    },
    {
      id: "task2",
      title: "Check flour delivery",
      time: "2:00 PM",
      category: "delivery",
      completed: false,
      date: "today"
    },
    {
      id: "task3",
      title: "Count cash before closing",
      time: "9:00 PM",
      category: "daily task",
      completed: false,
      date: "today"
    },
    {
      id: "task4",
      title: "Order cooking oil",
      time: "18 Nov, 9:00 AM",
      category: "from shop memory",
      completed: false,
      date: "tomorrow"
    }
  ],
  aiReviewItems: [
    {
      id: "rev1",
      type: "unclear_amount",
      title: "₹500 or ₹5,000?",
      quote: "Meena paid five...",
      timestamp: "today, 2:14 PM",
      reason: "Shop noise covered the end of the amount. No payment recorded.",
      customer: "Meena Joshi",
      suggestedAmount: 500
    },
    {
      id: "rev2",
      type: "possible_duplicate",
      title: "Ramesh • ₹250 cash",
      quote: "Ramesh paid 250 in cash",
      timestamp: "today, 11:30 AM",
      reason: "Similar entry recorded 10 minutes prior.",
      customer: "Ramesh Patel",
      suggestedAmount: 250
    }
  ],
  offlineWaitingEntries: [
    {
      id: "off1",
      customerName: "Ramesh Patel",
      amount: 500,
      paymentMethod: "Cash",
      savedAt: "Today, 9:41 AM",
      localBalance: 750,
      receiptNumber: "HK-1711-024"
    }
  ]
};
