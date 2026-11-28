import React from 'react';
import { ChevronRight } from 'lucide-react';
import Head from '../../components/layout/PageHeader.jsx';

export default function Officer({ apps, role, open, notify }) {
  return (
    <>
      <Head
        eyebrow={`${role.toUpperCase()} WORKSPACE`}
        title="Officer dashboard"
      />
      <div className="section-title">
        <div>
          <h2>Your review queue</h2>
        </div>

      </div>
      <div className="table">
        {apps.map((a) => (
          <div className="tr" onClick={() => open(a)}>
            <div className="table-app">
              <div className="avatar">AR</div>
              <span>
                <b>{a.name}</b>
                <small>
                  {a.id} · {a.type}
                </small>
              </span>
            </div>
            <span>{a.date}</span>
            <span className="pill progress">Awaiting review</span>
            <span>
              Step {a.step}
              <ChevronRight />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
