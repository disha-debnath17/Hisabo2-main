import React, { useState } from 'react';
import { Plus, Search, UserPlus, Mic } from 'lucide-react';

export default function CustomerKhataScreen({
  customers = [],
  totalToCollect = 0,
  onSelectCustomer,
  onAddCustomer,
  onOpenShopMemory,
  isEmptyState = false
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');

  if (isEmptyState || customers.length === 0) {
    return (
      <div className="screen-content">
        <div className="page-header">
          <div>
            <h1 className="header-title">Customer khata</h1>
            <p className="screen-subtitle">Your customers and their balances, in one place.</p>
          </div>
        </div>

        <div className="empty-state">
          <div className="empty-state-icon"><UserPlus size={22} /></div>
          <h2>A fresh page for your shop.</h2>
          <p>
            Start with one customer. Add what they owe, or record their first transaction.
            No need to copy the whole notebook — add customers as they visit, with an opening balance if you like.
          </p>
          <div className="empty-state-actions">
            <button className="btn-primary" onClick={onAddCustomer}>
              <Plus size={15} /> Add your first customer
            </button>
            <button className="btn-secondary" onClick={onOpenShopMemory}>
              <Mic size={15} /> Speak a shop memory
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredCustomers = customers.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.mobile && c.mobile.includes(searchTerm));
    if (filter === 'balance') {
      return matchesSearch && c.balance > 0;
    }
    return matchesSearch;
  });

  const withBalanceCount = customers.filter((c) => c.balance > 0).length;

  return (
    <div className="screen-content">
      <div className="page-header">
        <div>
          <h1 className="header-title">Customer khata</h1>
          <p className="screen-subtitle">
            {customers.length} customers · ₹{Number(totalToCollect).toLocaleString('en-IN')} to collect
          </p>
        </div>
        <div className="page-header-actions">
          <button className="btn-secondary" onClick={onOpenShopMemory}>
            <Mic size={15} /> Voice entry
          </button>
          <button className="btn-primary" onClick={onAddCustomer}>
            <Plus size={15} /> Add customer
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search name or mobile"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search customers"
          />
        </div>
        <div className="segmented">
          <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            All ({customers.length})
          </button>
          <button type="button" className={filter === 'balance' ? 'active' : ''} onClick={() => setFilter('balance')}>
            With balance ({withBalanceCount})
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Last activity</th>
              <th className="num">Balance</th>
            </tr>
          </thead>
          <tbody>
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 24 }}>
                  No customers match your search.
                </td>
              </tr>
            ) : (
              filteredCustomers.map((customer) => (
                <tr
                  key={customer.id || customer._id}
                  className="row-link"
                  onClick={() => onSelectCustomer(customer)}
                >
                  <td>
                    <div style={{ fontWeight: 600 }}>{customer.name}</div>
                    {customer.mobile && (
                      <div className="muted" style={{ fontSize: 12 }}>{customer.mobile}</div>
                    )}
                  </td>
                  <td className="muted">
                    {customer.promise
                      ? (customer.promise.amount ? `₹${customer.promise.amount} promised today` : customer.promise.display)
                      : customer.lastPayment ? `Last payment · ${customer.lastPayment}`
                      : customer.lastEntry ? `Last entry · ${customer.lastEntry}`
                      : 'Regular customer'}
                  </td>
                  <td className={`num ${customer.balance > 0 ? 'amount-neg' : 'amount-pos'}`}>
                    ₹{Math.max(0, customer.balance).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
        Udhaar is money customers owe you.
      </p>
    </div>
  );
}