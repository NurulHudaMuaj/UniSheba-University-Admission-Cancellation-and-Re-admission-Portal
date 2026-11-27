import AuthScreen from "./Auth.jsx";
import AdminPanel from "./AdminPanel.jsx";
import ClearanceCard from "./ClearanceCard.jsx";
import NotificationBell from "./NotificationBell.jsx";
import Verify from "./Verify.jsx";
const AcademyScan = React.lazy(() => import("./AcademyScan.jsx"));
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Files,
  FilePlus2,
  CircleHelp,
  Bell,
  Search,
  ChevronDown,
  ArrowRight,
  Check,
  Clock3,
  Camera,
  FileText,
  Download,
  MoreHorizontal,
  SlidersHorizontal,
  CalendarDays,
  ShieldCheck,
  Menu,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  QrCode,
  ScanLine,
  UserRound,
  ChevronRight,
  Sparkles,
  LogOut,
} from "lucide-react";
import "./style.css";
import { api } from "./api.js";
const cancelSteps = [
    "Application submitted",
    "Three-angle face verification",
    "Document submission",
    "Dean approval",
    "Payment verification",
    "Hall clearance",
    "Library clearance",
    "Registrar approval",
    "Academy document return",
    "IT cell update",
    "Completed",
  ],
  readSteps = ["Application & payment", "Dean review", "Completed / rejected"];
