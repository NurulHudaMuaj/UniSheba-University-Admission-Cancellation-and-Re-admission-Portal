import React, { useEffect, useState } from "react";
import { api } from "./api.js";
import {
  Users,
  BarChart3,
  Settings,
  Plus,
  RefreshCw,
  Save,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
const roles = [
  "DEAN",
  "ACCOUNTS",
  "HALL",
  "LIBRARY",
  "IT_CELL",
  "REGISTRAR",
  "DEPUTY_REGISTRAR",
  "ACADEMY",
];
export default function AdminPanel() {
  const [users, U] = useState([]),
    [report, R] = useState(null),
    [fees, F] = useState({
      cancellation: 3000,
      readmission: 3000,
      hallClearance: 0,
      libraryClearance: 0,
    }),
    [window, W] = useState({ start: "", end: "" }),
    [form, S] = useState({
      name: "",
      email: "",
      password: "",
      role: "DEAN",
      faculty: "",
    }),
    [msg, M] = useState(""),
    [workflowType, WT] = useState("CANCELLATION"),
    [workflow, WF] = useState([]);
  const load = async () => {
    try {
      const [u, r, f, w] = await Promise.all([
        api("/api/admin/users"),
        api("/api/admin/reports"),
        api("/api/admin/fee"),
        api("/api/admin/readmission-window"),
      ]);
      U(u.users);
      R(r);
      F(f.fees);
      W({
        start: w.window.start?.slice(0, 16) || "",
        end: w.window.end?.slice(0, 16) || "",
      });
    } catch (e) {
      M(e.message);
    }
  };
  const loadWorkflow = async () => {
    try {
      const r = await api("/api/admin/workflow/" + workflowType.toLowerCase());
      WF(
        r.workflow.map((x) =>
          Array.isArray(x)
            ? {
                key: x[0],
                title: x[1],
                role: x[2],
                position: x[3],
                parallelGroup: x[4],
              }
            : x,
        ),
      );
    } catch (e) {
      M(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    loadWorkflow();
  }, [workflowType]);
  const create = async (e) => {
    e.preventDefault();
    try {
      await api("/api/admin/users", {
        method: "POST",
        body: JSON.stringify(form),
      });
      S({ name: "", email: "", password: "", role: "DEAN", faculty: "" });
      M("Officer account created.");
      load();
    } catch (e) {
      M(e.message);
    }
  };
  const saveFees = async () => {
    try {
      await api("/api/admin/fee", {
        method: "PUT",
        body: JSON.stringify({
          cancellation: Number(fees.cancellation),
          readmission: Number(fees.readmission),
          hallClearance: Number(fees.hallClearance),
          libraryClearance: Number(fees.libraryClearance),
        }),
      });
      M("Fee settings saved.");
    } catch (e) {
      M(e.message);
    }
  };
  const saveWindow = async () => {
    try {
      await api("/api/admin/readmission-window", {
        method: "PUT",
        body: JSON.stringify({
          start: window.start ? new Date(window.start).toISOString() : null,
          end: window.end ? new Date(window.end).toISOString() : null,
        }),
      });
      M("Re-admission window saved.");
    } catch (e) {
      M(e.message);
    }
  };
  const saveWorkflow = async () => {
    try {
      const rows = workflow.map((x, i) => ({ ...x, position: i + 1 }));
      await api("/api/admin/workflow/" + workflowType.toLowerCase(), {
        method: "PUT",
        body: JSON.stringify({ workflow: rows }),
      });
      WF(rows);
      M("Workflow saved for new applications.");
    } catch (e) {
      M(e.message);
    }
  };
  const move = (index, delta) => {
    const next = [...workflow],
      to = index + delta;
    if (to < 0 || to >= next.length) return;
    [next[index], next[to]] = [next[to], next[index]];
    WF(next.map((x, i) => ({ ...x, position: i + 1 })));
  };
  const toggle = async (u) => {
    try {
      await api("/api/admin/users/" + u.id, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !u.is_active }),
      });
      M("Account access updated.");
      load();
    } catch (e) {
      M(e.message);
    }
  };
  const updateStudentFee = (id, key, value) =>
    U(users.map((u) => u.id === id ? { ...u, [key]: value } : u));
  const saveStudentFees = async (u) => {
    try {
      await api("/api/admin/users/" + u.id + "/fees", {
        method: "PATCH",
        body: JSON.stringify({ hallFee: Number(u.hall_fee), libraryFee: Number(u.library_fee) }),
      });
      await load();
      M("Student Hall and Library dues saved.");
    } catch (e) { M(e.message); }
  };
  const resetPassword = async (u) => {
    const password = window.prompt(
      "New password for " + u.email + ":",
      "OfficerPass123!",
    );
    if (password === null) return;
    const min = u.role === "STUDENT" ? 8 : 12;
    if (password.length < min) {
      M("Password must be at least " + min + " characters for " + u.role + ".");
      return;
    }
    try {
      await api("/api/admin/users/" + u.id + "/password", {
        method: "PATCH",
        body: JSON.stringify({ password }),
      });
      M("Password reset for " + u.email + ".");
    } catch (e) {
      M(e.message);
    }
  };
  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">SUPER ADMIN</div>
          <h1>Administration</h1>
          <p>Manage officer access, workflow, fees, and re-admission dates.</p>
        </div>
        <button className="btn secondary" onClick={load}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {msg && <div className="admin-message">{msg}</div>}
      <div className="stats">
        <div className="stat">
          <div className="stat-icon blue">
            <Users />
          </div>
          <b className="stat-value">{users.length}</b>
          <strong>Registered users</strong>
        </div>
        <div className="stat">
          <div className="stat-icon green">
            <BarChart3 />
          </div>
          <b className="stat-value">
            {report?.byStatus?.reduce((a, x) => a + Number(x.count), 0) || 0}
          </b>
          <strong>Applications</strong>
        </div>
        <div className="stat">
          <div className="stat-icon amber">
            <Settings />
          </div>
          <b className="stat-value">৳{fees.cancellation}</b>
          <strong>Cancellation fee</strong>
        </div>
      </div>
      <div className="admin-grid">
        <section className="panel">
          <h2>
            <Users size={17} /> Create officer account
          </h2>
          <form className="admin-form" onSubmit={create}>
            <label>
              Officer name
              <input
                required
                value={form.name}
                onChange={(e) => S({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Email
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => S({ ...form, email: e.target.value })}
              />
            </label>
            <label>
              Temporary password
              <input
                type="password"
                minLength="12"
                required
                value={form.password}
                onChange={(e) => S({ ...form, password: e.target.value })}
              />
            </label>
            <label>
              Role
              <select
                value={form.role}
                onChange={(e) => S({ ...form, role: e.target.value })}
              >
                {roles.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Faculty (optional)
              <input
                value={form.faculty}
                onChange={(e) => S({ ...form, faculty: e.target.value })}
              />
            </label>
            <button className="btn primary">
              <Plus size={15} /> Create account
            </button>
          </form>
        </section>
        <section className="panel">
          <h2>
            <Settings size={17} /> Fee configuration
          </h2>
          <div className="admin-form two">
            <div className="admin-fee-fixed"><small>Admission cancellation base fee</small><b>৳3,000</b></div>
            <div className="admin-fee-fixed"><small>Re-admission fee</small><b>৳3,000</b></div>
          </div>
          <p>Set each student’s Hall and Library dues in the Accounts table. Those saved values are included in new cancellation applications.</p>
          <div className="admin-divider" />
          <h2>Re-admission window</h2>
          <div className="admin-form two">
            <label>
              Opens
              <input
                type="datetime-local"
                value={window.start}
                onChange={(e) => W({ ...window, start: e.target.value })}
              />
            </label>
            <label>
              Closes
              <input
                type="datetime-local"
                value={window.end}
                onChange={(e) => W({ ...window, end: e.target.value })}
              />
            </label>
          </div>
          <button className="btn primary" onClick={saveWindow}>
            <Save size={15} /> Save dates
          </button>
        </section>
      </div>
      <section className="panel workflow-admin">
        <div className="section-title">
          <div>
            <h2>Workflow builder</h2>
            <p>
              Reorder steps and assign each one to an officer role for new
              applications.
            </p>
          </div>
          <select value={workflowType} onChange={(e) => WT(e.target.value)}>
            <option value="CANCELLATION">Cancellation</option>
            <option value="READMISSION">Re-admission</option>
          </select>
        </div>
        {workflow.map((step, i) => (
          <div className="workflow-row" key={step.key}>
            <span className="workflow-pos">{i + 1}</span>
            <input
              aria-label="Step title"
              value={step.title}
              onChange={(e) =>
                WF(
                  workflow.map((x, j) =>
                    j === i ? { ...x, title: e.target.value } : x,
                  ),
                )
              }
            />
            <select
              aria-label="Assigned role"
              value={step.role}
              onChange={(e) =>
                WF(
                  workflow.map((x, j) =>
                    j === i ? { ...x, role: e.target.value } : x,
                  ),
                )
              }
            >
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <button
              className="icon-button plain"
              disabled={i === 0}
              onClick={() => move(i, -1)}
            >
              <ChevronUp size={16} />
            </button>
            <button
              className="icon-button plain"
              disabled={i === workflow.length - 1}
              onClick={() => move(i, 1)}
            >
              <ChevronDown size={16} />
            </button>
          </div>
        ))}
        <button className="btn primary" onClick={saveWorkflow}>
          <Save size={15} /> Save workflow
        </button>
      </section>
      <section className="panel admin-users">
        <div className="section-title">
          <div>
            <h2>Accounts</h2>
            <p>Officer roles are assigned server-side.</p>
          </div>
          <span>{users.length} users</span>
        </div>
        <div className="table">
          {users.map((u) => (
            <div className="tr" key={u.id}>
              <div className="table-app">
                <span>
                  <b>{u.name}</b>
                  <small>{u.email}{u.role === "STUDENT" ? ` · Student ID ${u.student_id || "—"} · Hall ${u.hall || "Not assigned"}` : ""}</small>
                </span>
              </div>
              <span>{u.roll_no || "—"}</span>
              <span className="pill progress">{u.role}</span>
              <span>
                {u.role === "STUDENT" && (
                  <span className="student-fee-editor">
                    <label>Hall ৳<input aria-label={u.name + " Hall fee"} type="number" min="0" value={u.hall_fee} onChange={(e) => updateStudentFee(u.id, "hall_fee", e.target.value)} /></label>
                    <label>Library ৳<input aria-label={u.name + " Library fee"} type="number" min="0" value={u.library_fee} onChange={(e) => updateStudentFee(u.id, "library_fee", e.target.value)} /></label>
                    <button className="text-link" onClick={() => saveStudentFees(u)}>Save dues</button>
                  </span>
                )}
                {u.is_active ? "Active" : "Disabled"}{" "}
                <button className="text-link" onClick={() => toggle(u)}>
                  {u.is_active ? "Disable" : "Enable"}
                </button>{" "}
                <button className="text-link" onClick={() => resetPassword(u)}>
                  Reset password
                </button>
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
