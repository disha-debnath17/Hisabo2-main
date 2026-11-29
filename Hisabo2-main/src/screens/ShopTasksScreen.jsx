import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Archive, ArrowLeft, ArrowUpRight, ArrowDownLeft, BarChart2, Pencil, Plus, RefreshCw, ShoppingBasket, TrendingDown, X } from 'lucide-react';
import { api, API_BASE } from '../services/api';

const COPY = {
  en: {
    title: "Today's sales & stock",
    date: 'Sales for',
    dailyReset: 'New day starts at midnight (India time)',
    soldTotal: 'Sales total today',
    bills: 'sales',
    soldItems: 'Items sold today',
    saleDetails: 'Sale details',
    noSales: 'No sales recorded today.',
    stock: 'Stock on hand',
    addItem: 'Add item',
    monthlyStatus: 'Monthly khata',
    monthlyStatusTitle: 'Monthly Khata Summary',
    thisMonthUdhaar: 'This month udhaar',
    totalRecovered: 'Total recovered',
    totalTransactions: 'Total transactions',
    recoveryRate: 'Recovery Rate',
    collected: 'collected',
    totalUdhaar: 'total udhaar',
    backToSales: 'Back to Sales',
    close: 'Close',
    recordSale: 'Record sale',
    low: 'Low stock',
    available: 'Available',
    alertAt: 'Alert at',
    price: 'Price',
    restock: 'Restock',
    edit: 'Edit',
    addProductTitle: 'Add stock item',
    editProductTitle: 'Edit stock settings',
    itemName: 'Item name',
    unit: 'Unit',
    startingStock: 'Starting stock',
    lowThreshold: 'Low-stock alert at',
    unitPrice: 'Selling price per unit',
    saveItem: 'Save item',
    restockTitle: 'Add stock',
    quantityToAdd: 'Quantity to add',
    saveStock: 'Update stock',
    saleTitle: 'Record a sale',
    saleItem: 'Item',
    quantity: 'Quantity',
    unitPriceShort: 'Price / unit',
    lineTotal: 'Line total',
    addRow: 'Add another item',
    payment: 'Payment type',
    cash: 'Cash',
    upi: 'UPI',
    credit: 'Khata / credit',
    customer: 'Customer',
    chooseCustomer: 'Choose a customer',
    total: 'Sale total',
    saveSale: 'Save sale & update stock',
    emptyStock: 'No stock items yet. Add your starting stock to get started.',
    noCustomer: 'Add a customer in Khata before saving a credit sale.',
    loading: 'Loading today’s sales and stock…',
    saving: 'Saving…',
    loadError: 'Could not load sales and stock.',
    retry: 'Try again',
    required: 'Complete each item, quantity, and price.',
    stockError: 'Please enter a valid quantity and price.',
    insufficient: (name) => `Not enough stock for ${name}.`,
    time: 'at',
    paymentLabel: (mode) => ({ CASH: 'Cash', UPI: 'UPI', CREDIT: 'Khata' }[mode] || mode),
    remove: 'Remove',
    units: { g: 'g', kg: 'kg', ml: 'ml', L: 'L', pcs: 'pcs' }
  },
  bn: {
    title: 'আজকের বিক্রি ও স্টক',
    date: 'বিক্রির দিন',
    dailyReset: 'ভারতীয় সময় রাত ১২টায় নতুন দিনের হিসাব শুরু হবে',
    soldTotal: 'আজকের মোট বিক্রি',
    bills: 'টি বিক্রি',
    soldItems: 'আজ যে পণ্য বিক্রি হয়েছে',
    saleDetails: 'বিক্রির বিস্তারিত',
    noSales: 'আজ এখনও কোনো বিক্রি রেকর্ড হয়নি।',
    stock: 'বর্তমান স্টক',
    addItem: 'পণ্য যোগ',
    monthlyStatus: 'মাসের খাতা',
    monthlyStatusTitle: 'চলতি মাসের খাতার হিসাব',
    thisMonthUdhaar: 'চলতি মাসের মোট বাকি (উধার)',
    totalRecovered: 'মোট আদায় (Recovered)',
    totalTransactions: 'মোট এন্ট্রি',
    recoveryRate: 'আদায়ের হার',
    collected: 'আদায়',
    totalUdhaar: 'মোট বাকি',
    backToSales: 'বিক্রির তালিকায় ফিরুন',
    close: 'বন্ধ করুন',
    recordSale: 'বিক্রি লিখুন',
    low: 'স্টক কম',
    available: 'মজুত',
    alertAt: 'সতর্কতার সীমা',
    price: 'দাম',
    restock: 'স্টক যোগ',
    edit: 'সম্পাদনা',
    addProductTitle: 'স্টকের পণ্য যোগ করুন',
    editProductTitle: 'স্টকের সেটিং বদলান',
    itemName: 'পণ্যের নাম',
    unit: 'একক',
    startingStock: 'শুরুর স্টক',
    lowThreshold: 'এই পরিমাণে সতর্ক করুন',
    unitPrice: 'প্রতি এককের বিক্রির দাম',
    saveItem: 'পণ্য সেভ করুন',
    restockTitle: 'স্টক যোগ করুন',
    quantityToAdd: 'যত পরিমাণ যোগ হবে',
    saveStock: 'স্টক আপডেট',
    saleTitle: 'বিক্রি রেকর্ড করুন',
    saleItem: 'পণ্য',
    quantity: 'পরিমাণ',
    unitPriceShort: 'একক দাম',
    lineTotal: 'লাইনের মোট',
    addRow: 'আরও পণ্য যোগ',
    payment: 'পেমেন্টের ধরন',
    cash: 'নগদ',
    upi: 'UPI',
    credit: 'খাতা / বাকি',
    customer: 'কাস্টমার',
    chooseCustomer: 'কাস্টমার বাছুন',
    total: 'মোট বিক্রি',
    saveSale: 'বিক্রি সেভ ও স্টক কমান',
    emptyStock: 'এখনও কোনো পণ্য নেই। শুরু করতে পণ্যের শুরুর স্টক যোগ করুন।',
    noCustomer: 'খাতায় কাস্টমার যোগ করে তারপর বাকির বিক্রি সেভ করুন।',
    loading: 'আজকের বিক্রি ও স্টক লোড হচ্ছে…',
    saving: 'সেভ হচ্ছে…',
    loadError: 'বিক্রি ও স্টক লোড করা যায়নি।',
    retry: 'আবার চেষ্টা করুন',
    required: 'প্রতিটি পণ্য, পরিমাণ ও দাম পূরণ করুন।',
    stockError: 'সঠিক পরিমাণ ও দাম লিখুন।',
    insufficient: (name) => `${name}-এর পর্যাপ্ত স্টক নেই।`,
    time: 'সময়',
    paymentLabel: (mode) => ({ CASH: 'নগদ', UPI: 'UPI', CREDIT: 'খাতা' }[mode] || mode),
    remove: 'সরান',
    units: { g: 'গ্রাম', kg: 'কেজি', ml: 'মিলি', L: 'লিটার', pcs: 'টি' }
  },
  hi: {
    title: 'आज की बिक्री और स्टॉक',
    date: 'बिक्री की तारीख',
    dailyReset: 'भारत के समय अनुसार रात 12 बजे नया दिन शुरू होगा',
    soldTotal: 'आज की कुल बिक्री',
    bills: 'बिक्री',
    soldItems: 'आज बिके सामान',
    saleDetails: 'बिक्री का विवरण',
    noSales: 'आज अभी कोई बिक्री दर्ज नहीं हुई।',
    stock: 'मौजूदा स्टॉक',
    addItem: 'सामान जोड़ें',
    monthlyStatus: 'महीने का खाता',
    monthlyStatusTitle: 'महीने का खाता हिसाब',
    thisMonthUdhaar: 'इस महीने का कुल उधार',
    totalRecovered: 'कुल वसूली (जमा)',
    totalTransactions: 'कुल प्रविष्टियां',
    recoveryRate: 'वसूली दर',
    collected: 'वसूली',
    totalUdhaar: 'कुल उधार',
    backToSales: 'बिक्री पर वापस जाएं',
    close: 'बंद करें',
    recordSale: 'बिक्री दर्ज करें',
    low: 'स्टॉक कम',
    available: 'उपलब्ध',
    alertAt: 'अलर्ट सीमा',
    price: 'कीमत',
    restock: 'स्टॉक जोड़ें',
    edit: 'बदलें',
    addProductTitle: 'स्टॉक का सामान जोड़ें',
    editProductTitle: 'स्टॉक सेटिंग बदलें',
    itemName: 'सामान का नाम',
    unit: 'इकाई',
    startingStock: 'शुरुआती स्टॉक',
    lowThreshold: 'इस मात्रा पर अलर्ट दें',
    unitPrice: 'हर इकाई की बिक्री कीमत',
    saveItem: 'सामान सेव करें',
    restockTitle: 'स्टॉक जोड़ें',
    quantityToAdd: 'जोड़ने की मात्रा',
    saveStock: 'स्टॉक अपडेट करें',
    saleTitle: 'बिक्री दर्ज करें',
    saleItem: 'सामान',
    quantity: 'मात्रा',
    unitPriceShort: 'इकाई कीमत',
    lineTotal: 'लाइन कुल',
    addRow: 'एक और सामान जोड़ें',
    payment: 'भुगतान का प्रकार',
    cash: 'नकद',
    upi: 'UPI',
    credit: 'खाता / उधार',
    customer: 'ग्राहक',
    chooseCustomer: 'ग्राहक चुनें',
    total: 'कुल बिक्री',
    saveSale: 'बिक्री सेव करें और स्टॉक घटाएँ',
    emptyStock: 'अभी कोई सामान नहीं है। शुरू करने के लिए शुरुआती स्टॉक जोड़ें।',
    noCustomer: 'उधार बिक्री सेव करने से पहले खाते में ग्राहक जोड़ें।',
    loading: 'आज की बिक्री और स्टॉक लोड हो रहा है…',
    saving: 'सेव हो रहा है…',
    loadError: 'बिक्री और स्टॉक लोड नहीं हो सका।',
    retry: 'फिर कोशिश करें',
    required: 'हर सामान, मात्रा और कीमत भरें।',
    stockError: 'सही मात्रा और कीमत दर्ज करें।',
    insufficient: (name) => `${name} का स्टॉक पर्याप्त नहीं है।`,
    time: 'समय',
    paymentLabel: (mode) => ({ CASH: 'नकद', UPI: 'UPI', CREDIT: 'खाता' }[mode] || mode),
    remove: 'हटाएँ',
    units: { g: 'ग्राम', kg: 'किलो', ml: 'मिली', L: 'लीटर', pcs: 'पीस' }
  }
};

