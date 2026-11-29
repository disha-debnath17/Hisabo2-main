import React from 'react';
import { Share2 } from 'lucide-react';

export default function PaymentReceipt({
  customerName = 'Sunita Shah',
  phone = '',
  amountPaid = 0,
  remainingBalance = 0,
  shopName = 'Hisabo Kirana',
  onClose
}) {
  const receiptId = `HK-${Date.now().toString().slice(-6)}`;
  const dateStr = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const handleShareWhatsApp = () => {
    const message = `🧾 *${shopName} - Payment Receipt*
--------------------------------
Receipt No: #${receiptId}
Date: ${dateStr}
Customer: ${customerName}
--------------------------------
Amount Paid: ₹${amountPaid}
Remaining Balance: ₹${remainingBalance}
--------------------------------
Thank you for clearing your udhaar! 🙏`;

    const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
    const formattedPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    const url = cleanPhone.length >= 10
      ? `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(url, '_blank');
  };

  return (
    <div className="p-4 rounded-2xl border shadow-sm" style={{ backgroundColor: '#fbf9f4', borderColor: '#e5efe8' }}>
      <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: '#e5efe8' }}>
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-gray-500">PAYMENT RECEIPT</span>
          <h4 className="font-bold text-base" style={{ color: '#1b2e25' }}>{shopName}</h4>
        </div>
        <span className="text-xs text-gray-500">#{receiptId}</span>
      </div>

      <div className="my-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Customer:</span>
          <span className="font-semibold" style={{ color: '#1b2e25' }}>{customerName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Payment Received:</span>
          <span className="font-bold text-base" style={{ color: '#135d47' }}>₹{amountPaid}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Remaining Udhaar:</span>
          <span className="font-semibold" style={{ color: remainingBalance > 0 ? '#e05347' : '#135d47' }}>
            ₹{remainingBalance}
          </span>
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        {onClose && (
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-xl text-sm font-medium border"
            style={{ borderColor: '#e5efe8', color: '#1b2e25' }}
          >
            Done
          </button>
        )}
        <button
          onClick={handleShareWhatsApp}
          className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-1.5 shadow-sm"
          style={{ backgroundColor: '#135d47' }}
        >
          <Share2 size={16} />
          <span>Share WhatsApp</span>
        </button>
      </div>
    </div>
  );
}