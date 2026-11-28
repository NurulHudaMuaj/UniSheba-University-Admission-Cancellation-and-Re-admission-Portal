import React, { useEffect, useState } from 'react';

export default function StudentPhotoCard({ a }) {
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => setUnavailable(false), [a.id, a.student?.photo_path]);
  const studentName = a.student?.name || a.name || "Student";
  const initials = studentName.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return (
    <section className="panel student-photo-card">
      <h2>Student photograph</h2>
      {a.student?.photo_path && !unavailable ? (
        <img
          className="student-photo-image"
          src={"/api/applications/" + encodeURIComponent(a.id) + "/student-photo"}
          alt={studentName + " profile"}
          onError={() => setUnavailable(true)}
        />
      ) : (
        <div className="student-photo-fallback" aria-label="Student photograph unavailable">{initials}</div>
      )}
      <b>{studentName}</b>
      <small>{a.student_id_card || a.student?.student_id || "Student photo unavailable"}</small>
    </section>
  );
}
