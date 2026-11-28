export const cancelSteps = [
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
  ];
export const readSteps = ["Application & payment", "Dean review", "Completed / rejected"];
export const roleNames = {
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
export const livePhotoAngles = [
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
export function defaultCancellationStatement({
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
export function defaultReadmissionStatement({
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
export function defaultReadmissionGuardianStatement({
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
export function toUi(x, account) {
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
