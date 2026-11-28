import React, { useState } from 'react';
import BkashPaymentModal from './BkashPaymentModal.jsx';

export default function PaymentForm({ a, onSubmit }) {
  const [open, setOpen] = useState(false);
  const savedAmount = Number(a.fee_amount ?? a.feeAmount ?? 0);
  const amount = savedAmount > 0 ? savedAmount : Number(a.base_fee ?? 3000) + Number(a.hall_fee || 0) + Number(a.library_fee || 0);
  return <section className="panel bkash-payment">
    <div className="bkash-payment-heading"><span className="bkash-mark">bKash</span><span className="bkash-demo-label">DEMO CHECKOUT</span></div>
    <h2>Pay application fee</h2>
    <p>Complete the simulated bKash checkout to continue this application.</p>
    <div className="bkash-fee-breakdown">
      <div><span>Application fee</span><b>৳{Number(a.base_fee ?? 3000).toLocaleString()}</b></div>
      {a.type === "Admission cancellation" && <div><span>Hall clearance dues</span><b>৳{Number(a.hall_fee || 0).toLocaleString()}</b></div>}
      {a.type === "Admission cancellation" && <div><span>Library clearance dues</span><b>৳{Number(a.library_fee || 0).toLocaleString()}</b></div>}
    </div>
    <div className="bkash-amount-row"><span>Total payable</span><b>৳{amount.toLocaleString()}</b></div>
    <button className="btn bkash-pay-button" onClick={() => setOpen(true)}><span className="bkash-button-mark">bKash</span>Pay with bKash</button>
    <small className="bkash-secure-note">Development demo only. No real money is transferred.</small>
    {open && <BkashPaymentModal a={a} amount={amount} onClose={() => setOpen(false)} onComplete={onSubmit} />}
  </section>;
}