const roleNames = {
  STUDENT: "Student",
  DEAN: "Dean Officer",
  ACCOUNTS: "Accounts Verifier",
  HALL: "Hall Officer",
  LIBRARY: "Library Officer",
  IT_CELL: "IT Cell",
  REGISTRAR: "Registrar",
  DEPUTY_REGISTRAR: "Deputy Registrar",
  ACADEMY: "Academy Officer",
  SUPER_ADMIN: "Super Admin",
};
const livePhotoAngles = [
  {
    key: "FACE_FRONT",
    category: "Live Verification (Front)",
    filename: "face_front.jpg",
    label: "Front",
    instruction: "Angle 1: Look straight at the camera (Front view)",
  },
  {
    key: "FACE_LEFT",
    category: "Live Verification (Left)",
    filename: "face_left.jpg",
    label: "Left angle",
    instruction: "Angle 2: Turn your head slightly to the left (Left angle)",
  },
  {
    key: "FACE_RIGHT",
    category: "Live Verification (Right)",
    filename: "face_right.jpg",
    label: "Right angle",
    instruction: "Angle 3: Turn your head slightly to the right (Right angle)",
  },
];
function defaultCancellationStatement({
  name = "",
  studentId = "",
  session = "",
  department = "",
  faculty = "",
} = {}) {
  const valueOrPrompt = (value, prompt) => String(value || "").trim() || prompt;
  const studentName = valueOrPrompt(name, "[Student Name]");
  const studentIdValue = valueOrPrompt(studentId, "[Student ID]");
  const sessionValue = valueOrPrompt(session, "[Session]");
  const departmentValue = valueOrPrompt(department, "[Department Name]");
  const facultyValue = valueOrPrompt(faculty, "[Faculty Name]");

  return `To
The Registrar
Hajee Mohammad Danesh Science and Technology University, Dinajpur.

Through: The Dean of the Respective Faculty, ${facultyValue}.

Subject: Application for Admission Cancellation.

Respected Sir,

With due respect, I would like to state that I am ${studentName}, a student of the Department of ${departmentValue} at your university. My Student ID is ${studentIdValue}, and my academic session is ${sessionValue}.

Due to personal and family reasons, it is no longer possible for me to continue my studies at the university. Therefore, I wish to cancel my admission to the university.

I, therefore, kindly request you to consider my circumstances and grant your approval to take the necessary steps to cancel my admission in accordance with the university rules.

Yours faithfully,

${studentName}

Student ID: ${studentIdValue}
Department: ${departmentValue}
Faculty: ${facultyValue}
Date: ${new Date().toLocaleDateString("en-GB")}`;
}
function defaultReadmissionStatement({
  name = "",
  studentId = "",
  session = "",
  department = "",
  faculty = "",
  reason = "",
} = {}) {
  const valueOrPrompt = (value, prompt) => String(value || "").trim() || prompt;
  const studentName = valueOrPrompt(name, "[Student Name]");
  const studentIdValue = valueOrPrompt(studentId, "[Student ID]");
  const sessionValue = valueOrPrompt(session, "[Session]");
  const departmentValue = valueOrPrompt(department, "[Department Name]");
  const facultyValue = valueOrPrompt(faculty, "[Faculty Name]");
  const reasonValue = valueOrPrompt(reason, "[Student's Readmission Reason]");

  return `To
The Dean
${facultyValue}
Hajee Mohammad Danesh Science and Technology University, Dinajpur.

Subject: Application for Readmission.

Respected Sir,

With due respect, I would like to state that I am ${studentName}, a student of the Department of ${departmentValue} at your university. My Student ID is ${studentIdValue}, and my academic session is ${sessionValue}.

Due to ${reasonValue}, I was unable to continue my academic activities and had to discontinue my studies. I am now willing to resume my studies and continue my academic journey at the university.

I, therefore, kindly request you to consider my circumstances and grant me permission for readmission in accordance with the university rules.

Yours faithfully,

${studentName}
Student ID: ${studentIdValue}
Department: ${departmentValue}
Faculty: ${facultyValue}
Session: ${sessionValue}
Date: ${new Date().toLocaleDateString("en-GB")}`;
}
function defaultReadmissionGuardianStatement({
  name = "",
  studentId = "",
  session = "",
  department = "",
  faculty = "",
  reason = "",
  guardianPhone = "",
} = {}) {
  const valueOrPrompt = (value, prompt) => String(value || "").trim() || prompt;
  const studentName = valueOrPrompt(name, "[Student Name]");
  const studentIdValue = valueOrPrompt(studentId, "[Student ID]");
  const sessionValue = valueOrPrompt(session, "[Session]");
  const departmentValue = valueOrPrompt(department, "[Department Name]");
  const facultyValue = valueOrPrompt(faculty, "[Faculty Name]");
  const reasonValue = valueOrPrompt(reason, "[Reason for Discontinuation]");
  const guardianMobile = valueOrPrompt(guardianPhone, "[Guardian Mobile Number]");

  return `To
The Dean
${facultyValue}
Hajee Mohammad Danesh Science and Technology University, Dinajpur.

Subject: Guardian's Application in Support of Readmission.

Respected Sir,

With due respect, I would like to state that I am [Guardian Name], the [Relationship] of ${studentName}, a student of the Department of ${departmentValue} at your university. The student's Student ID is ${studentIdValue}, and academic session is ${sessionValue}.

Due to ${reasonValue}, my ward was unable to continue their academic activities at the university. However, we are now willing to resume their studies and ensure that they continue their academic journey without further interruption.

As the guardian, I fully support my ward's request for readmission. I assure you that I will provide the necessary guidance, financial support, and cooperation to help them continue their studies and fulfill their academic responsibilities.

I, therefore, kindly request you to consider the circumstances and grant my ward permission for readmission in accordance with the university rules.

Yours faithfully,

[Guardian Name]
Relationship: [Relationship]
Mobile Number: ${guardianMobile}
Student Name: ${studentName}
Student ID: ${studentIdValue}
Department: ${departmentValue}
Faculty: ${facultyValue}
Session: ${sessionValue}
Date: ${new Date().toLocaleDateString("en-GB")}`;
}
function toUi(x, account) {
  const cancel =
    x.type === "CANCELLATION" || x.type === "Admission cancellation";
  let key = x.step_key || x.current_step || "DEAN";
  if (cancel && key === "CLEARANCE" && Array.isArray(x.workflow)) {
    const hallApproved = x.workflow.some((step) => step.step_key === "HALL" && step.status === "APPROVED");
    key = hallApproved ? "LIBRARY" : "HALL";
  }
  if (cancel && ["CLEARANCE", "HALL", "LIBRARY"].includes(key) && Array.isArray(x.workflow)) {
    const statusFor = (stepKey) => x.workflow.find((step) => step.step_key === stepKey)?.status;
    if (statusFor("DEAN") === "APPROVED" && statusFor("PAYMENT") === "APPROVED") {
      if (statusFor("HALL") !== "APPROVED") key = "HALL";
      else if (statusFor("LIBRARY") !== "APPROVED") key = "LIBRARY";
      else key = "REGISTRAR";
    }
  }
  const map = cancel
    ? {
        DEAN: 4,
        PAYMENT: 5,
        HALL: 6,
        LIBRARY: 7,
        REGISTRAR: 8,
        ACADEMY: 9,
        IT: 10,
        CLEARANCE: 6,
        DEPUTY: 8,
        COMPLETED: 11,
      }
    : { PAYMENT: 1, DEAN: 2, COMPLETED: 3 };
  const label = cancel ? "Admission cancellation" : "Re-admission";
  const date = x.created_at
    ? new Date(x.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
    : "Today";
  return {
    ...x,
    id: x.app_id || x.id,
    type: label,
    status: ["COMPLETED"].includes(x.status)
      ? "Completed"
      : ["REJECTED", "PAYMENT_REJECTED"].includes(x.status)
        ? "Action required"
        : "In progress",
    step: map[key] || 1,
    currentStepKey: key,
    date,
    name: x.student_name || account?.name || "",
    roll: x.roll_no || account?.roll || "",
    faculty: x.faculty || "",
    reason: x.reason || "",
    fee: "৳" + Number(Number(x.fee_amount) > 0 ? x.fee_amount : Number(x.base_fee || 3000) + Number(x.hall_fee || 0) + Number(x.library_fee || 0)).toLocaleString("en-US"),
    slip: x.slip || "",
  };
}
function App() {
  const [account, setAccount] = useState(null),
    [checking, C] = useState(true),
    [apps, setApps] = useState([]),
    [page, S] = useState("Overview"),
    [active, A] = useState(null),
    [resubmissionApplication, setResubmissionApplication] = useState(null),
    [toast, T] = useState(""),
    [query, Q] = useState(""),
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
      .then((x) => setAccount(x.user))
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
  if (!account) return <AuthScreen onAuth={(u) => setAccount(u)} />;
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
            <small>ONE-STOP STUDENT SERVICES</small>
          </div>
          <button className="mobile-close" title="Hide navigation" aria-label="Hide navigation" onClick={() => U(false)}>
            <X />
          </button>
        </div>
        <div className="label">WORKSPACE</div>
        {[
          ["Overview", LayoutDashboard],
          ["My applications", Files],
          ["New application", FilePlus2],
          ["My profile", UserRound],
          ["Help & support", CircleHelp],
        ]
          .filter(
            ([n]) =>
              account.role === "STUDENT" ||
              !["My applications", "New application", "My profile"].includes(n),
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
        {account.role === "ACADEMY" && (
          <button
            className={"nav " + (page === "Scan slip" ? "selected" : "")}
            onClick={() => { S("Scan slip"); if (window.innerWidth <= 680) U(false); }}
          >
            <ScanLine size={18} />
            Scan clearance slip
          </button>
        )}
        <div className="sidebar-bottom">
          <div className="help-card">
            <CircleHelp size={18} />
            <div>
              <b>Need a hand?</b>
              <small>Our team is here to help.</small>
              <a onClick={() => { S("Help & support"); if (window.innerWidth <= 680) U(false); }}>Visit help centre →</a>
            </div>
          </div>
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
      {menu && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => U(false)} />}
      <main className="main">
        <header className="topbar">
          <button className="hamb" title={menu ? "Hide navigation" : "Show navigation"} aria-label={menu ? "Hide navigation" : "Show navigation"} onClick={() => U(!menu)}>
            <Menu />
          </button>
          <div>
            Student portal <ChevronRight size={14} />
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
              cancel={() => { setResubmissionApplication(null); S("Overview"); }}
              submit={save}
            />
          ) : page === "My profile" && account.role === "STUDENT" ? (
            <StudentProfile account={account} />
          ) : page === "Help & support" ? (
            <Help />
          ) : page === "Scan slip" ? (
            <React.Suspense
              fallback={<div className="auth-loading">Loading scanner…</div>}
            >
              <AcademyScan />
            </React.Suspense>
          ) : page === "My applications" ? (
            <Applications
              apps={apps}
              q={query}
              Q={Q}
              open={openApp}
              newApp={() => {
                setResubmissionApplication(null);
                S("New application");
                G(1);
              }}
            />
          ) : account.role === "SUPER_ADMIN" ? (
            <AdminPanel />
          ) : account.role === "STUDENT" ? (
            <Dashboard
              name={account.name}
              apps={apps}
              open={openApp}
              newApp={() => {
                setResubmissionApplication(null);
                S("New application");
                G(1);
              }}
              view={() => S("My applications")}
            />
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
function StudentProfile({ account }) {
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
      <Head
        eyebrow="STUDENT ACCOUNT"
        title="My profile"
        sub="Your registered student details."
      />
      <section className="panel student-profile-card">
        <div className="student-profile-heading">
          <AccountPhoto account={account} imageClass="student-profile-photo" fallbackClass="student-profile-avatar" />
          <div>
            <h2>Student Profile</h2>
            <p>Account information and admission status</p>
          </div>
          <span
            className={
              "admission-status status-" + String(status).toLowerCase()
            }
          >
            {status}
          </span>
        </div>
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
function AccountPhoto({ account, imageClass, fallbackClass }) {
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => setUnavailable(false), [account?.id, account?.photo_path]);
  const initials = (account?.name || "Student").split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  if (account?.role === "STUDENT" && account.photo_path && !unavailable) {
    return <img className={imageClass} src={"/api/auth/photo?account=" + encodeURIComponent(account.id)} alt={(account.name || "Student") + " profile"} onError={() => setUnavailable(true)} />;
  }
  return <div className={fallbackClass} aria-label="Student photograph unavailable">{initials}</div>;
}
function Head({ eyebrow, title, sub, action }) {
  return (
    <div className="page-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {action}
    </div>
  );
}
function Dashboard({ name, apps, open, newApp, view }) {
  return (
    <>
      <Head
        eyebrow="SUNDAY, OCTOBER 25, 2026"
        title={
          <>
            Good morning, {name?.split(" ")[0] || "Student"}{" "}
            <span className="wave">✳</span>
          </>
        }
        sub="Here’s an overview of your university applications."
        action={
          <button className="btn primary" onClick={newApp}>
            <FilePlus2 size={16} /> New application
          </button>
        }
      />
      <div className="welcome">
        <Sparkles />
        <div>
          <b>Your university journey, made simpler.</b>
          <p>
            Submit requests, follow each approval, and keep your documents
            moving—all in one place.
          </p>
        </div>
        <button onClick={view}>
          Explore applications <ArrowRight size={15} />
        </button>
      </div>
      <div className="section-title">
        <div>
          <h2>At a glance</h2>
          <p>Your application activity and next steps</p>
        </div>
        <button className="text-link" onClick={view}>
          View all applications →
        </button>
      </div>
      <div className="stats">
        <Stat
          icon={Files}
          title="Total applications"
          value={apps.length}
          note="Across all request types"
          color="blue"
        />
        <Stat
          icon={Clock3}
          title="In progress"
          value={apps.filter((x) => x.status === "In progress").length}
          note="Moving through review"
          color="amber"
        />
        <Stat
          icon={CheckCircle2}
          title="Completed"
          value={apps.filter((x) => x.status === "Completed").length}
          note="Successfully processed"
          color="green"
        />
      </div>
      <div className="section-title">
        <div>
          <h2>Recent applications</h2>
          <p>Stay on top of what needs your attention</p>
        </div>
        <button className="text-link" onClick={view}>
          See all →
        </button>
      </div>
      <div className="cards">
        {apps.slice(0, 2).map((a) => (
          <Card key={a.id} a={a} onClick={() => open(a)} />
        ))}
      </div>
      <div className="tip">
        <ShieldCheck />
        <div>
          <b>Your information stays protected</b>
          <small>
            Documents are encrypted and only shared with the officers
            responsible for your application.
          </small>
        </div>
        <button onClick={view}>Learn more ↗</button>
      </div>
    </>
  );
}
function Stat({ icon: I, title, value, note, color }) {
  return (
    <div className="stat">
      <div className={"stat-icon " + color}>
        <I size={17} />
        <span>All time</span>
      </div>
      <b className="stat-value">{value}</b>
      <strong>{title}</strong>
      <small>{note}</small>
    </div>
  );
}
function Card({ a, onClick }) {
  return (
    <article className="app-card" onClick={onClick}>
      <div className="card-top">
        <div className="type-icon">
          <FileText />
        </div>
        <span
          className={
            "pill " + (a.status === "Action required" ? "action" : "progress")
          }
        >
          {a.status}
        </span>
        <MoreHorizontal />
      </div>
      <b>{a.type}</b>
      <small>{a.id}</small>
      <div className="bar">
        <i
          style={{
            width: (a.step / (a.type === "Re-admission" ? 5 : 7)) * 100 + "%",
          }}
        />
      </div>
      <div className="card-foot">
        Step {a.step} of {a.type === "Re-admission" ? 5 : 7}
        <span>Submitted {a.date}</span>
        <a>View details →</a>
      </div>
    </article>
  );
}
function Applications({ apps, q, Q, open, newApp }) {
  return (
    <>
      <Head
        eyebrow="YOUR WORKSPACE"
        title="My applications"
        sub="Track requests, manage documents, and see every update in one place."
        action={
          <button className="btn primary" onClick={newApp}>
            <FilePlus2 size={16} /> New application
          </button>
        }
      />
      <div className="toolbar">
        <div className="search">
          <Search />
          <input
            placeholder="Search by ID or application type"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </div>
        <button className="btn secondary">
          <SlidersHorizontal /> Filters
        </button>
        <button className="btn secondary">
          <Download /> Export
        </button>
      </div>
      <div className="table">
        <div className="thead">
          <span>APPLICATION</span>
          <span>SUBMITTED</span>
          <span>STATUS</span>
          <span>PROGRESS</span>
        </div>
        {apps
          .filter((a) =>
            (a.id + a.type).toLowerCase().includes(q.toLowerCase()),
          )
          .map((a) => (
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
      <div className="tip">
        <ShieldCheck />
        <div>
          <b>Every update is recorded</b>
          <small>Application activity is captured in a secure timeline.</small>
        </div>
      </div>
    </>
  );
}
function IdentityPhotos({ documents = [] }) {
  const [preview, setPreview] = useState(null);
  const photos = livePhotoAngles.map((angle) => ({
    ...angle,
    document: documents.find((d) => d.category === angle.category),
  }));
  return (
    <>
      <section className="panel identity-photos">
        <div className="section-title">
          <div>
            <h2>Identity & Live Verification Photos</h2>
            <p>Captured during the student application submission.</p>
          </div>
          <ShieldCheck size={18} />
        </div>
        <div className="identity-photo-grid">
          {photos.map((photo) => (
            <div className="identity-photo" key={photo.key}>
              <button
                type="button"
                className="identity-photo-preview"
                disabled={!photo.document}
                onClick={() =>
                  photo.document &&
                  setPreview({
                    src: "/api/documents/" + photo.document.id + "/download",
                    title: photo.label,
                  })
                }
              >
                {photo.document ? (
                  <img
                    src={"/api/documents/" + photo.document.id + "/download"}
                    alt={photo.label + " live verification"}
                  />
                ) : (
                  <span>Photo not available</span>
                )}
                <i>View</i>
              </button>
              <b>{photo.label}</b>
            </div>
          ))}
        </div>
      </section>
      {preview && (
        <div
          className="photo-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={preview.title + " photo preview"}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreview(null);
          }}
        >
          <button
            type="button"
            className="photo-lightbox-close"
            onClick={() => setPreview(null)}
            aria-label="Close preview"
          >
            ×
          </button>
          <img src={preview.src} alt={preview.title + " live verification"} />
          <b>{preview.title}</b>
        </div>
      )}
    </>
  );
}
function Detail({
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
              {(a.checklist || []).map((item) => (
                <label className="checkrow" key={item.id}>
                  <input
                    type="checkbox"
                    checked={!!item.returned}
                    onChange={(e) => onChecklist(a, item.id, e.target.checked)}
                  />
                  {item.item_name}
                </label>
              ))}
              <p>Confirm that the student has physically collected all required documents from the Academic Section. This records your account and the confirmation time, then forwards the existing cancellation workflow to IT Cell.</p>
              {a.type !== "Admission cancellation" && <a className="btn secondary full" href={"/api/applications/" + encodeURIComponent(a.id) + "/application.pdf"}><Download size={14} /> Download official application PDF</a>}
              <button
                className="btn primary full"
                disabled={(a.checklist || []).some((x) => !x.returned)}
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
        
          <section className="panel timeline-panel">
            <h2>Activity timeline</h2>
            <p>A record of actions on this application.</p>
            <div className="activity">
              <CheckCircle2 />
              <div>
                <b>Application submitted</b>
                <p>Your application was received and assigned for review.</p>
                <small>{a.date} · 10:42 AM</small>
              </div>
            </div>
            <div className="activity blue">
              <Clock3 />
              <div>
                <b>
                  {a.status === "Completed"
                    ? "Application completed"
                    : steps[a.step - 1] + " · In review"}
                </b>
                <p>Assigned to the relevant office for review.</p>
                <small>Oct 21, 2026 · 09:15 AM</small>
              </div>
            </div>
          </section>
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
function StudentPhotoCard({ a }) {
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
function PaymentForm({ a, onSubmit }) {
  const [open, setOpen] = useState(false);
  const savedAmount = Number(a.fee_amount ?? a.feeAmount ?? 0);
  const amount = savedAmount > 0 ? savedAmount : Number(a.base_fee ?? 3000) + Number(a.hall_fee || 0) + Number(a.library_fee || 0);
  return <section className="panel bkash-payment">
    <div className="bkash-payment-heading"><span className="bkash-mark">bKash</span><span className="bkash-demo-label">DEMO CHECKOUT</span></div>
    <h2>Pay application fee</h2>
    <p>Complete the simulated bKash checkout to continue this application.</p>
    <div className="bkash-fee-breakdown">
      <div><span>Application fee</span><b>৳{Number(a.base_fee ?? 3000).toLocaleString()}</b></div>
      {a.type === "Admission cancellation" && <div><span>Hall clearance dues</span><b>৳{Number(a.hall_fee || 0).toLocaleString()}</b></div>}
      {a.type === "Admission cancellation" && <div><span>Library clearance dues</span><b>৳{Number(a.library_fee || 0).toLocaleString()}</b></div>}
    </div>
    <div className="bkash-amount-row"><span>Total payable</span><b>৳{amount.toLocaleString()}</b></div>
    <button className="btn bkash-pay-button" onClick={() => setOpen(true)}><span className="bkash-button-mark">bKash</span>Pay with bKash</button>
    <small className="bkash-secure-note">Development demo only. No real money is transferred.</small>
    {open && <BkashPaymentModal a={a} amount={amount} onClose={() => setOpen(false)} onComplete={onSubmit} />}
  </section>;
}
function BkashPaymentModal({ a, amount, onClose, onComplete }) {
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
}function LivePhotoCapture({ photos, onChange }) {
  const videoRef = useRef(null),
    [cameraReady, setCameraReady] = useState(false),
    [cameraError, setCameraError] = useState(""),
    [cameraRun, setCameraRun] = useState(0),
    [previews, setPreviews] = useState({});
  useEffect(() => {
    const urls = {};
    for (const angle of livePhotoAngles)
      if (photos[angle.key])
        urls[angle.key] = URL.createObjectURL(photos[angle.key]);
    setPreviews(urls);
    return () => Object.values(urls).forEach(URL.revokeObjectURL);
  }, [photos]);
  useEffect(() => {
    let cancelled = false,
      stream = null;
    setCameraReady(false);
    setCameraError("");
    async function startCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            "Live camera access is not available in this browser. Open UniSheba on localhost or HTTPS.",
          );
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        if (!cancelled) setCameraReady(true);
      } catch (error) {
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
          stream = null;
        }
        if (!cancelled)
          setCameraError(
            error.message ||
              "Could not access the camera. Check browser camera permission and try again.",
          );
      }
    }
    startCamera();
    return () => {
      cancelled = true;
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraRun]);
  const current = livePhotoAngles.find((angle) => !photos[angle.key]);
  function capture() {
    const video = videoRef.current;
    if (!current || !video || !cameraReady) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const context = canvas.getContext("2d");
    if (!context) {
      setCameraError("Unable to capture a camera frame.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) onChange({ ...photos, [current.key]: blob });
        else setCameraError("Could not save this photo. Please try again.");
      },
      "image/jpeg",
      0.9,
    );
  }
  function retakeAll() {
    onChange({ FACE_FRONT: null, FACE_LEFT: null, FACE_RIGHT: null });
    setCameraReady(false);
    setCameraRun((run) => run + 1);
  }
  return (
    <section className="live-capture panel">
      <div className="live-capture-heading">
        <div>
          <h3>Live camera verification</h3>
          <p>
            Capture three clear photos of your face. Photos are uploaded with
            this application for officer review.
          </p>
        </div>
        <span className="camera-required">Required</span>
      </div>
      <div className="camera-viewport">
        <video ref={videoRef} autoPlay playsInline muted />
        <div className="face-guide" aria-hidden="true" />
        {!cameraReady && !cameraError && (
          <div className="camera-state">Starting camera…</div>
        )}
        {cameraError && (
          <div className="camera-state camera-state-error">{cameraError}</div>
        )}
      </div>
      <div className="capture-controls">
        <div className="capture-instruction">
          {current ? (
            <>
              <b>{current.instruction}</b>
              <small>
                {livePhotoAngles.filter((x) => photos[x.key]).length} of 3
                angles captured
              </small>
            </>
          ) : (
            <>
              <b>All three angles captured</b>
              <small>You can retake an individual photo below.</small>
            </>
          )}
        </div>
        <button
          type="button"
          className="btn primary capture-button"
          disabled={!current || !cameraReady}
          onClick={capture}
        >
          <Camera size={16} />
          {current
            ? "Capture " + current.label.replace(" angle", "")
            : "Captured"}
        </button>
        {cameraError && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              setCameraError("");
              setCameraRun((run) => run + 1);
            }}
          >
            Retry camera
          </button>
        )}
      </div>
      <div className="capture-thumbnails">
        {livePhotoAngles.map((angle) => (
          <article
            className={"capture-thumb " + (photos[angle.key] ? "captured" : "")}
            key={angle.key}
          >
            {photos[angle.key] ? (
              <img
                src={previews[angle.key]}
                alt={angle.label + " captured preview"}
              />
            ) : (
              <div className="capture-thumb-empty">
                <Camera size={18} />
              </div>
            )}
            <div>
              <b>
                {angle.key === "FACE_FRONT" ? "Front photo" : angle.label}
                {photos[angle.key] ? " ✓" : ""}
              </b>
              {photos[angle.key] && (
                <button
                  type="button"
                  onClick={() => onChange({ ...photos, [angle.key]: null })}
                >
                  Retake
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      <button type="button" className="retake-all" onClick={retakeAll}>
        Retake all photos and restart camera
      </button>
    </section>
  );
}
function Wizard({
  account,
  existingApplication,
  stage,
  setStage,
  mode,
  setMode,
  reason,
  setReason,
  cancel,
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
    ? ["Certified financial hardship certificate"]
    : reason === "Own illness"
      ? ["Medical certificate", "Prescription"]
      : ["Exam admit card", "Controller of Examinations failure letter"];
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
      <button className="back" onClick={cancel}>
        ← Back to overview
      </button>
      <Head
        eyebrow="GET STARTED"
        title="Start an application"
        sub="Tell us what you need. We’ll guide you through each step."
      />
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
              <p>Step {stage} of 4 · Your progress is saved as you go</p>
            </div>
            <b>STEP 0{stage} / 04</b>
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
              <div className="window">
                <Clock3 />
                <span>
                  <b>
                    {windowState === null
                      ? "Checking re-admission window…"
                      : windowState.isOpen
                        ? "Re-admission window is open"
                        : "Re-admission applications are closed"}
                  </b>
                  <small>
                    {windowState === null
                      ? "Checking configured dates…"
                      : windowState.window?.start || windowState.window?.end
                        ? `Configured: ${windowState.window.start || "open"} to ${windowState.window.end || "open"}`
                        : windowState.isOpen
                          ? "No date restrictions are configured."
                          : "Contact the administrator to open applications."}
                  </small>
                </span>
              </div>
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
                    {mode === "Re-admission"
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
              {documentFields.map((x) => {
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
          <div className="wizard-footer">
            <button
              className="btn secondary"
              onClick={() => (stage === 1 ? cancel() : setStage(stage - 1))}
            >
              {stage === 1 ? "Save as draft" : "Back"}
            </button>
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
          <div className="side-help">
            <ShieldCheck />
            <b>Secure by design</b>
            <p>
              Your data is only shared with the officers processing your
              request.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
function Officer({ apps, role, open, notify }) {
  return (
    <>
      <Head
        eyebrow={`${role.toUpperCase()} WORKSPACE`}
        title="Officer dashboard"
        sub="Review and process student applications assigned to your office."
        action={
          <button className="btn secondary">
            <CalendarDays /> October 25, 2026
          </button>
        }
      />
      <div className="stats">
        <Stat
          icon={Clock3}
          title="Awaiting review"
          value={apps.length}
          note="In your current queue"
          color="amber"
        />
        <Stat
          icon={CheckCircle2}
          title="Completed today"
          value="12"
          note="Across your office"
          color="green"
        />
        <Stat
          icon={Files}
          title="Average turnaround"
          value="1.8d"
          note="This month"
          color="blue"
        />
      </div>
      <div className="section-title">
        <div>
          <h2>Your review queue</h2>
          <p>Applications requiring your attention</p>
        </div>
        <button className="btn secondary">
          <SlidersHorizontal /> Filters
        </button>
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
function Help() {
  return (
    <>
      <Head
        eyebrow="WE’RE HERE TO HELP"
        title="Help & support"
        sub="Find answers and get help with your university applications."
      />
      <div className="help-grid">
        <section className="panel">
          <CircleHelp />
          <h2>Frequently asked questions</h2>
          <p>
            <b>How long does an application take?</b>
            <br />
            Most requests are processed within 5–7 business days.
          </p>
          <p>
            <b>Where do I pay the fee?</b>
            <br />
            Use the official bKash checkout. Application progress changes only after bKash verifies the payment.
          </p>
          <p>
            <b>How do I collect my documents?</b>
            <br />
            Bring your final clearance slip to Academy, Room 308.
          </p>
        </section>
        <section className="panel">
          <UserRound />
          <h2>Contact the support team</h2>
          <p>Need help with an application or account? Our team can help.</p>
          <a className="btn primary" href="mailto:help@uniclear.edu">
            Email student support →
          </a>
        </section>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
