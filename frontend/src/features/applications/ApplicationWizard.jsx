import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, FileText, ShieldCheck, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../services/api.js';
import { livePhotoAngles, defaultCancellationStatement, defaultReadmissionStatement, defaultReadmissionGuardianStatement } from '../../utils/applicationData.js';
import Head from '../../components/layout/PageHeader.jsx';
import LivePhotoCapture from './LivePhotoCapture.jsx';

export default function Wizard({
  account,
  existingApplication,
  stage,
  setStage,
  mode,
  setMode,
  reason,
  setReason,
  submit,
}) {
  const [windowState, setWindowState] = useState(null),
    [formError, setFormError] = useState(""),
    [facePhotos, setFacePhotos] = useState({
      FACE_FRONT: null,
      FACE_LEFT: null,
      FACE_RIGHT: null,
    });
  useEffect(() => {
    api("/api/readmission-window")
      .then(setWindowState)
      .catch(() => setWindowState({ isOpen: false, unavailable: true }));
  }, []);
  const [form, F] = useState({
      name: existingApplication?.student?.name || existingApplication?.name || account.name || "",
      roll: existingApplication?.roll || account.roll || account.roll_no || "",
      studentId: existingApplication?.student_id_card || existingApplication?.student?.student_id || account.student_id || "",
      fatherName: existingApplication?.father_name || account.father_name || "",
      motherName: existingApplication?.mother_name || account.mother_name || "",
      session: existingApplication?.session_name || account.active_session || "",
      faculty: existingApplication?.faculty || account.faculty || "",
      department: existingApplication?.department || account.department || "",
      hall: existingApplication?.hall || account.hall || "",
      mobile: existingApplication?.phone || account.phone || "",
      email: existingApplication?.student?.email || account.email || "",
      applicationText:
        existingApplication?.application_text ||
        (mode === "Admission cancellation"
          ? defaultCancellationStatement({
              name: account.name,
              studentId: account.student_id,
              session: account.active_session,
              department: account.department,
              faculty: account.faculty,
            })
          : defaultReadmissionStatement({
              name: account.name,
              studentId: account.student_id,
              session: account.active_session,
              department: account.department,
              faculty: account.faculty,
              reason,
            })),
      guardianText:
        existingApplication?.guardian_text ||
        (mode === "Re-admission"
          ? defaultReadmissionGuardianStatement({
              name: account.name,
              studentId: account.student_id,
              session: account.active_session,
              department: account.department,
              faculty: account.faculty,
              reason,
              guardianPhone: account.guardian_phone,
            })
          : ""),
    }),
    [files, SetFiles] = useState({});
  let fields = [
    "name",
    "roll",
    "studentId",
    "session",
    "faculty",
    "department",
    "hall",
    "mobile",
    "email",
  ].filter((key) => key !== "roll" || !["Admission cancellation", "Re-admission"].includes(mode));
  const label = {
    name: "Student name",
    roll: "Admission roll",
    studentId: "Student ID",
    session: "Session",
    faculty: "Faculty",
    department: "Department",
    hall: "Hall",
    mobile: "Mobile number",
    email: "Email address",
  };
  const reasonDocuments = reason === "Financial hardship"
    ? []
    : reason === "Own illness"
      ? ["Medical certificate", "Prescription"]
      : ["Exam admit card", "Controller of Examinations failure letter"];
  const optionalDocumentFields =
    mode === "Re-admission" && reason === "Financial hardship"
      ? ["Certified financial hardship certificate"]
      : [];
  const documentFields = mode === "Admission cancellation"
    ? ["Acknowledgement slip"]
    : ["Acknowledgement slip", ...reasonDocuments];
  const retainedDocumentCategories = new Set(
    (existingApplication?.documents || []).map((document) => document.category),
  );
  const retainedFaceDocuments = livePhotoAngles.map((angle) => ({
    ...angle,
    document: (existingApplication?.documents || []).find(
      (document) => document.category === angle.category,
    ),
  }));
  const hasRetainedFacePhotos =
    !!existingApplication && retainedFaceDocuments.every((photo) => photo.document);
  const verifiedPaymentMatches =
    existingApplication?.paymentRecord?.status === "VERIFIED" &&
    Math.abs(
      Number(existingApplication.paymentRecord.amount) -
        Number(existingApplication.fee_amount || existingApplication.base_fee || 3000),
    ) < 0.01;
  function go() {
    const missingDocuments = documentFields.some(
        (x) => !files[x] && !retainedDocumentCategories.has(x),
      ),
      missingAngles = mode === "Admission cancellation" && livePhotoAngles.some(
        (angle) => !facePhotos[angle.key] && !retainedDocumentCategories.has(angle.category),
      ),
      missingStudentDetails = !form.name.trim() || !form.studentId.trim();
    if (stage === 2 && missingStudentDetails) {
      setFormError("Student name or Student ID is missing from your profile. Contact the administrator to update your student profile.");
      return;
    }
    if (stage === 2 && mode === "Admission cancellation" && !form.applicationText.trim()) {
      setFormError("Add a detailed explanation for the cancellation request.");
      return;
    }
    if (stage === 2 && mode === "Re-admission" && (!form.applicationText.trim() || !form.guardianText.trim())) {
      setFormError("Complete both the student and guardian application statements.");
      return;
    }
    if (stage === 3 && (missingDocuments || missingAngles)) {
      setFormError(
        missingAngles
          ? "Capture the front, left, and right face angles before continuing."
          : "Upload every required document before continuing.",
      );
      return;
    }
    setFormError("");
    if (stage < 4) {
      setStage(stage + 1);
      return;
    }
    if (missingStudentDetails) {
      setStage(2);
      setFormError("Student name or Student ID is missing from your profile. Contact the administrator to update your student profile.");
      return;
    }
    if (missingDocuments || missingAngles) {
      setStage(3);
      setFormError(
        missingAngles
          ? "Capture all three face angles before submitting."
          : "Upload every required document before submitting.",
      );
      return;
    }
    submit({
      type: mode,
      status: "In progress",
      step: 1,
      date: new Date().toLocaleDateString(),
      resubmissionAppId: existingApplication?.id,
      ...form,
      reason,
      fee:
        mode === "Admission cancellation" ? "Calculated from saved Hall/Library dues" : "৳3,000",
      files,
      facePhotos,
    });
  }
  return (
    <>
      <Head title="Start an application" />
      <div className="wizard-grid">
        <section className="panel wizard">
          <div className="wizard-head">
            <div>
              <h2>
                {
                  [
                    "Choose a request",
                    "Your details",
                    "Supporting documents",
                    "Review & submit",
                  ][stage - 1]
                }
              </h2>
            </div>
          </div>
          <div className="bar">
            <i style={{ width: stage * 25 + "%" }} />
          </div>
          {stage === 1 && (
            <div className="choices">
              {["Admission cancellation", "Re-admission"].map((x) => (
                <button
                  className={"choice " + (mode === x ? "chosen" : "")}
                  disabled={
                    x === "Re-admission" &&
                    windowState !== null &&
                    !windowState.isOpen
                  }
                  onClick={() => {
                    setMode(x);
                    F((previous) => ({
                      ...previous,
                      applicationText:
                        x === "Admission cancellation"
                          ? mode === x
                            ? previous.applicationText
                            : defaultCancellationStatement(previous)
                          : mode === x
                            ? previous.applicationText
                            : defaultReadmissionStatement({
                              name: previous.name,
                              studentId: previous.studentId,
                              session: previous.session,
                              department: previous.department,
                              faculty: previous.faculty,
                              reason: "Financial hardship",
                            }),
                      guardianText:
                        x === "Re-admission"
                          ? mode === x
                            ? previous.guardianText
                            : defaultReadmissionGuardianStatement({
                              name: previous.name,
                              studentId: previous.studentId,
                              session: previous.session,
                              department: previous.department,
                              faculty: previous.faculty,
                              reason: "Financial hardship",
                              guardianPhone: account.guardian_phone,
                            })
                          : "",
                    }));
                    setReason(
                      x === "Re-admission"
                        ? "Financial hardship"
                        : "Personal circumstances",
                    );
                  }}
                >
                  <FileText />
                  <span>
                    <b>{x}</b>
                    <small>
                      {x.startsWith("Admission")
                        ? "Withdraw from your current programme and request original documents."
                        : "Request to resume your studies after a break in enrollment."}
                    </small>
                    <em>
                      Fee ৳3,000 ·{" "}
                      {x.startsWith("Admission")
                        ? "11 stages"
                        : "Fixed fee: ৳3,000"}
                    </em>
                  </span>
                  <i />
                </button>
              ))}
            </div>
          )}
          {stage === 2 && (
            <div className="formgrid">
              {formError && (
                <div className="wizard-error wide">{formError}</div>
              )}
              {fields.filter((k) => ["name", "studentId"].includes(k)).map((k) => (
                <label key={k}>
                  {label[k]}
                  <input
                    value={form[k]}
                    placeholder="Not provided in student profile"
                    readOnly={!existingApplication || k === "name"}
                    onChange={(e) => F({ ...form, [k]: e.target.value })}
                  />
                </label>
              ))}
              <label>
                Father's name
                <input
                  value={form.fatherName}
                  placeholder="Not provided in student profile"
                  readOnly={!existingApplication}
                  onChange={(e) => F({ ...form, fatherName: e.target.value })}
                />
              </label>
              <label>
                Mother's name
                <input
                  value={form.motherName}
                  placeholder="Not provided in student profile"
                  readOnly={!existingApplication}
                  onChange={(e) => F({ ...form, motherName: e.target.value })}
                />
              </label>
              {(!form.fatherName || !form.motherName) && (
                <div className="wizard-error wide">Parent name information is missing from the student profile. Any saved profile values will be used for this application.</div>
              )}
              {fields.filter((k) => !["name", "studentId"].includes(k)).map((k) => (
                <label key={k}>
                  {label[k]}
                  <input
                    value={form[k]}
                    onChange={(e) => F({ ...form, [k]: e.target.value })}
                  />
                </label>
              ))}
              <label className="wide">
                Reason for request
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                >
                  {(mode === "Re-admission"
                    ? [
                        "Financial hardship",
                        "Own illness",
                        "Exam participated but incomplete / failed",
                      ]
                    : [
                        "Personal circumstances",
                        "Financial hardship",
                        "Continuing at another institution",
                        "Other",
                      ]
                  ).map((x) => (
                    <option>{x}</option>
                  ))}
                </select>
              </label>
              <label className="wide">
                Application statement
                <textarea
                  rows="4"
                  value={form.applicationText}
                  onChange={(e) =>
                    F({ ...form, applicationText: e.target.value })
                  }
                  placeholder={`I, ${form.name}, respectfully request ${mode.toLowerCase()} from the University.`}
                />
              </label>
              {mode === "Re-admission" && (
                <label className="wide">
                  Guardian application
                  <textarea
                    rows="4"
                    value={form.guardianText}
                    onChange={(e) =>
                      F({ ...form, guardianText: e.target.value })
                    }
                    placeholder="Guardian’s supporting statement"
                  />
                </label>
              )}
            </div>
          )}
          {stage === 3 && (
            <div className="uploads">
              {formError && <div className="wizard-error">{formError}</div>}
              <div className="window">
                <AlertCircle />
                <span>
                  <b>Documents for {reason}</b>
                  <small>
                    {optionalDocumentFields.length
                      ? "Acknowledgement slip is required. The certified financial hardship certificate is optional."
                      : mode === "Re-admission"
                      ? "Acknowledgement slip and required reason-specific documents"
                      : "Acknowledgement slip is required."}
                  </small>
                </span>
              </div>
              {mode === "Admission cancellation" && (
                hasRetainedFacePhotos ? (
                  <div className="window">
                    <ShieldCheck />
                    <span>
                      <b>Live verification photos retained</b>
                      <small>{retainedFaceDocuments.map((photo) => photo.document.original_name).join(" · ")}</small>
                    </span>
                  </div>
                ) : <LivePhotoCapture photos={facePhotos} onChange={setFacePhotos} />
              )}
              {[...documentFields, ...optionalDocumentFields].map((x) => {
                const isOptional = optionalDocumentFields.includes(x);
                const retainedFile = (existingApplication?.documents || []).find(
                  (document) => document.category === x,
                );
                return (
                  <div className="upload" key={x}>
                    <Upload />
                    <span>
                      <b>{x}</b>
                      <small>
                        {retainedFile
                          ? `Already submitted: ${retainedFile.original_name}`
                          : isOptional
                            ? "Optional · PDF, JPG or PNG · Max 5 MB"
                          : "PDF, JPG or PNG · Max 5 MB"}
                      </small>
                    </span>
                    {!retainedFile && (
                      <label className="btn secondary file-choice">
                        {files[x] ? "Added ✓" : "Choose file"}
                        <input
                          type="file"
                          accept=".pdf,image/png,image/jpeg"
                          onChange={(e) =>
                            SetFiles({ ...files, [x]: e.target.files?.[0] })
                          }
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {stage === 4 && (
            <div className="review">
              {formError && <div className="wizard-error">{formError}</div>}
              <div className="window">
                <CheckCircle2 />
                <span>
                  <b>
                    {existingApplication
                      ? "Ready to resubmit"
                      : mode === "Re-admission"
                        ? "Ready to save and pay"
                        : "Ready to submit"}
                  </b>
                  <small>
                    {existingApplication
                      ? existingApplication.type === "Admission cancellation"
                        ? "This application will return to the Dean. Payment will be available after Dean approval."
                        : verifiedPaymentMatches
                          ? "Your existing verified payment will be reused. This application will return to the Dean without another payment."
                          : "This application will return to the payment step before it goes back to the Dean."
                      : mode === "Re-admission"
                        ? "Review your details. The application is submitted to Dean after bKash confirms the required payment."
                        : "Review your request before sending it to the Dean’s office."}
                  </small>
                </span>
              </div>
              {[
                ["Request type", mode],
                ["Applicant", form.name],
                ["Student ID", form.studentId],
                ["Father's name", form.fatherName || "Not provided in profile"],
                ["Mother's name", form.motherName || "Not provided in profile"],
                ...(!["Admission cancellation", "Re-admission"].includes(mode) ? [["Admission roll", form.roll]] : []),
                ["Reason", reason],
                [
                  "Processing fee",
                  mode === "Admission cancellation"
                    ? "৳3,000 + database Hall/Library dues"
                    : "৳3,000",
                ],
              ].map(([k, v]) => (
                <div className="info">
                  <span>{k}</span>
                  <b>{v}</b>
                </div>
              ))}
              <small>
                By submitting, you confirm the information provided is accurate.
              </small>
            </div>
          )}
          <div className="wizard-footer" style={stage === 1 ? { justifyContent: "flex-end" } : undefined}>
            {stage > 1 && (
              <button
                className="btn secondary"
                onClick={() => setStage(stage - 1)}
              >
                Back
              </button>
            )}
            <button className="btn primary" onClick={go}>
              {stage === 4 ? (
                existingApplication
                  ? "Resubmit application"
                  : mode === "Re-admission"
                    ? "Save and continue to payment"
                    : "Submit application"
              ) : (
                <>
                  Continue <ArrowRight />
                </>
              )}
            </button>
          </div>
        </section>
        <aside className="wizard-side">
          {[
            "Choose a service",
            "Your details",
            "Documents",
            "Review & submit",
          ].map((x, i) => (
            <div className="side-step">
              <i className={stage >= i + 1 ? "active" : ""}>
                {stage > i + 1 ? <Check size={15} /> : i + 1}
              </i>
              <span>
                <b>{x}</b>
                <small>
                  {
                    [
                      "Request type",
                      "Student information",
                      "Supporting files",
                      "Confirm request",
                    ][i]
                  }
                </small>
              </span>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}
