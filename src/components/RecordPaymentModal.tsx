import React, { useEffect, useMemo, useState } from 'react';
import { formatINR } from '../data/initialData';
import type { GstInvoice } from '../types/fleet';

interface RecordPaymentModalProps {
  open: boolean;
  initialInvoiceId?: string;
  invoices: GstInvoice[];
  onClose: () => void;
  onSavePayment: (invoiceId: string, amount: number) => Promise<void> | void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  open,
  initialInvoiceId,
  invoices,
  onClose,
  onSavePayment,
}) => {
  const openInvoices = useMemo(
    () => invoices.filter((i) => i.total - (i.paidAmount || 0) > 0),
    [invoices]
  );

  const [selectedId, setSelectedId] = useState('');
  const [amount, setAmount] = useState('');
  const [isBad, setIsBad] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const target =
      (initialInvoiceId &&
        openInvoices.find((i) => i.id === initialInvoiceId)) ||
      openInvoices[0];
    if (target) {
      setSelectedId(target.id);
      setAmount(String(Math.max(0, target.total - (target.paidAmount || 0))));
    } else {
      setSelectedId('');
      setAmount('');
    }
    setIsBad(false);
  }, [open, initialInvoiceId, openInvoices]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedInvoice = openInvoices.find((i) => i.id === selectedId);
  const balance = selectedInvoice
    ? Math.max(0, selectedInvoice.total - (selectedInvoice.paidAmount || 0))
    : 0;

  const handleSave = async () => {
    const val = parseFloat(amount);
    if (!selectedInvoice || !(val > 0) || val > balance) {
      setIsBad(true);
      return;
    }
    setIsSaving(true);
    try {
      await onSavePayment(selectedInvoice.id, val);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="af-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="af-pm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="af-box">
        <h2 id="af-pm-title">Record payment</h2>

        {openInvoices.length === 0 ? (
          <p className="af-muted" style={{ margin: 0 }}>
            Every invoice is paid in full.
          </p>
        ) : (
          <>
            <div className="af-fld">
              <label htmlFor="af-pm-inv">Invoice</label>
              <select
                id="af-pm-inv"
                value={selectedId}
                onChange={(e) => {
                  const next = openInvoices.find((i) => i.id === e.target.value);
                  setSelectedId(e.target.value);
                  setAmount(
                    next
                      ? String(Math.max(0, next.total - (next.paidAmount || 0)))
                      : ''
                  );
                  setIsBad(false);
                }}
              >
                {openInvoices.map((inv) => {
                  const bal = Math.max(0, inv.total - (inv.paidAmount || 0));
                  return (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} · {inv.customer} · balance {formatINR(bal)}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className={`af-fld ${isBad ? 'bad' : ''}`}>
              <label htmlFor="af-pm-amt">Amount received</label>
              <div className="af-rs">
                <span>₹</span>
                <input
                  id="af-pm-amt"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setIsBad(false);
                  }}
                />
              </div>
              <span className="af-small af-muted">
                Balance due {formatINR(balance)}. Enter less to record a part
                payment.
              </span>
              {isBad && (
                <span className="af-err">
                  Enter an amount up to the balance due.
                </span>
              )}
            </div>
          </>
        )}

        <div
          style={{
            display: 'flex',
            gap: 10,
            justifyContent: 'flex-end',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="af-btn af-btn-light"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </button>
          {openInvoices.length > 0 && (
            <button
              type="button"
              className="af-btn af-btn-dark"
              onClick={() => void handleSave()}
              disabled={isSaving}
            >
              {isSaving ? 'Saving…' : 'Save payment'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
