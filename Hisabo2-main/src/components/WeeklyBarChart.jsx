import React from 'react';

export default function WeeklyBarChart({
  data = [
    { day: 'Mon', cash: 1200, udhaar: 400 },
    { day: 'Tue', cash: 1800, udhaar: 750 },
    { day: 'Wed', cash: 950,  udhaar: 300 },
    { day: 'Thu', cash: 2100, udhaar: 900 },
    { day: 'Fri', cash: 1600, udhaar: 500 },
    { day: 'Sat', cash: 2400, udhaar: 1100 },
    { day: 'Sun', cash: 2800, udhaar: 350 }
  ]
}) {
  const maxVal = Math.max(...data.map(d => Math.max(d.cash, d.udhaar)), 3000);

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h4 className="card-title">7-day collections vs udhaar</h4>
        <div className="flex items-center gap-3 text-xs font-medium">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'var(--accent)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>Cash</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'var(--danger)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>Udhaar</span>
          </div>
        </div>
      </div>

      <div style={{ position: 'relative' }}>
        <div aria-hidden="true" style={{ position: 'absolute', inset: '0 0 20px 0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
          {[0, 1, 2, 3].map((line) => (
            <div key={line} style={{ borderTop: '1px solid var(--border)', opacity: line === 3 ? 1 : 0.6 }} />
          ))}
        </div>

        <div className="flex items-end justify-between pt-4 gap-2" style={{ height: 160, position: 'relative' }}>
          {data.map((item, idx) => {
            const cashHeight = (item.cash / maxVal) * 100;
            const udhaarHeight = (item.udhaar / maxVal) * 100;

            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1" style={{ height: 128 }}>
                  <div
                    className="rounded-t transition-all duration-300"
                    style={{ height: `${cashHeight}%`, width: 10, backgroundColor: 'var(--accent)' }}
                    title={`Cash: ₹${item.cash.toLocaleString('en-IN')}`}
                  />
                  <div
                    className="rounded-t transition-all duration-300"
                    style={{ height: `${udhaarHeight}%`, width: 10, backgroundColor: 'var(--danger)' }}
                    title={`Udhaar: ₹${item.udhaar.toLocaleString('en-IN')}`}
                  />
                </div>
                <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{item.day}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}