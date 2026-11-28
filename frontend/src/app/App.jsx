import React, { useEffect, useState } from 'react';
import { LayoutDashboard, Files, FilePlus2, Menu, CheckCircle2, UserRound, ChevronRight, LogOut } from 'lucide-react';
import { api } from '../services/api.js';
import { roleNames, livePhotoAngles, toUi } from '../utils/applicationData.js';
import StudentProfile from '../features/profiles/StudentProfile.jsx';
import AccountPhoto from '../components/common/AccountPhoto.jsx';
import Applications from '../features/applications/Applications.jsx';
import Detail from '../features/applications/ApplicationDetail.jsx';
import Wizard from '../features/applications/ApplicationWizard.jsx';
import Officer from '../features/dashboards/OfficerQueue.jsx';
import AuthScreen from '../features/authentication/AuthScreen.jsx';
import AdminPanel from '../features/dashboards/AdminPanel.jsx';
import NotificationBell from '../components/common/NotificationBell.jsx';
import Verify from '../pages/Verify.jsx';

export default function App() {
  const [account, setAccount] = useState(null),
    [checking, C] = useState(true),
    [apps, setApps] = useState([]),
    [page, S] = useState("Overview"),
    [active, A] = useState(null),
    [resubmissionApplication, setResubmissionApplication] = useState(null),
    [toast, T] = useState(""),
    [stage, G] = useState(1),
    [mode, M] = useState("Admission cancellation"),
    [reason, N] = useState("Personal circumstances"),
    [menu, U] = useState(() => window.matchMedia("(min-width: 681px)").matches);
  const notify = (x) => {
    T(x);
    setTimeout(() => T(""), 2600);
  };
  useEffect(() => {
    api("/api/auth/me")
      .then((x) => {
        setAccount(x.user);
        S(x.user.role === "STUDENT" ? "My profile" : "Overview");
      })
      .catch(() => setAccount(null))
      .finally(() => C(false));
  }, []);
  useEffect(() => {
    if (!account) return;
    if (account.role === "SUPER_ADMIN") {
      setApps([]);
      return;
    }
    const route =
      account.role === "STUDENT"
        ? "/api/applications/my"
        : "/api/officer/queue";
    api(route)
      .then((x) =>
        setApps(
          (account.role === "STUDENT" ? x.applications : x.queue).map((y) =>
            toUi(y, account),
          ),
        ),
      )
      .catch((e) => notify(e.message));
  }, [account]);
  const save = async (data) => {
    try {
      const resubmissionId = data.resubmissionAppId;
      const requestBody = {
        type:
          data.type === "Admission cancellation"
            ? "CANCELLATION"
            : "READMISSION",
        reason: data.reason,
        studentId: data.studentId || "",
        fatherName: data.fatherName || account.father_name || "",
        motherName: data.motherName || account.mother_name || "",
        applicationText: data.applicationText || "",
        guardianText: data.guardianText || "",
        session: data.session || "",
        faculty: data.faculty || account.faculty || "",
        department: data.department || account.department || "",
        hall: data.hall || account.hall || "",
        phone: data.mobile || account.phone || "",
      };
      const result = await api(
        resubmissionId
          ? "/api/applications/" + encodeURIComponent(resubmissionId) + "/resubmit"
          : "/api/applications",
        {
          method: resubmissionId ? "PATCH" : "POST",
          body: JSON.stringify(requestBody),
        },
      );
      for (const [category, file] of Object.entries(data.files || {})) {
        if (file) {
          const form = new FormData();
          form.append("file", file);
          form.append("category", category);
          await api(
            "/api/applications/" +
              encodeURIComponent(result.appId) +
              "/documents",
            { method: "POST", body: form },
          );
        }
      }
      for (const angle of livePhotoAngles) {
        const blob = data.facePhotos?.[angle.key];
        if (blob) {
          const file = new File([blob], angle.filename, { type: "image/jpeg" });
          const form = new FormData();
          form.append("file", file);
          form.append("category", angle.category);
          await api(
            "/api/applications/" +
              encodeURIComponent(result.appId) +
              "/documents",
            { method: "POST", body: form },
          );
        }
      }
      setAccount({
        ...account,
        active_session: data.session || account.active_session,
        faculty: data.faculty || account.faculty,
        department: data.department || account.department,
        hall: data.hall || account.hall,
        phone: data.mobile || account.phone,
      });
      if (resubmissionId) {
        setResubmissionApplication(null);
        S("My applications");
        await reloadApps();
        await openApp({ id: result.appId });
        notify(result.alreadyPaid
          ? "Application updated and resubmitted. Your verified payment was reused; it is now with the Dean."
          : data.type === "Admission cancellation"
            ? "Application updated and resubmitted to the Dean. Payment will be available after Dean approval."
            : "Application updated and resubmitted. Complete the payment to send it to the Dean.");
        return;
      }
      const item = toUi(
        {
          ...data,
          ...result,
          app_id: result.appId,
          created_at: new Date().toISOString(),
          type:
            data.type === "Admission cancellation"
              ? "CANCELLATION"
              : "READMISSION",
          student_name: account.name,
          roll_no: account.roll,
          student_id_card: data.studentId,
          father_name: data.fatherName,
          mother_name: data.motherName,
          fee_amount: result.feeAmount,
          base_fee: result.baseFee,
          hall_fee: result.hallFee,
          library_fee: result.libraryFee,
          status: result.status,
          current_step: result.currentStep,
        },
        account,
      );
      setApps([item, ...apps]);
      A(item);
      S("My applications");
      notify(data.type === "Re-admission" ? "Application details saved. Pay ৳3,000 to submit it to the Dean." : "Application submitted to the Dean.");
    } catch (e) {
      notify(e.message);
    }
  };
  const reloadApps = async () => {
    const route =
      account.role === "STUDENT"
        ? "/api/applications/my"
        : "/api/officer/queue";
    const data = await api(route);
    setApps(
      (account.role === "STUDENT" ? data.applications : data.queue).map((x) =>
        toUi(x, account),
      ),
    );
  };
  const openApp = async (a) => {
    try {
      const data = await api("/api/applications/" + encodeURIComponent(a.id));
      A({
        ...toUi({ ...a, ...data.application, workflow: data.steps || [] }, account),
        student: data.student || null,
        checklist: data.checklist || [],
        workflow: data.steps || [],
        documents: data.documents || [],
        paymentRecord: data.payment || null,
        paymentCompleted: data.paymentCompleted === true,
        registerEntry: data.registerEntry || null,
        slipCode: data.slip?.verify_code || "",
        verifyToken: data.slip?.verify_token || "",
      });
    } catch (e) {
      notify(e.message);
    }
  };
  const editRejectedApplication = (application) => {
    setResubmissionApplication(application);
    M(application.type);
    N(application.reason);
    G(2);
    A(null);
    S("New application");
  };
  useEffect(() => {
    if (!account || !active?.id) return;
    let stopped = false;
    let inFlight = false;
    const refresh = async () => {
      if (stopped || inFlight || document.visibilityState !== "visible") return;
      inFlight = true;
      try {
        const data = await api("/api/applications/" + encodeURIComponent(active.id));
        if (stopped) return;
        const latest = {
          ...toUi({ ...active, ...data.application, workflow: data.steps || [] }, account),
          student: data.student || null,
          checklist: data.checklist || [],
          workflow: data.steps || [],
          documents: data.documents || [],
          paymentRecord: data.payment || null,
          paymentCompleted: data.paymentCompleted === true,
          registerEntry: data.registerEntry || null,
          slipCode: data.slip?.verify_code || "",
          verifyToken: data.slip?.verify_token || "",
        };
        A((current) => current?.id === active.id ? latest : current);
        setApps((current) => current.map((item) => item.id === active.id
          ? toUi({ ...item, ...data.application, workflow: data.steps || [] }, account)
          : item));
      } catch (error) {
        if (!stopped) console.warn("Could not refresh application progress:", error.message);
      } finally {
        inFlight = false;
      }
    };
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [account, active?.id]);
  useEffect(() => {
    if (!account) return;
    const params = new URLSearchParams(window.location.search);
    const paymentState = params.get("payment");
    if (!paymentState) return;
    notify(paymentState === "success" ? "bKash payment verified successfully." : "bKash payment was not completed. You can retry from your application.");
    const appId = params.get("appId");
    window.history.replaceState({}, "", window.location.pathname);
    reloadApps().then(() => { if (appId) setTimeout(() => openApp({ id: appId }), 100); }).catch((error) => notify(error.message));
  }, [account]);
  const upd = async (a, status, step, remark = "") => {
    try {
      if (account.role === "ACCOUNTS")
        await api(
          "/api/officer/payments/" + encodeURIComponent(a.id) + "/verify",
          {
            method: "POST",
            body: JSON.stringify({ decision: "VERIFY", remark }),
          },
        );
      else if (account.role === "ACADEMY")
        await api(
          "/api/academy/applications/" + encodeURIComponent(a.id) + "/complete",
          { method: "POST", body: JSON.stringify({}) },
        );
      else if (account.role === "IT_CELL")
        await api("/api/it-cell/tasks/" + encodeURIComponent(a.id) + "/complete", {
          method: "POST",
          body: JSON.stringify(typeof remark === "object" ? remark : { studentUuid: remark, studentId: a.student?.student_id || a.student_id_card }),
        });
      else
        await api(
          "/api/officer/applications/" +
            encodeURIComponent(a.id) +
            "/steps/" +
            encodeURIComponent(a.currentStepKey) +
            "/approve",
          { method: "PATCH", body: JSON.stringify({ remark }) },
        );
      await reloadApps();
      A(null);
      notify("Workflow action saved");
    } catch (e) {
      notify(e.message);
    }
  };
  const reject = async (a, remark) => {
    try {
      if (account.role === "ACCOUNTS") {
        await api(
          "/api/officer/payments/" + encodeURIComponent(a.id) + "/verify",
          {
            method: "POST",
            body: JSON.stringify({ decision: "REJECT", remark }),
          },
        );
      } else
        await api(
          "/api/officer/applications/" +
            encodeURIComponent(a.id) +
            "/steps/" +
            encodeURIComponent(a.currentStepKey) +
            "/reject",
          { method: "PATCH", body: JSON.stringify({ remark }) },
        );
      await reloadApps();
      A(null);
      notify("Application returned with your note");
    } catch (e) {
      notify(e.message);
    }
  };
  const payment = async (a, data) => {
    try {
      const result = await api(
        "/api/applications/" + encodeURIComponent(a.id) + "/payment",
        { method: "POST", body: JSON.stringify(data) },
      );
      notify(result.alreadyPaid
        ? "This application is already paid. Transaction ID: " + result.transactionRef
        : "Demo bKash payment of ৳" + Number(result.amount).toLocaleString() + " successful. Transaction ID: " + result.transactionRef);
      try { await reloadApps(); await openApp(a); }
      catch (refreshError) { console.error("Payment succeeded, but refreshing the application failed:", refreshError); }
      return result;
    } catch (e) {
      if (e.message.includes("already moved") || e.message.includes("already advanced")) {
        try { await reloadApps(); await openApp(a); } catch (refreshError) { console.error("Could not refresh stale payment view:", refreshError); }
        notify(e.message);
        return { stale: true };
      }
      notify(e.message);
      throw e;
    }
  };
  const checklist = async (a, itemId, returned) => {
    try {
      await api(
        "/api/academy/applications/" + encodeURIComponent(a.id) + "/documents",
        { method: "PATCH", body: JSON.stringify({ itemId, returned }) },
      );
      A({
        ...a,
        checklist: a.checklist.map((x) =>
          x.id === itemId ? { ...x, returned } : x,
        ),
      });
    } catch (e) {
      notify(e.message);
    }
  };
  const signOut = async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {}
    setAccount(null);
    setApps([]);
    A(null);
    S("Overview");
  };
  if (location.pathname.startsWith("/verify/"))
    return (
      <Verify
        token={decodeURIComponent(
          location.pathname.split("/").filter(Boolean).pop() || "",
        )}
      />
    );
  if (checking) return <div className="auth-loading">Loading UniSheba…</div>;
  if (!account) return (
    <AuthScreen
      onAuth={(u) => {
        setAccount(u);
        S(u.role === "STUDENT" ? "My profile" : "Overview");
      }}
    />
  );
  const initials = (account.name || "Student")
      .split(" ")
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
    role = roleNames[account.role] || "Student";
  return (
    <div className={"shell " + (menu ? "" : "sidebar-collapsed")}>
      <aside className={"sidebar " + (menu ? "show" : "")}>
        <div className="brand">
          <div className="logo">U</div>
          <div className="brandname">
            uni<span>sheba</span>
          </div>
          <button className="sidebar-toggle" title={menu ? "Hide navigation" : "Show navigation"} aria-label={menu ? "Hide navigation" : "Show navigation"} onClick={() => U(!menu)}>
            <Menu />
          </button>
        </div>
        <div className="label">WORKSPACE</div>
        {[
          ["Overview", LayoutDashboard],
          ["My applications", Files],
          ["New application", FilePlus2],
          ["My profile", UserRound],
        ]
          .filter(([n]) =>
            account.role === "STUDENT"
              ? n !== "Overview"
              : !["My applications", "New application", "My profile"].includes(n),
          )
          .map(([n, I]) => (
            <button
              className={"nav " + (page === n ? "selected" : "")}
              key={n}
              onClick={() => {
                S(n);
                A(null);
                setResubmissionApplication(null);
                if (window.innerWidth <= 680) U(false);
                G(1);
              }}
            >
              <I size={18} />
              {n}
              {n === "My applications" && (
                <b className="count">{apps.length}</b>
              )}
            </button>
          ))}
        <div className="sidebar-bottom">
          <div className="profile">
            <AccountPhoto account={account} imageClass="avatar avatar-photo" fallbackClass="avatar" />
            <div>
              <b>{account.name}</b>
              <small>
                {role}
                {account.roll ? " · " + account.roll : ""}
              </small>
            </div>
            <button title="Sign out" className="logout" onClick={signOut}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      {menu && <div className="sidebar-backdrop" aria-hidden="true" />}
      <main className="main">
        <header className="topbar">
          <button className="hamb" title={menu ? "Hide navigation" : "Show navigation"} aria-label={menu ? "Hide navigation" : "Show navigation"} onClick={() => U(!menu)}>
            <Menu />
          </button>
          <div>
            {account.role === "STUDENT" && (
              <>Student portal <ChevronRight size={14} /></>
            )}
            <b>{active ? "Application details" : page}</b>
          </div>
          <div className="top-actions">
            <span className="role">{role}</span>
            <NotificationBell />
            <div className="avatar">{initials}</div>
          </div>
        </header>
        <div className="content">
          {active ? (
            <Detail
              a={active}
              role={role}
              onBack={() => A(null)}
              onUpdate={upd}
              onReject={reject}
              onPayment={payment}
              onChecklist={checklist}
              onResubmit={editRejectedApplication}
              notify={notify}
            />
          ) : page === "New application" ? (
            <Wizard
              account={account}
              stage={stage}
              setStage={G}
              mode={mode}
              setMode={M}
              reason={reason}
              setReason={N}
              existingApplication={resubmissionApplication}
              submit={save}
            />
          ) : page === "My profile" && account.role === "STUDENT" ? (
            <StudentProfile account={account} />
          ) : page === "My applications" ? (
            <Applications
              apps={apps}
              name={account.name}
              open={openApp}
            />
          ) : account.role === "SUPER_ADMIN" ? (
            <AdminPanel />
          ) : account.role === "STUDENT" ? (
            <StudentProfile account={account} />
          ) : (
            <Officer apps={apps} role={role} open={openApp} notify={notify} />
          )}
        </div>
        {toast && (
          <div className="toast">
            <CheckCircle2 size={17} />
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}