const unitOptions = ['g', 'kg', 'ml', 'L', 'pcs'];
const newSaleRow = () => ({ inventoryItemId: '', quantity: '1', unitPrice: '' });

function formatCurrency(value) {
  return `₹${(Number(value) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function formatDay(value, lang) {
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  return new Date(value).toLocaleDateString(locale, {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function formatTime(value, lang) {
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  return new Date(value).toLocaleTimeString(locale, {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

function Modal({ title, onClose, wide = false, children }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal${wide ? ' modal-wide' : ''}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="modal-close">
            <X size={17} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export default function ShopTasksScreen({ customers = [], lang = 'en', onBack }) {
  const t = COPY[lang] || COPY.en;
  const [inventory, setInventory] = useState([]);
  const [dailySales, setDailySales] = useState({ date: new Date().toISOString(), totalAmount: 0, sales: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [productForm, setProductForm] = useState(null);
  const [restockTarget, setRestockTarget] = useState(null);
  const [restockQuantity, setRestockQuantity] = useState('');
  const [saleOpen, setSaleOpen] = useState(false);
  const [saleForm, setSaleForm] = useState({
    paymentMode: 'CASH',
    customerId: '',
    items: [newSaleRow()]
  });

  // Full screen view state
  const [showMonthlyView, setShowMonthlyView] = useState(false);
  const [monthlyData, setMonthlyData] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState('');

  const loadRequestRef = useRef(0);

  const loadData = useCallback(async (showLoading = false) => {
    const requestId = ++loadRequestRef.current;
    if (showLoading) setLoading(true);
    try {
      const [nextInventory, nextSales] = await Promise.all([
        api.getInventory(),
        api.getTodaySales()
      ]);
      if (requestId !== loadRequestRef.current) return;
      setInventory(Array.isArray(nextInventory) ? nextInventory : []);
      setDailySales({
        date: nextSales.date || new Date().toISOString(),
        totalAmount: Number(nextSales.totalAmount) || 0,
        sales: Array.isArray(nextSales.sales) ? nextSales.sales : []
      });
      setLoadError('');
    } catch (error) {
      if (requestId === loadRequestRef.current) {
        console.error('Failed to load daily sales and inventory:', error);
        setLoadError(error.message || t.loadError);
      }
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, [t.loadError]);

  useEffect(() => {
    loadData(true);
    const intervalId = window.setInterval(() => loadData(false), 60 * 1000);
    return () => {
      window.clearInterval(intervalId);
      loadRequestRef.current += 1;
    };
  }, [loadData]);

  const openMonthlyStatus = async () => {
    setShowMonthlyView(true);
    setLoadingStats(true);
    setStatsError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/stats/monthly`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      const json = await res.json();
      if (json && json.success) {
        setMonthlyData(json.data);
      } else {
        setStatsError(json?.error || t.loadError);
      }
    } catch (err) {
      console.error('Error fetching monthly stats:', err);
      setStatsError(err.message || t.loadError);
    } finally {
      setLoadingStats(false);
    }
  };

  const soldByItem = useMemo(() => {
    const totals = new Map();
    dailySales.sales.forEach((sale) => {
      (sale.items || []).forEach((item) => {
        const key = `${String(item.name || '').trim().toLowerCase()}-${item.unit}`;
        const entry = totals.get(key) || { name: item.name, unit: item.unit, quantity: 0, amount: 0 };
        entry.quantity += Number(item.quantity) || 0;
        entry.amount += Number(item.amount) || 0;
        totals.set(key, entry);
      });
    });
    return [...totals.values()];
  }, [dailySales.sales]);

  const saleTotal = saleForm.items.reduce((total, row) => {
    const quantity = Number(row.quantity);
    const price = Number(row.unitPrice);
    return total + (quantity > 0 && price > 0 ? Math.round(quantity * price * 100) / 100 : 0);
  }, 0);

  const openNewProduct = () => {
    setFormError('');
    setProductForm({
      name: '',
      unit: 'kg',
      stockQuantity: '',
      lowStockThreshold: '',
      unitPrice: ''
    });
  };

  const openEditProduct = (item) => {
    setFormError('');
    setProductForm({
      id: item._id,
      name: item.name,
      unit: item.unit,
      lowStockThreshold: String(item.lowStockThreshold),
      unitPrice: String(item.unitPrice)
    });
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError('');
    try {
      if (productForm.id) {
        await api.updateInventoryItem(productForm.id, {
          lowStockThreshold: Number(productForm.lowStockThreshold),
          unitPrice: Number(productForm.unitPrice)
        });
      } else {
        await api.addInventoryItem({
          name: productForm.name.trim(),
          unit: productForm.unit,
          stockQuantity: Number(productForm.stockQuantity),
          lowStockThreshold: Number(productForm.lowStockThreshold),
          unitPrice: Number(productForm.unitPrice)
        });
      }
      setProductForm(null);
      await loadData();
    } catch (error) {
      setFormError(error.message || t.loadError);
    } finally {
      setSaving(false);
    }
  };

  const saveRestock = async (event) => {
    event.preventDefault();
    if (saving) return;
    const quantity = Number(restockQuantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setFormError(t.stockError);
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await api.restockInventoryItem(restockTarget._id, quantity);
      setRestockTarget(null);
      setRestockQuantity('');
      await loadData();
    } catch (error) {
      setFormError(error.message || t.loadError);
    } finally {
      setSaving(false);
    }
  };

  const changeSaleRow = (index, key, value) => {
    setSaleForm((current) => ({
      ...current,
      items: current.items.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        if (key === 'inventoryItemId') {
          const item = inventory.find((entry) => entry._id === value);
          return { ...row, inventoryItemId: value, unitPrice: item ? String(item.unitPrice) : '' };
        }
        return { ...row, [key]: value };
      })
    }));
  };

  const saveSale = async (event) => {
    event.preventDefault();
    if (saving) return;
    const rows = saleForm.items.filter((row) => row.inventoryItemId);
    if (!rows.length || rows.length !== saleForm.items.length) {
      setFormError(t.required);
      return;
    }
    if (rows.some((row) => !Number.isFinite(Number(row.quantity)) || Number(row.quantity) <= 0 ||
      !Number.isFinite(Number(row.unitPrice)) || Number(row.unitPrice) <= 0)) {
      setFormError(t.stockError);
      return;
    }
    if (saleForm.paymentMode === 'CREDIT' && !saleForm.customerId) {
      setFormError(t.noCustomer);
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      await api.createSale({
        items: rows.map((row) => ({
          inventoryItemId: row.inventoryItemId,
          quantity: Number(row.quantity),
          unitPrice: Number(row.unitPrice)
        })),
        paymentMode: saleForm.paymentMode,
        customerId: saleForm.paymentMode === 'CREDIT' ? saleForm.customerId : undefined
      });
      setSaleOpen(false);
      setSaleForm({ paymentMode: 'CASH', customerId: '', items: [newSaleRow()] });
      await loadData();
    } catch (error) {
      console.error('Failed to save sale:', error);
      setFormError(error.message || t.loadError);
    } finally {
      setSaving(false);
    }
  };

  // -------------------------------------------------------------
  // Full Screen Monthly Khata Summary View
  // -------------------------------------------------------------
  if (showMonthlyView) {
    const sales = Number(monthlyData?.totalSales || 0);
    const received = Number(monthlyData?.totalReceived || 0);
    const rate = sales > 0 ? Math.min(100, Math.round((received / sales) * 100)) : 0;

    return (
      <div className="screen-content">
        <div className="page-header">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShowMonthlyView(false)}
              aria-label={t.backToSales}
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <h1 className="header-title">{t.monthlyStatusTitle}</h1>
              <p className="screen-subtitle">
                {new Date().toLocaleDateString(lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>
          <div className="page-header-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowMonthlyView(false)}>
              {t.backToSales}
            </button>
          </div>
        </div>

        {loadingStats ? (
          <div role="status" className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
            {t.loading}
          </div>
        ) : statsError ? (
          <div role="alert" className="notice error">{statsError}</div>
        ) : (
          <div className="stat-grid">
            <div className="stat-card featured">
              <div className="stat-top">
                <span className="stat-label">{t.recoveryRate}</span>
                <span className="icon-chip green"><BarChart2 size={16} /></span>
              </div>
              <div className="stat-value">{rate}%</div>
              <div className="meter" style={{ marginTop: 8 }}>
                <div className="meter-fill" style={{ width: `${rate}%` }} />
              </div>
              <div className="stat-hint">
                {formatCurrency(received)} {t.collected} · {formatCurrency(sales)} {t.totalUdhaar}
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">{t.thisMonthUdhaar}</span>
                <span className="icon-chip red"><ArrowUpRight size={16} /></span>
              </div>
              <div className="stat-value">{formatCurrency(monthlyData?.totalSales || 0)}</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">{t.totalRecovered}</span>
                <span className="icon-chip green"><ArrowDownLeft size={16} /></span>
              </div>
              <div className="stat-value positive">{formatCurrency(monthlyData?.totalReceived || 0)}</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">{t.totalTransactions}</span>
                <span className="icon-chip info"><Archive size={16} /></span>
              </div>
              <div className="stat-value">{monthlyData?.totalTransactions || 0}</div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // Regular Sales & Stock View
  // -------------------------------------------------------------
  return (
    <div className="screen-content sales-screen">
      <div className="page-header">
        <div className="flex items-center gap-3">
          {onBack && (
            <button onClick={onBack} className="icon-btn" type="button" aria-label="Back to home">
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <h1 className="header-title">{t.title}</h1>
            <p className="screen-subtitle">{t.date} {formatDay(dailySales.date, lang)} · {t.dailyReset}</p>
          </div>
        </div>
        <div className="page-header-actions">
          <button type="button" className="icon-btn" aria-label={t.retry} title={t.retry} onClick={() => loadData(true)}>
            <RefreshCw size={15} />
          </button>
          <button type="button" className="btn-secondary" onClick={openMonthlyStatus}>
            <BarChart2 size={15} /> {t.monthlyStatus}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setFormError('');
              setSaleForm({ paymentMode: 'CASH', customerId: '', items: [newSaleRow()] });
              setSaleOpen(true);
            }}
          >
            <ShoppingBasket size={15} /> {t.recordSale}
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card featured">
          <div className="stat-top">
            <span className="stat-label">{t.soldTotal}</span>
            <span className="icon-chip green"><ShoppingBasket size={16} /></span>
          </div>
          <div className="stat-value">{formatCurrency(dailySales.totalAmount)}</div>
          <div className="stat-hint">{dailySales.sales.length} {t.bills}</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">{t.soldItems}</span>
            <span className="icon-chip info"><Archive size={16} /></span>
          </div>
          <div className="stat-value">{soldByItem.length}</div>
          <div className="stat-hint">{t.saleDetails}</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">{t.low}</span>
            <span className="icon-chip amber"><TrendingDown size={16} /></span>
          </div>
          <div className="stat-value">
            {inventory.filter((item) => Number(item.stockQuantity) <= Number(item.lowStockThreshold)).length}
          </div>
          <div className="stat-hint">{t.stock}</div>
        </div>
      </div>

      {loading && inventory.length === 0 && dailySales.sales.length === 0 ? (
        <div role="status" className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
          {t.loading}
        </div>
      ) : loadError ? (
        <div role="alert" className="notice error">
          <AlertCircle size={16} />
          <span style={{ flex: 1 }}>{loadError}</span>
          <button type="button" className="btn-secondary" onClick={() => loadData(true)}>{t.retry}</button>
        </div>
      ) : (
        <div className="sales-grid">
          <div className="card home-main-card">
            <div className="card-header">
              <span className="card-title">{t.saleDetails}</span>
              <span className="badge">{dailySales.sales.length} {t.bills}</span>
            </div>
            {dailySales.sales.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t.time}</th>
                      <th>{t.saleItem}</th>
                      <th>{t.payment}</th>
                      <th>{t.customer}</th>
                      <th className="num">{t.total}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailySales.sales.map((sale) => (
                      <tr key={sale._id}>
                        <td className="muted" style={{ whiteSpace: 'nowrap' }}>{formatTime(sale.date, lang)}</td>
                        <td>
                          {(sale.items || []).map((item, index) => (
                            <div key={`${sale._id}-${index}`} style={{ fontSize: 13 }}>
                              <span style={{ fontWeight: 550 }}>{item.name}</span>
                              <span className="muted" style={{ fontSize: 12 }}>
                                {' · '}{item.quantity} {t.units[item.unit] || item.unit}
                                {item.unitPrice === null || item.unitPrice === undefined ? '' : ` × ${formatCurrency(item.unitPrice)}`}
                              </span>
                            </div>
                          ))}
                        </td>
                        <td>
                          <span className={`badge ${sale.paymentMode === 'CREDIT' ? 'amber' : 'green'}`}>
                            {t.paymentLabel(sale.paymentMode)}
                          </span>
                        </td>
                        <td className="muted">{sale.customerName || '—'}</td>
                        <td className="num amount-pos">{formatCurrency(sale.totalAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="card-body" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{t.noSales}</div>
            )}
          </div>

          <div className="sales-side">
            <div className="card home-main-card">
              <div className="card-header">
                <span className="card-title">{t.soldItems}</span>
              </div>
              {soldByItem.length ? (
                <div className="card-body list-body">
                  {soldByItem.map((item, index) => (
                    <div key={`${item.name}-${item.unit}-${index}`} className="list-row">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{item.name}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {item.quantity.toLocaleString(lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN')} {t.units[item.unit] || item.unit}
                        </div>
                      </div>
                      <strong className="amount-pos" style={{ fontSize: 13 }}>{formatCurrency(item.amount)}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="card-body" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{t.noSales}</div>
              )}
            </div>

            <div className="card home-main-card">
              <div className="card-header">
                <span className="card-title">{t.stock}</span>
                <button type="button" className="btn-link" onClick={openNewProduct}>
                  <Plus size={13} style={{ verticalAlign: '-2px' }} /> {t.addItem}
                </button>
              </div>
              {inventory.length ? (
                <div className="card-body list-body">
                  {inventory.map((item) => {
                    const low = Number(item.stockQuantity) <= Number(item.lowStockThreshold);
                    return (
                      <div key={item._id} className="list-row" style={{ alignItems: 'flex-start' }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="flex items-center gap-2">
                            <span style={{ fontSize: 13, fontWeight: 600 }}>{item.name}</span>
                            {low && <span className="badge amber">{t.low}</span>}
                          </div>
                          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                            {t.available}: <strong style={{ color: low ? 'var(--warning)' : 'var(--text)' }}>
                              {Number(item.stockQuantity).toLocaleString('en-IN')} {t.units[item.unit] || item.unit}
                            </strong>
                            {' · '}{t.price}: {formatCurrency(item.unitPrice)}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            className="icon-btn"
                            title={t.restock}
                            aria-label={`${t.restock}: ${item.name}`}
                            onClick={() => {
                              setFormError('');
                              setRestockTarget(item);
                              setRestockQuantity('');
                            }}
                          >
                            <Plus size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title={t.edit}
                            aria-label={`${t.edit}: ${item.name}`}
                            onClick={() => openEditProduct(item)}
                          >
                            <Pencil size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="card-body">
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10 }}>{t.emptyStock}</p>
                  <button type="button" className="btn-secondary" onClick={openNewProduct}>
                    <Plus size={14} /> {t.addItem}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {productForm && (
        <Modal title={productForm.id ? t.editProductTitle : t.addProductTitle} onClose={() => {
          if (!saving) {
            setProductForm(null);
            setFormError('');
          }
        }}>
          <form onSubmit={saveProduct} className="form-row">
            {!productForm.id && (
              <>
                <Field label={t.itemName}>
                  <input className="input" value={productForm.name} maxLength={100} required onChange={(event) => setProductForm((current) => ({ ...current, name: event.target.value }))} />
                </Field>
                <Field label={t.unit}>
                  <select className="select" value={productForm.unit} onChange={(event) => setProductForm((current) => ({ ...current, unit: event.target.value }))}>
                    {unitOptions.map((unit) => <option key={unit} value={unit}>{t.units[unit]}</option>)}
                  </select>
                </Field>
                <Field label={t.startingStock}>
                  <input className="input" type="number" min="0" step="0.001" value={productForm.stockQuantity} required onChange={(event) => setProductForm((current) => ({ ...current, stockQuantity: event.target.value }))} />
                </Field>
              </>
            )}
            <Field label={`${t.lowThreshold} (${productForm.unit ? t.units[productForm.unit] : ''})`}>
              <input className="input" type="number" min="0" step="0.001" value={productForm.lowStockThreshold} required onChange={(event) => setProductForm((current) => ({ ...current, lowStockThreshold: event.target.value }))} />
            </Field>
            <Field label={`${t.unitPrice} (₹)`}>
              <input className="input" type="number" min="0.01" step="0.01" value={productForm.unitPrice} required onChange={(event) => setProductForm((current) => ({ ...current, unitPrice: event.target.value }))} />
            </Field>
            {formError && <p role="alert" className="notice error">{formError}</p>}
            <button type="submit" disabled={saving} className="btn-primary">{saving ? t.saving : t.saveItem}</button>
          </form>
        </Modal>
      )}

      {restockTarget && (
        <Modal title={`${t.restockTitle}: ${restockTarget.name}`} onClose={() => {
          if (!saving) {
            setRestockTarget(null);
            setFormError('');
          }
        }}>
          <form onSubmit={saveRestock} className="form-row">
            <Field label={`${t.quantityToAdd} (${t.units[restockTarget.unit] || restockTarget.unit})`}>
              <input className="input" type="number" min="0.001" step="0.001" value={restockQuantity} required onChange={(event) => setRestockQuantity(event.target.value)} />
            </Field>
            {formError && <p role="alert" className="notice error">{formError}</p>}
            <button type="submit" disabled={saving} className="btn-primary">{saving ? t.saving : t.saveStock}</button>
          </form>
        </Modal>
      )}

      {saleOpen && (
        <Modal wide title={t.saleTitle} onClose={() => {
          if (!saving) {
            setSaleOpen(false);
            setFormError('');
          }
        }}>
          <form onSubmit={saveSale} className="form-row">
            {saleForm.items.map((row, index) => {
              const selectedItem = inventory.find((item) => item._id === row.inventoryItemId);
              const amount = Number(row.quantity) > 0 && Number(row.unitPrice) > 0
                ? Math.round(Number(row.quantity) * Number(row.unitPrice) * 100) / 100
                : 0;
              return (
                <div key={index} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', background: 'var(--surface-subtle)' }}>
                  <Field label={t.saleItem}>
                    <select className="select" value={row.inventoryItemId} required onChange={(event) => changeSaleRow(index, 'inventoryItemId', event.target.value)}>
                      <option value="">{t.saleItem}</option>
                      {inventory.map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.name} · {Number(item.stockQuantity)} {t.units[item.unit] || item.unit}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '8px', marginTop: '10px' }}>
                    <Field label={`${t.quantity}${selectedItem ? ` (${t.units[selectedItem.unit] || selectedItem.unit})` : ''}`}>
                      <input className="input" type="number" min="0.001" step="0.001" value={row.quantity} required onChange={(event) => changeSaleRow(index, 'quantity', event.target.value)} />
                    </Field>
                    <Field label={`${t.unitPriceShort} (₹)`}>
                      <input className="input" type="number" min="0.01" step="0.01" value={row.unitPrice} required onChange={(event) => changeSaleRow(index, 'unitPrice', event.target.value)} />
                    </Field>
                  </div>
                  <div style={{ marginTop: '9px', textAlign: 'right', fontSize: '12px', color: 'var(--color-ink-muted)' }}>
                    {t.lineTotal}: <strong style={{ color: 'var(--color-brand)' }}>{formatCurrency(amount)}</strong>
                  </div>
                  {saleForm.items.length > 1 && (
                    <button type="button" onClick={() => setSaleForm((current) => ({
                      ...current,
                      items: current.items.filter((_, rowIndex) => rowIndex !== index)
                    }))} style={{ marginTop: '5px', minHeight: '40px', padding: '6px 4px', border: 0, color: 'var(--color-red-text)', background: 'transparent', fontSize: '12px', fontWeight: 700 }}>
                      <X size={13} /> {t.remove}
                    </button>
                  )}
                </div>
              );
            })}
            <button type="button" className="btn-secondary" disabled={!inventory.length} onClick={() => setSaleForm((current) => ({ ...current, items: [...current.items, newSaleRow()] }))}>
              <Plus size={14} /> {t.addRow}
            </button>
            <Field label={t.payment}>
              <select className="select" value={saleForm.paymentMode} onChange={(event) => setSaleForm((current) => ({ ...current, paymentMode: event.target.value, customerId: '' }))}>
                <option value="CASH">{t.cash}</option>
                <option value="UPI">{t.upi}</option>
                <option value="CREDIT">{t.credit}</option>
              </select>
            </Field>
            {saleForm.paymentMode === 'CREDIT' && (
              <Field label={t.customer}>
                <select className="select" value={saleForm.customerId} required onChange={(event) => setSaleForm((current) => ({ ...current, customerId: event.target.value }))}>
                  <option value="">{t.chooseCustomer}</option>
                  {customers.map((customer) => (
                    <option key={customer._id} value={customer._id}>{customer.name} · {customer.phone || '—'}</option>
                  ))}
                </select>
              </Field>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid var(--color-border)', fontSize: '14px', fontWeight: 800 }}>
              <span>{t.total}</span>
              <span style={{ color: 'var(--color-brand)' }}>{formatCurrency(saleTotal)}</span>
            </div>
            {formError && <p role="alert" className="notice error">{formError}</p>}
            {saleForm.paymentMode === 'CREDIT' && customers.length === 0 && (
              <p style={{ color: 'var(--color-amber-text)', fontSize: '12px' }}>{t.noCustomer}</p>
            )}
            <button type="submit" disabled={saving || !inventory.length || (saleForm.paymentMode === 'CREDIT' && !customers.length)} className="btn-primary">
              {saving ? t.saving : t.saveSale}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}