import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function ClearanceCard({ a }) {
  const [image, setImage] = useState("");
  const isCancellation = ["Admission cancellation", "CANCELLATION"].includes(a.type);

  useEffect(() => {
    let current = true;
    setImage("");
    if (isCancellation && a.verifyToken) {
      QRCode.toDataURL(location.origin + "/verify/" + a.verifyToken, {
        width: 150,
        margin: 1,
      })
        .then((value) => { if (current) setImage(value); })
        .catch(() => {});
    }
    return () => { current = false; };
  }, [isCancellation, a.verifyToken]);

  if (!isCancellation) return null;

  return (
    <section className="slip">
      <h3>Final clearance slip</h3>
      <p>Your approvals are complete. Show this slip at Academy, Room 308.</p>
      {image ? (
        <img className="slip-qr" src={image} alt="Secure QR code for this clearance slip" />
      ) : (
        <div className="qr-fallback">UniSheba QR</div>
      )}
      <b>{a.slipCode || a.id}</b>
      <a className="btn primary" href={"/api/applications/" + encodeURIComponent(a.id) + "/slip/pdf"}>
        Download slip
      </a>
    </section>
  );
}
