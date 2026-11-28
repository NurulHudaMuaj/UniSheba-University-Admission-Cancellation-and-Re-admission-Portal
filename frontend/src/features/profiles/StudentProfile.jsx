import React from 'react';
import AccountPhoto from '../../components/common/AccountPhoto.jsx';

export default function StudentProfile({ account }) {
  const memberSince = account.created_at
    ? new Date(account.created_at).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Not available";
  const status = account.admission_status || "ACTIVE";
  const rows = [
    ["Full Name", account.name],
    ["Student ID", account.student_id || "Not provided"],
    ["Admission Roll", account.roll || account.roll_no || "Not provided"],
    ["Email Address", account.email],
    ["Mobile Number", account.phone || "Not assigned yet"],
    ["Father's Name", account.father_name || "Not provided"],
    ["Mother's Name", account.mother_name || "Not provided"],
    ["Guardian's Mobile Number", account.guardian_phone || "Not provided"],
    ["Faculty", account.faculty || "Not assigned yet"],
    ["Department", account.department || "Not assigned yet"],
    ["Residential Hall", account.hall || "Not assigned yet"],
  ];
  return (
    <>
      <div className="student-profile-page-header">
        <h1>Student Profile</h1>
        <AccountPhoto
          account={account}
          imageClass="student-profile-hero-photo"
          fallbackClass="student-profile-hero-avatar"
        />
      </div>
      <section className="panel student-profile-card">
        <div className="student-profile-grid">
          {rows.map(([label, value]) => (
            <div className="student-profile-item" key={label}>
              <small>{label}</small>
              <b>{value || "Not assigned yet"}</b>
            </div>
          ))}
          <div className="student-profile-item">
            <small>Admission Status</small>
            <b>
              <span
                className={
                  "admission-status status-" + String(status).toLowerCase()
                }
              >
                {status}
              </span>
            </b>
          </div>
          <div className="student-profile-item">
            <small>Member Since</small>
            <b>{memberSince}</b>
          </div>
        </div>
      </section>
    </>
  );
}
