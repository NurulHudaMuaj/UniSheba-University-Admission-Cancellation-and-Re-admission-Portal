import React, { useState } from 'react';
import { Check, FileText, Download } from 'lucide-react';
import { cancelSteps, readSteps } from '../../utils/applicationData.js';
import Head from '../../components/layout/PageHeader.jsx';
import StudentPhotoCard from './StudentPhotoCard.jsx';
import PaymentForm from '../payments/PaymentForm.jsx';
import Officer from '../dashboards/OfficerQueue.jsx';
import ClearanceCard from './ClearanceCard.jsx';
import Verify from '../../pages/Verify.jsx';

export default function Detail({
  a,
  role,
  onBack,
  onUpdate,
  onReject,
  onPayment,
  onChecklist,
  onResubmit,
  notify,
}) {
  const [remark, setRemark] = useState("");
  const [itUuid, setItUuid] = useState("");
  const [itStudentId, setItStudentId] = useState("");
  let steps = a.type === "Re-admission" ? readSteps : cancelSteps;
  const offices =
    a.type === "Re-admission"
      ? ["Accounts", "Dean office", "Registrar", "IT cell"]
      : [
          "Student",
          "Dean office",
          "Hall · Library",
          "Accounts",
          "Registrar",
          "Academy",
          "IT cell",
        ];
  const uiKeys = a.type === "Re-admission"
    ? ["PAYMENT", "DEAN", "COMPLETED"]
    : ["APPLICATION", "FACE_VERIFICATION", "DOCUMENTS", "DEAN", "PAYMENT", "HALL", "LIBRARY", "REGISTRAR", "ACADEMY", "IT", "COMPLETED"];
  const progress = steps.map((title, index) => {
    const key = uiKeys[index];
    const record = a.workflow?.find((step) => step.step_key === key);
    let state = "pending";
    const categories = new Set((a.documents || []).map((document) => document.category));
    if (key === "APPLICATION" && a.app_id) state = "done";
    else if (key === "FACE_VERIFICATION" && ["Live Verification (Front)", "Live Verification (Left)", "Live Verification (Right)"].every((category) => categories.has(category))) state = "done";
    else if (key === "DOCUMENTS" && categories.has("Acknowledgement slip")) state = "done";
    else if (record?.status === "APPROVED" || record?.status === "WAIVED") state = "done";
    else if (record?.status === "REJECTED" || (a.status === "Action required" && record?.step_key === a.currentStepKey)) state = "rejected";
    else if (key === a.currentStepKey || (key === "COMPLETED" && a.status === "Completed")) state = a.status === "Completed" ? "done" : "current";
    if (key === "COMPLETED" && a.status !== "Completed" && a.status !== "Action required") state = "blocked";
    if (a.status === "Action required" && state === "pending") state = "blocked";
    if (!record && key !== "APPLICATION" && key !== "FACE_VERIFICATION" && key !== "DOCUMENTS" && key !== "COMPLETED" && index === a.step - 1) state = "current";
    return { title, key, record, state };
  });
  const expectedFee = Number(a.fee_amount) > 0 ? Number(a.fee_amount) : Number(a.base_fee || 3000) + Number(a.hall_fee || 0) + Number(a.library_fee || 0);
  const clearancePaid = a.type === "Admission cancellation" && ["HALL", "LIBRARY"].includes(a.currentStepKey) && a.paymentRecord?.status === "VERIFIED" && Math.abs(Number(a.paymentRecord.amount) - expectedFee) < 0.01;
  const showPaymentCompleted = a.type === "Admission cancellation"
    && a.paymentCompleted === true
    && ["Hall Officer", "Library Officer", "Registrar"].includes(role);
  const canRequestChanges = a.type !== "Admission cancellation"
    || role === "Dean Officer"
    || (role === "Accounts Verifier" && a.currentStepKey === "PAYMENT");
  const cancellationPdfVisible = a.type === "Admission cancellation"
    && ((role === "Dean Officer" && a.currentStepKey === "DEAN")
      || (role === "Registrar" && a.currentStepKey === "REGISTRAR"));
  const existingReadmissionPdfVisible = a.type !== "Admission cancellation"
    && role === "Dean Officer";
  const canViewOfficerApplicationPdf = cancellationPdfVisible || existingReadmissionPdfVisible;
  return (
    <>
      <button className="back" onClick={onBack}>
        ← Back to applications
      </button>
      <Head
        eyebrow="APPLICATION DETAILS"
        title={a.type}
        sub={
          <>
            {a.id} · Submitted {a.date}
          </>
        }
      />
      <div className="detail-grid">
        <div className="detail-main-column">
          <section className="panel application-summary-panel">
            <h2>Application summary</h2>
            {[
              ["Applicant", a.name || a.student?.name || "Not provided"],
              ["Student ID", a.student_id_card || a.student?.student_id || "Not provided"],
              ["Father's name", a.father_name || a.student?.father_name || "Not provided"],
              ["Mother's name", a.mother_name || a.student?.mother_name || "Not provided"],
              ["Email address", a.student?.email || "Not provided"],
              ["Guardian mobile number", a.guardian_phone || a.student?.guardian_phone || "Not provided"],
              ["Mobile number", a.phone || a.student?.phone || "Not provided"],
              ["Faculty", a.faculty || a.student?.faculty || "Not provided"],
              ["Department", a.department || a.student?.department || "Not provided"],
              ["Session", a.session_name || a.student?.active_session || "Not provided"],
              ["Residential hall", a.hall || a.student?.hall || "Not provided"],
              ["Reason", a.reason],
              ["Application type", a.type],
              ["Application ID", a.id],
              ["Application date", a.date || "Not provided"],
              ["Current status", a.status || "In progress"],
              ...(a.type !== "Admission cancellation" ? [["Application fee", a.base_fee == null ? "৳3,000" : "৳" + Number(a.base_fee).toLocaleString()]] : []),
              ...(a.type !== "Admission cancellation" ? [["Total processing fee", a.fee]] : []),
              ...(showPaymentCompleted ? [["Payment Completed", "Payment Completed"]] : []),
              ...(a.paymentRecord && (role !== "Dean Officer" || a.paymentRecord.status === "VERIFIED") ? [["Payment status", a.paymentRecord.status], ["bKash reference", a.paymentRecord.transaction_ref]] : []),
            ].map(([x, y]) => (
              <div className="info">
                <span>{x}</span>
                <b>{y}</b>
              </div>
            ))}
          </section>
          {role === "Student" &&
            a.status === "Action required" &&
            (a.type === "Re-admission" || (a.type === "Admission cancellation" && a.workflow?.some((step) => step.step_key === "DEAN" && step.status === "REJECTED"))) && (
            <section className="panel">
              <h2>Application returned for changes</h2>
              <p>Edit the information and statements, then resubmit this same application.</p>
              {a.paymentRecord?.status === "VERIFIED" && (
                <p>Your verified payment will be reused. You will not need to pay again.</p>
              )}
              <button className="btn primary full" onClick={() => onResubmit(a)}>
                Edit application & resubmit
              </button>
            </section>
          )}
          {role === "Student" && a.type === "Admission cancellation" &&
            a.workflow?.some((step) => step.step_key === "REGISTRAR" && step.status === "APPROVED") &&
            !a.documents_handed_over_at && (
              <section className="collection-reminder" role="alert">
                <b>IMPORTANT: Your Admission Cancellation application has been approved by the Registrar. Please collect your required documents from the Academic Section in person. Your application will remain pending until the Academic Section confirms that you have collected your documents.</b>
              </section>
            )}
          {(a.documents?.length > 0 || canViewOfficerApplicationPdf) && (
            <section className="panel document-panel">
              <h2>Uploaded documents</h2>
              {canViewOfficerApplicationPdf && (
                <a
                  href={
                    "/api/applications/" +
                    encodeURIComponent(a.id) +
                    "/application.pdf"
                  }
                >
                  <FileText size={15} />
                  <span>
                    <b>{a.type === "Re-admission" ? "Application.pdf" : "Application PDF"}</b>
                    <small>{a.type === "Re-admission" ? "Application.pdf" : `${a.id}-application.pdf`}</small>
                  </span>
                  <Download size={14} />
                </a>
              )}
              {role === "Dean Officer" && a.type === "Re-admission" && a.guardian_text?.trim() && (
                <a
                  href={
                    "/api/applications/" +
                    encodeURIComponent(a.id) +
                    "/guardian-application.pdf"
                  }
                >
                  <FileText size={15} />
                  <span>
                    <b>Guardian Application.pdf</b>
                    <small>Guardian Application.pdf</small>
                  </span>
                  <Download size={14} />
                </a>
              )}
              {(a.documents || []).map((d) => (
                <a key={d.id} href={"/api/documents/" + d.id + "/download"}>
                  <FileText size={15} />
                  <span>
                    <b>{d.category}</b>
                    <small>{d.original_name}</small>
                  </span>
                  <Download size={14} />
                </a>
              ))}
            </section>
          )}
          {role === "Student" && (
            <section className="panel">
              <h2>Application PDF</h2>
              <p>Download the official copy addressed to the Registrar.</p>
              <a
                className="btn secondary full"
                href={
                  "/api/applications/" +
                  encodeURIComponent(a.id) +
                  "/application.pdf"
                }
              >
                <Download size={14} /> Download application
              </a>
            </section>
          )}
          {a.paymentRecord?.status === "VERIFIED" && <section className="panel"><h2>Payment completed</h2><p>Verified by bKash · {a.paymentRecord.transaction_ref} · ৳{Number(a.paymentRecord.amount).toLocaleString()}</p><a className="btn secondary full" href={"/api/applications/" + encodeURIComponent(a.id) + "/payment-receipt.pdf"}><Download size={14} /> Download payment receipt</a></section>}
          {role === "Accounts Verifier" && a.paymentRecord && (
            <section className="panel">
              <h2>Payment receipt</h2>
              <p>
                {a.paymentRecord.bank_name} · {a.paymentRecord.transaction_ref}{" "}
                · ৳{a.paymentRecord.amount}
              </p>
              <a
                className="btn secondary"
                href={
                  "/api/officer/payments/" +
                  encodeURIComponent(a.id) +
                  "/receipt"
                }
              >
                <Download size={14} /> View receipt
              </a>
            </section>
          )}
          {a.currentStepKey === "PAYMENT" && role === "Student" && (
            <PaymentForm a={a} onSubmit={(data) => onPayment(a, data)} />
          )}
          {role === "Academy Officer" && a.currentStepKey === "ACADEMY" && (
            <section className="panel">
              <h2>Academic Section document collection</h2>
              {(a.checklist || []).filter((item) => item.item_name !== "Submitted photographs").map((item) => (
                <label className="checkrow" key={item.id}>
                  <input
                    type="checkbox"
                    checked={!!item.returned}
                    onChange={(e) => onChecklist(a, item.id, e.target.checked)}
                  />
                  {item.item_name}
                </label>
              ))}
              {a.type !== "Admission cancellation" && <a className="btn secondary full" href={"/api/applications/" + encodeURIComponent(a.id) + "/application.pdf"}><Download size={14} /> Download official application PDF</a>}
              <button
                className="btn primary full"
                disabled={(a.checklist || []).some((x) => x.item_name !== "Submitted photographs" && !x.returned)}
                onClick={() => onUpdate(a, "Completed", 8, "Physical documents handed over")}
              >
                Confirm Documents Collected & forward to IT Cell
              </button>
            </section>
          )}
          {a.status === "Completed" && a.type === "Admission cancellation" && (
            <ClearanceCard a={a} />
          )}
          {role === "IT Cell" && a.currentStepKey === "IT" && (
            <section className="panel it-identity-check">
              <h2>Final identity verification</h2>
              <p>Compare the original records, then enter the UUID and Student ID exactly as shown.</p>
              <div className="info"><span>Forwarded UUID</span><b>{a.student?.student_uuid || "Unavailable"}</b></div>
              <div className="info"><span>Student ID on record</span><b>{a.student?.student_id || a.student_id_card || "Unavailable"}</b></div>
              <label>Confirm UUID<input value={itUuid} onChange={(e) => setItUuid(e.target.value)} autoComplete="off" /></label>
              <label>Confirm Student ID<input value={itStudentId} onChange={(e) => setItStudentId(e.target.value)} autoComplete="off" /></label>
              <button className="btn primary full" disabled={!itUuid.trim() || !itStudentId.trim()} onClick={() => onUpdate(a, "Completed", a.step, {studentUuid:itUuid,studentId:itStudentId})}>Verify and complete cancellation</button>
            </section>
          )}
          {role !== "Student" && role !== "Academy Officer" && role !== "IT Cell" && (
            <section className="panel">
              <h3>Review application</h3>
              <textarea
                placeholder="Add a review note (optional)"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
              />
              <button
                className="btn primary full"
                onClick={() =>
                  onUpdate(
                    a,
                    "In progress",
                    Math.min(a.step + 1, steps.length),
                    remark,
                  )
                }
              >
                <Check /> Approve & continue
              </button>
              {canRequestChanges && (
                <button
                  className="btn reject full"
                  disabled={clearancePaid}
                  onClick={() => onReject(a, remark)}
                >
                  {clearancePaid ? "Clearance fee is paid" : "Request changes"}
                </button>
              )}
            </section>
          )}
        </div>
        <aside className="detail-right-column">
          {role === "Student" && <StudentPhotoCard a={a} />}
          <section className="panel application-progress-panel">
            <div className="section-title">
              <div>
                <h2>Application progress</h2>
                <p>Follow your request through each review.</p>
              </div>
              <span className="live">● Live status</span>
            </div>
            <div className="stepper">
              {progress.map((step, i) => (
                <div
                  key={step.key}
                  className={
                    "step " + step.state
                  }
                >
                  <div className="step-rail">
                    <div className="step-circle">
                      {step.state === "done" ? (
                        <Check />
                      ) : step.state === "current" ? (
                        ""
                      ) : step.state === "rejected" ? (
                        "×"
                      ) : (
                        i + 1
                      )}
                    </div>
                    {i < steps.length - 1 && <div className="connector" />}
                  </div>
                  <div>
                    <b>{step.title}</b>
                    <small>
                      {step.state === "done" ? "Completed" : step.state === "current" ? "In review" : step.state === "rejected" ? "Rejected" : step.state === "blocked" ? "Blocked" : "Awaiting"}
                      {step.record?.acted_at ? " · " + new Date(step.record.acted_at).toLocaleString() : ""}
                      {step.record?.remark ? " · " + step.record.remark : ""}
                    </small>
                  </div>
                  {step.state === "current" && (
                    <em>CURRENT</em>
                  )}
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
