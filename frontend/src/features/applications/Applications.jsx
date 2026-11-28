import React from 'react';
import { FileText, ChevronRight } from 'lucide-react';
import Head from '../../components/layout/PageHeader.jsx';

export default function Applications({ apps, name, open }) {
  return (
    <>
      <Head
        eyebrow={`Welcome, ${name || "Student"}`}
        title="My applications"
      />
      <div className="table">
        <div className="thead">
          <span>APPLICATION</span>
          <span>SUBMITTED</span>
          <span>STATUS</span>
          <span>PROGRESS</span>
        </div>
        {apps.map((a) => (
            <div className="tr" onClick={() => open(a)}>
              <div className="table-app">
                <FileText />
                <span>
                  <b>{a.type}</b>
                  <small>{a.id}</small>
                </span>
              </div>
              <span>{a.date}</span>
              <span
                className={
                  "pill " +
                  (a.status === "Action required" ? "action" : "progress")
                }
              >
                {a.status}
              </span>
              <span>
                {a.step} / {a.type === "Re-admission" ? 5 : 7} <ChevronRight />
              </span>
            </div>
          ))}
      </div>
    </>
  );
}
