import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import Verify from '../../pages/Verify.jsx';

export default function BkashPaymentModal({ a, amount, onClose, onComplete }) {
  const [step, setStep] = useState(1), [number, setNumber] = useState(""), [otp, setOtp] = useState(""), [pin, setPin] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault(); setError("");
    if (step === 1) {
      if (!/^01[3-9]\d{8}$/.test(number)) { setError("Enter a valid 11-digit Bangladesh mobile number."); return; }
      setStep(2); return;
    }
    if (step === 2) {
      if (otp !== "123456") { setError("Demo OTP is incorrect. Use 123456."); return; }
      setStep(3); return;
    }
    if (pin !== "12345") { setError("Demo PIN is incorrect. Use 12345."); return; }
    setBusy(true);
    try { const result = await onComplete({amount, senderNumber:number, otp, pin}); if (result?.stale) { onClose(); return; } onClose(); }
    catch (err) { setError(err.message || "Demo payment could not be completed."); }
    finally { setBusy(false); }
  }
  return <div className="bkash-overlay" onMouseDown={(event) => { if(event.target===event.currentTarget&&!busy)onClose(); }}>
    <section className="bkash-modal" role="dialog" aria-modal="true" aria-labelledby="bkash-title">
      <header className="bkash-modal-header"><div className="bkash-logo" id="bkash-title">bKash</div><div><b>DEMO CHECKOUT</b><small>No real transaction</small></div><button type="button" className="bkash-close" aria-label="Close payment" onClick={onClose} disabled={busy}><X size={20}/></button></header>
      <div className="bkash-merchant"><div><small>Merchant</small><b>UniSheba Student Services</b></div><div className="bkash-invoice"><small>Invoice amount</small><b>৳{amount.toLocaleString()}</b></div></div>
      <div className="bkash-steps"><span className={step>=1?"active":""}>1&nbsp; Number</span><i/><span className={step>=2?"active":""}>2&nbsp; OTP</span><i/><span className={step>=3?"active":""}>3&nbsp; PIN</span></div>
      <form className="bkash-form" onSubmit={submit}>
        {step===1&&<><label>bKash account number<input autoFocus inputMode="numeric" autoComplete="tel" maxLength={11} placeholder="01XXXXXXXXX" value={number} onChange={(e)=>setNumber(e.target.value.replace(/\D/g,"").slice(0,11))}/></label><p className="bkash-hint">Enter any valid Bangladesh mobile number for this demo.</p></>}
        {step===2&&<><label>Verification code / OTP<input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6-digit OTP" value={otp} onChange={(e)=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))}/></label><p className="bkash-hint">Use demo OTP: <b>123456</b></p></>}
        {step===3&&<><label>bKash PIN<input autoFocus type="password" inputMode="numeric" autoComplete="off" maxLength={5} placeholder="•••••" value={pin} onChange={(e)=>setPin(e.target.value.replace(/\D/g,"").slice(0,5))}/></label><p className="bkash-hint">Use demo PIN: <b>12345</b>. It is sent only to this local demo API.</p></>}
        {error&&<div className="bkash-error" role="alert">{error}</div>}
        <div className="bkash-actions">{step>1&&<button type="button" className="bkash-back" onClick={()=>{setError("");setStep(step-1)}} disabled={busy}>Back</button>}<button className="bkash-confirm" disabled={busy||(step===1&&number.length!==11)||(step===2&&otp.length!==6)||(step===3&&pin.length!==5)}>{busy?"Confirming demo payment…":step===1?"Proceed":step===2?"Verify":"Confirm payment"}</button></div>
      </form>
      <footer className="bkash-footer"><ShieldCheck size={15}/>Demo only · No real money is transferred.</footer>
    </section>
  </div>;
}
