import {
  pool,
  query,
  audit,
  usesSplitAccounts,
  bcrypt,
  z,
  crypto,
  path,
  PDFDocument,
  QRCode,
  issueToken,
  setSession,
  workflows,
  docsByReason,
  returnedDocs,
  cancellationReasons,
  readmissionReasons,
  sendNotice,
  uploadDir,
  upload,
  authLimit,
  rolesList,
  respondError,
  schema,
  notify,
  ownedApplication,
  createSteps,
  setStep,
  status,
  statusFor,
  advanceWorkflow,
  createBkashPayment,
  verifyBkashPayment,
} from "../utils/controller-context.js";

export const api_health_1 = async (req, res) => {
  try {
    await query("SELECT 1");
    res.json({ ok: true, service: "UniClear API", database: "connected" });
  } catch (e) {
    res.status(503).json({
      ok: false,
      service: "UniClear API",
      database: "unavailable",
      error: "Check MySQL configuration.",
    });
  }
};
export const api_readmission_window_2 = async (req, res) => {
  const row = (
    await query(
      "SELECT setting_value FROM app_settings WHERE setting_key='readmission_window'",
    )
  )[0];
  const window = row
    ? typeof row.setting_value === "string"
      ? JSON.parse(row.setting_value)
      : row.setting_value
    : { start: null, end: null };
  const now = new Date();
  res.json({
    window,
    isOpen:
      (!window.start || now >= new Date(window.start)) &&
      (!window.end || now <= new Date(window.end)),
  });
};
export const api_applications_7 = async (req, res) => {
  const parsed = schema({
    type: z.enum(["CANCELLATION", "READMISSION"]),
    reason: z.string().min(2).max(255),
    applicationText: z.string().max(10000).optional(),
    guardianText: z.string().max(10000).optional(),
    session: z.string().max(32).optional(),
    faculty: z.string().max(120).optional(),
    department: z.string().max(120).optional(),
    hall: z.string().max(120).optional(),
    phone: z.string().max(32).optional(),
    studentId: z.string().trim().max(50).optional(),
    fatherName: z.string().trim().max(120).optional(),
    motherName: z.string().trim().max(120).optional(),
  }).safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: parsed.error.issues[0].message });
  const d = parsed.data,
    allowedReasons =
      d.type === "CANCELLATION" ? cancellationReasons : readmissionReasons;
  if (!allowedReasons.includes(d.reason))
    return res
      .status(400)
      .json({ error: "Select a valid reason for this application type." });
  try {
    if (d.type === "READMISSION") {
      const w = (
        await query(
          "SELECT setting_value FROM app_settings WHERE setting_key='readmission_window'",
        )
      )[0]?.setting_value;
      if (w) {
        const win = typeof w === "string" ? JSON.parse(w) : w;
        const now = new Date();
        if (
          (win.start && now < new Date(win.start)) ||
          (win.end && now > new Date(win.end))
        )
          return res
            .status(403)
            .json({ error: "The re-admission application window is closed." });
      }
    }
    const studentInfo = (
        await query(
          "SELECT name,student_id,father_name,mother_name,active_session,faculty,department,hall,phone FROM account_profiles WHERE id=?",
          [req.user.sub],
        )
      )[0];
    const fees=(await query('SELECT hall_fee,library_fee FROM student_fees WHERE student_id=?',[req.user.sub]))[0]||{hall_fee:0,library_fee:0};
    const baseFee=3000;
    const hallFee=d.type==='CANCELLATION'?Number(fees.hall_fee):0;
    const libraryFee=d.type==='CANCELLATION'?Number(fees.library_fee):0;
    const feeAmount=baseFee+hallFee+libraryFee;
        
    const c = await pool.getConnection();
    let id;
    try {
      await c.beginTransaction();
      const [ins] = await c.execute(
        "INSERT INTO applications(type,student_id,student_id_card,father_name,mother_name,reason,application_text,guardian_text,session_name,faculty,department,hall,phone,status,current_step,base_fee,hall_fee,library_fee,fee_amount,fee_waived) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [
          d.type,
          req.user.sub,
          studentInfo.student_id || d.studentId?.trim() || null,
          studentInfo.father_name || d.fatherName?.trim() || null,
          studentInfo.mother_name || d.motherName?.trim() || null,
          d.reason,
          d.applicationText?.trim() ||
            "I, " +
              studentInfo.name +
              ", respectfully request " +
              (d.type === "CANCELLATION"
                ? "cancellation of my admission"
                : "re-admission") +
              " to the University.",
          d.type === "READMISSION"
            ? d.guardianText?.trim() ||
              "I, as the guardian of " +
                studentInfo.name +
                ", support this re-admission request and confirm the information provided is correct."
            : null,
          d.session || studentInfo.active_session || null,
          d.faculty || studentInfo.faculty || null,
          d.department || studentInfo.department || null,
          d.hall || studentInfo.hall || null,
          d.phone || studentInfo.phone || null,
          d.type === "CANCELLATION" ? "SUBMITTED" : "DRAFT_PAYMENT",
          d.type === "CANCELLATION" ? "DEAN" : "PAYMENT",
          baseFee,
          hallFee,
          libraryFee,
          feeAmount,
          false,
        ],
      );
      id = ins.insertId;
      const appId = `${d.type === "CANCELLATION" ? "CAN" : "RAD"}-${new Date().getFullYear()}-${String(id).padStart(6, "0")}`;
      await c.execute("UPDATE applications SET app_id=? WHERE id=?", [
        appId,
        id,
      ]);
      await c.execute(
        `UPDATE ${usesSplitAccounts?'student_details':'users'} SET active_session=COALESCE(NULLIF(?,''),active_session),faculty=COALESCE(NULLIF(?,''),faculty),department=COALESCE(NULLIF(?,''),department),hall=COALESCE(NULLIF(?,''),hall),phone=COALESCE(NULLIF(?,''),phone) WHERE id=?`,
        [
          d.session || null,
          d.faculty || null,
          d.department || null,
          d.hall || null,
          d.phone || null,
          req.user.sub,
        ],
      );
      await createSteps(c, id, d.type);
      for (const item of returnedDocs)
        if (d.type === "CANCELLATION")
          await c.execute(
            "INSERT INTO document_checklist(application_id,item_name) VALUES(?,?)",
            [id, item],
          );
      const [firstRows] = await c.execute(
        "SELECT step_key,parallel_group FROM workflow_steps WHERE application_id=? AND status='PENDING' ORDER BY position_no,id LIMIT 1",
        [id],
      );
      if (firstRows[0]) {
        const first = firstRows[0],
          parallel = first.parallel_group === "CLEARANCE",
          stepKey = parallel ? "CLEARANCE" : first.step_key;
        await c.execute("UPDATE applications SET current_step=? WHERE id=?", [
          stepKey,
          id,
        ]);
        if (parallel)
          await c.execute(
            "UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND parallel_group='CLEARANCE' AND status='PENDING'",
            [id],
          );
        else
          await c.execute(
            "UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND step_key=? AND status='PENDING'",
            [id, first.step_key],
          );
      }
      await c.commit();
      await audit({
        userId: req.user.sub,
        applicationId: id,
        action: "APPLICATION_SUBMITTED",
        newStatus: d.type === "CANCELLATION" ? "SUBMITTED" : "DRAFT_PAYMENT",
        ip: req.ip,
      });
      res.status(201).json({
        appId,
        id,
        status: d.type === "CANCELLATION" ? "SUBMITTED" : "DRAFT_PAYMENT",
        currentStep: d.type === "CANCELLATION" ? "DEAN" : "PAYMENT",
        baseFee,
        hallFee,
        libraryFee,
        feeAmount,
      });
    } catch (e) {
      await c.rollback();
      throw e;
    } finally {
      c.release();
    }
  } catch (e) {
    respondError(res, e);
  }
};
export const api_applications_my_8 = async (req, res) => {
  const rows = await query(
    "SELECT app_id,type,reason,status,current_step,fee_amount,fee_waived,created_at,updated_at FROM applications WHERE student_id=? ORDER BY created_at DESC",
    [req.user.sub],
  );
  res.json({ applications: rows });
};
export const api_applications_appid_9 = async (req, res) => {
  const item = await ownedApplication(req, req.params.appId);
  if (!item) return res.status(404).json({ error: "Application not found." });
  const student = (await query("SELECT id,name,student_id,student_uuid,photo_path,roll_no,email,phone,father_name,mother_name,guardian_phone,faculty,department,hall,active_session,created_at FROM account_profiles WHERE id=?", [item.student_id]))[0];
  const steps = await query(
    "SELECT step_key,title,role_required,position_no,parallel_group,status,remark,acted_at,acted_by FROM workflow_steps WHERE application_id=? ORDER BY position_no,id",
    [item.id],
  );
  const documents = await query(
    "SELECT id,category,original_name,mime_type,created_at FROM documents WHERE application_id=? ORDER BY created_at",
    [item.id],
  );
  const payment =
    (
      await query(
        "SELECT amount,bank_name,transaction_ref,status,remark,created_at FROM payments WHERE application_id=? ORDER BY id DESC LIMIT 1",
        [item.id],
      )
    )[0] || null;
  const expectedPaymentAmount = Number(item.fee_amount) > 0
    ? Number(item.fee_amount)
    : Number(item.base_fee || 3000) + Number(item.hall_fee || 0) + Number(item.library_fee || 0);
  const paymentCompleted = item.type === "CANCELLATION"
    && !item.fee_waived
    && payment?.status === "VERIFIED"
    && Math.abs(Number(payment.amount) - expectedPaymentAmount) < 0.01;
  const showPaymentCompleted = paymentCompleted && ["HALL", "LIBRARY", "REGISTRAR"].includes(req.user.role);
  const paymentForRole = req.user.role === "DEAN" && !paymentCompleted ? null : payment;
  const checklist = await query(
    "SELECT id,item_name,returned,returned_at FROM document_checklist WHERE application_id=?",
    [item.id],
  );
  const registerEntry =
    (
      await query(
        "SELECT serial_no,entry_date,remark FROM register_entries WHERE application_id=?",
        [item.id],
      )
    )[0] || null;
  const slip =
    (
      await query(
        "SELECT status slip_status,issued_at,verify_token FROM clearance_slips WHERE application_id=?",
        [item.id],
      )
    )[0] || null;
  res.json({
    application: item,
    student,
    steps,
    documents,
    payment: paymentForRole,
    ...(showPaymentCompleted ? { paymentCompleted: true } : {}),
    checklist,
    registerEntry,
    slip,
  });
};
export const api_applications_appid_student_photo_42 = async (req, res) => {
  const item = await ownedApplication(req, req.params.appId);
  if (!item) return res.status(404).json({ error: "Application not found." });
  const photo = (await query("SELECT photo_path FROM account_profiles WHERE id=?", [item.student_id]))[0]?.photo_path;
  if (!photo) return res.status(404).json({ error: "Student photograph not found." });
  return res.sendFile(path.join(uploadDir, path.basename(photo)));
};
export const api_applications_appid_payment_receipt_43 = async (req, res) => {
  const item = await ownedApplication(req, req.params.appId);
  if (!item) return res.status(404).json({ error: "Application not found." });
  const payment = (await query("SELECT amount,bank_name,transaction_ref,status,created_at FROM payments WHERE application_id=? AND status='VERIFIED' ORDER BY id DESC LIMIT 1", [item.id]))[0];
  if (!payment) return res.status(404).json({ error: "Verified payment receipt is not available yet." });
  const student = (await query("SELECT name,student_id FROM account_profiles WHERE id=?", [item.student_id]))[0];
  const pdf = new PDFDocument({ size: "A4", margin: 56 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${item.app_id}-payment-receipt.pdf"`);
  pdf.pipe(res);
  pdf.fontSize(20).fillColor("#174d42").text("UniSheba · bKash Payment Receipt", { align: "center" });
  pdf.moveDown(1.5).fontSize(12).fillColor("#172c29").text(`Application ID: ${item.app_id}\nApplicant: ${student.name}\nStudent ID: ${student.student_id || item.student_id_card || "—"}\nPayment status: VERIFIED\nPayment channel: ${payment.bank_name}\nTransaction reference: ${payment.transaction_ref}\nAmount paid: BDT ${payment.amount}\nPaid at: ${payment.created_at}`);
  pdf.moveDown().fontSize(10).fillColor("#62736b").text(`Fee snapshot — Application: BDT ${item.base_fee}; Hall: BDT ${item.hall_fee}; Library: BDT ${item.library_fee}; Total: BDT ${item.fee_amount}.`);
  pdf.end();
};
export const api_applications_appid_application_pdf_10 = async (req, res) => {
  const item = await ownedApplication(req, req.params.appId);
  if (!item) return res.status(404).json({ error: "Application not found." });
  const student = (
    await query(
      "SELECT name,roll_no,student_id,student_uuid,email,phone,active_session,faculty,department,hall,photo_path FROM account_profiles WHERE id=?",
      [item.student_id],
    )
  )[0];
  const docs = await query(
    "SELECT category,original_name,stored_name,mime_type FROM documents WHERE application_id=? ORDER BY id",
    [item.id],
  );
  const pdf = new PDFDocument({ size: "A4", margin: 48 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="' + item.app_id + '-application.pdf"',
  );
  pdf.pipe(res);
  pdf
    .fontSize(18)
    .fillColor("#174d42")
    .text("UNIVERSITY STUDENT SERVICES", { align: "center" });
  pdf
    .moveDown(0.4)
    .fontSize(15)
    .fillColor("#18352f")
    .text(
      item.type === "CANCELLATION"
        ? "Admission Cancellation Application"
        : "Re-admission Application",
      { align: "center" },
    );
  pdf
    .moveDown()
    .fontSize(11)
    .fillColor("#172c29")
    .text(
      "To: The Registrar\nApplication ID: " +
        item.app_id +
        "\nDate: " +
        item.created_at +
        "\n\nStudent: " +
        student.name +
        "\nAdmission roll: " +
        student.roll_no +
        "\nSession: " +
        (item.session_name || student.active_session || "—") +
        "\nFaculty / Department: " +
        (item.faculty || student.faculty || "—") +
        " / " +
        (item.department || student.department || "—") +
        "\nHall: " +
        (item.hall || student.hall || "—") +
        "\nMobile: " +
        (item.phone || student.phone || "—") +
        "\nEmail: " +
        student.email +
        "\nReason: " +
        item.reason +
        "\n\nApplication statement\n" +
        (item.application_text || "No statement supplied."),
    );
  if (item.type === "READMISSION")
    pdf
      .moveDown()
      .text(
        "\nGuardian statement\n" +
          (item.guardian_text || "No guardian statement supplied."),
      );
  if (item.type === "CANCELLATION") {
    const payment = (await query("SELECT transaction_ref,status,amount FROM payments WHERE application_id=? AND status='VERIFIED' ORDER BY id DESC LIMIT 1", [item.id]))[0];
    const approvals = await query("SELECT ws.title,ws.status,ws.acted_at,u.name officer_name FROM workflow_steps ws LEFT JOIN account_profiles u ON u.id=ws.acted_by WHERE ws.application_id=? ORDER BY ws.position_no,ws.id", [item.id]);
    pdf.moveDown().fontSize(12).fillColor("#174d42").text("Identity and approval record");
    pdf.fontSize(10).fillColor("#172c29").text(`Student ID: ${student.student_id || item.student_id_card || "—"}\nUnique UUID: ${student.student_uuid || "—"}\nFather: ${item.father_name || "—"}\nMother: ${item.mother_name || "—"}\nBase fee: BDT ${item.base_fee}\nHall fee: BDT ${item.hall_fee}\nLibrary fee: BDT ${item.library_fee}\nTotal fee: BDT ${item.fee_amount}\nPayment: ${payment ? `${payment.status} · ${payment.transaction_ref} · BDT ${payment.amount}` : "Not paid"}`);
    pdf.moveDown().fontSize(12).fillColor("#174d42").text("Approval history");
    for (const approval of approvals) pdf.fontSize(10).fillColor("#172c29").text(`${approval.title}: ${approval.status}${approval.officer_name ? ` · ${approval.officer_name}` : ""}${approval.acted_at ? ` · ${approval.acted_at}` : ""}`);
    const faceDocs=docs.filter(d=>d.category.startsWith("Live Verification")&&d.mime_type.startsWith("image/"));
    for(const photo of faceDocs){try{pdf.moveDown(0.5).fontSize(10).text(photo.category);pdf.image(path.join(uploadDir,path.basename(photo.stored_name)),{fit:[180,120]});}catch{}}
    if(student.photo_path){try{pdf.moveDown(0.5).fontSize(10).text("Student photograph");pdf.image(path.join(uploadDir,path.basename(student.photo_path)),{fit:[100,100]});}catch{}}
  }
  pdf.moveDown().fontSize(12).text("Supporting documents");
  if (docs.length)
    for (const d of docs)
      pdf.fontSize(10).text("- " + d.category + " — " + d.original_name);
  else pdf.fontSize(10).text("No documents uploaded.");
  pdf
    .moveDown()
    .fontSize(9)
    .fillColor("#62736b")
    .text("This application is digitally generated by UniClear.");
  pdf.end();
};
export const api_applications_appid_11 = async (req, res) => {
  const item = await ownedApplication(req, req.params.appId);
  if (!item || item.status !== "DRAFT")
    return res.status(404).json({ error: "Editable draft not found." });
  const d = schema({
    reason: z.string().min(2).max(255).optional(),
    applicationText: z.string().max(10000).optional(),
    guardianText: z.string().max(10000).optional(),
  }).parse(req.body);
  await query(
    "UPDATE applications SET reason=COALESCE(?,reason),application_text=COALESCE(?,application_text),guardian_text=COALESCE(?,guardian_text) WHERE id=?",
    [
      d.reason ?? null,
      d.applicationText ?? null,
      d.guardianText ?? null,
      item.id,
    ],
  );
  res.json({ ok: true });
};
export const api_applications_appid_documents_12 = async (req, res) => {
  try {
    const item = await ownedApplication(req, req.params.appId);
    if (!item) {
      if (req.file)
        await import("node:fs/promises").then((fs) =>
          fs.unlink(req.file.path).catch(() => {}),
        );
      return res.status(404).json({ error: "Application not found." });
    }
    if (!req.file)
      return res.status(400).json({ error: "Choose a file to upload." });
    const category = String(req.body.category || "Supporting document").slice(
      0,
      80,
    );
    const r = await query(
      "INSERT INTO documents(application_id,uploaded_by,category,original_name,stored_name,mime_type) VALUES(?,?,?,?,?,?)",
      [
        item.id,
        req.user.sub,
        category,
        path.basename(req.file.originalname),
        req.file.filename,
        req.file.mimetype,
      ],
    );
    await audit({
      userId: req.user.sub,
      applicationId: item.id,
      action: "DOCUMENT_UPLOADED",
      newStatus: category,
      ip: req.ip,
    });
    res
      .status(201)
      .json({ id: r.insertId, category, originalName: req.file.originalname });
  } catch (e) {
    respondError(res, e);
  }
};
export const api_documents_id_download_13 = async (req, res) => {
  const d = (
    await query(
      "SELECT d.*,a.student_id,a.app_id FROM documents d JOIN applications a ON a.id=d.application_id WHERE d.id=?",
      [req.params.id],
    )
  )[0];
  if (!d) return res.status(404).json({ error: "File not found." });
  if (
    req.user.role === "STUDENT" &&
    Number(d.student_id) !== Number(req.user.sub)
  )
    return res.status(404).json({ error: "File not found." });
  if (
    req.user.role !== "STUDENT" &&
    req.user.role !== "SUPER_ADMIN" &&
    !(await ownedApplication(req, d.app_id))
  )
    return res.status(404).json({ error: "File not found." });
  res.download(path.join(uploadDir, d.stored_name), d.original_name);
};
export const api_applications_appid_payment_14 = async (req, res) => {
  const item = (
    await query("SELECT * FROM applications WHERE app_id=? AND student_id=?", [
      req.params.appId,
      req.user.sub,
    ])
  )[0];
  if (!item) return res.status(404).json({ error: "Application not found." });
  const totalDue = Number(item.fee_amount) > 0
    ? Number(item.fee_amount)
    : Number(item.base_fee || 3000) + Number(item.hall_fee || 0) + Number(item.library_fee || 0);
  if (item.current_step !== "PAYMENT" || item.fee_waived) {
    const previousPayment = (await query(
      "SELECT amount,transaction_ref,status FROM payments WHERE application_id=? AND status='VERIFIED' ORDER BY id DESC LIMIT 1",
      [item.id],
    ))[0];
    // A retry after a successful checkout is safe: never create a second charge.
    if (previousPayment && Number(previousPayment.amount) === totalDue)
      return res.json({ ok:true,demo:true,alreadyPaid:true,status:item.status,nextStep:item.current_step,transactionRef:previousPayment.transaction_ref,amount:Number(previousPayment.amount) });
    if (item.current_step !== "PAYMENT") {
      const recorded = previousPayment
        ? ` A verified payment of ৳${Number(previousPayment.amount).toLocaleString()} is recorded, while this application's fee is ৳${totalDue.toLocaleString()}.`
        : "";
      return res.status(409).json({ error: `This application has already moved to ${item.current_step}.${recorded} Refresh the application before trying again.` });
    }
    return res.status(409).json({ error: "Payment is not required at this step." });
  }
  const [paymentStep] = await query(
    "SELECT status FROM workflow_steps WHERE application_id=? AND step_key='PAYMENT'",
    [item.id],
  );
  if (!paymentStep || !["PENDING", "IN_PROGRESS"].includes(paymentStep.status))
    return res.status(409).json({ error: "The payment step is not open." });
  const paymentMode = process.env.BKASH_MODE || (process.env.NODE_ENV === "production" ? "live" : "demo");
  if (paymentMode === "demo") {
    if (process.env.NODE_ENV === "production")
      return res.status(403).json({ error: "Demo bKash payments are disabled in production." });
    const parsed = schema({
      amount: z.number().int().positive().optional(),
      senderNumber: z.string().trim().regex(/^01[3-9]\d{8}$/),
      otp: z.string().regex(/^\d{6}$/),
      pin: z.string().regex(/^\d{5}$/),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Enter a valid number, 6-digit demo OTP, and 5-digit demo PIN." });
    if (parsed.data.otp !== "123456" || parsed.data.pin !== "12345")
      return res.status(401).json({ error: "Demo payment verification failed. Use OTP 123456 and PIN 12345." });
    // The browser only displays the payable amount. Always record the amount
    // calculated from the server-side application snapshot above.
    const c = await pool.getConnection();
    const transactionRef = "BKS" + crypto.randomBytes(5).toString("hex").toUpperCase();
    const maskedSender = parsed.data.senderNumber.slice(0, 3) + "******" + parsed.data.senderNumber.slice(-2);
    let nextStep, newStatus;
    try {
      await c.beginTransaction();
      const [locked] = await c.execute("SELECT * FROM applications WHERE id=? AND student_id=? FOR UPDATE", [item.id, req.user.sub]);
      const current = locked[0];
      if (!current || current.current_step !== "PAYMENT") throw Object.assign(new Error("Another payment confirmation already advanced this application. Refresh the application before trying again."), { status: 409 });
      await c.execute("UPDATE payments SET status='REJECTED',remark='Replaced by a newer demo checkout' WHERE application_id=? AND status='PENDING'", [item.id]);
      await c.execute("INSERT INTO payments(application_id,amount,bank_name,transaction_ref,receipt_path,status,remark) VALUES(?,?,'bKash',?,'BKASH_DEMO_RECEIPT','VERIFIED',?)", [item.id, totalDue, transactionRef, `DEMO payment from ${maskedSender}`]);
      await c.execute("UPDATE workflow_steps SET status='APPROVED',acted_by=NULL,remark='DEMO bKash payment verified',acted_at=NOW() WHERE application_id=? AND step_key='PAYMENT' AND status IN ('PENDING','IN_PROGRESS')", [item.id]);
      if (item.type === 'CANCELLATION') {
        // Legacy rows may still have both clearance stages active from the former parallel flow.
        await c.execute("UPDATE workflow_steps SET status='PENDING' WHERE application_id=? AND step_key='LIBRARY' AND status='IN_PROGRESS'", [item.id]);
        await c.execute("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND step_key='HALL' AND status='PENDING'", [item.id]);
        nextStep = 'HALL';
        newStatus = statusFor(item.type, nextStep);
      } else {
        const [pending] = await c.execute("SELECT step_key,parallel_group FROM workflow_steps WHERE application_id=? AND status IN ('PENDING','IN_PROGRESS') ORDER BY position_no,id LIMIT 1", [item.id]);
        const parallelClearance = pending[0]?.parallel_group === 'CLEARANCE';
        nextStep = pending[0] ? (parallelClearance ? 'CLEARANCE' : pending[0].step_key) : "COMPLETED";
        newStatus = pending[0] ? statusFor(item.type, nextStep) : "COMPLETED";
        if (parallelClearance) await c.execute("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND parallel_group='CLEARANCE' AND status='PENDING'", [item.id]);
        else if (pending[0]) await c.execute("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND step_key=? AND status='PENDING'", [item.id, nextStep]);
      }
      await c.execute("UPDATE applications SET current_step=?,status=? WHERE id=?", [nextStep,newStatus,item.id]);
      await c.execute("INSERT INTO audit_logs(user_id,application_id,action,old_status,new_status,remark,ip_address) VALUES(?,?,'BKASH_DEMO_PAYMENT',?,?,?,?)", [req.user.sub,item.id,current.status,newStatus,`DEMO transaction ${transactionRef} from ${maskedSender}`,req.ip]);
      await c.commit();
    } catch (error) {
      await c.rollback().catch(()=>{});
      return res.status(error.status || 500).json({ error: error.status ? error.message : "Could not record demo payment." });
    } finally { c.release(); }
    await notify(req.user.sub,item.app_id,`DEMO bKash payment verified. Transaction ID: ${transactionRef}.`);
    return res.status(201).json({ ok:true,demo:true,status:newStatus,nextStep,transactionRef,amount:totalDue });
  }
  if (paymentMode !== "live") return res.status(503).json({ error: "Set BKASH_MODE=demo or BKASH_MODE=live in .env." });
  const existing = (
    await query("SELECT gateway_url,status FROM payments WHERE application_id=? AND status='PENDING' ORDER BY id DESC LIMIT 1", [item.id])
  )[0];
  if (existing?.gateway_url)
    return res.json({ ok: true, paymentURL: existing.gateway_url, amount: totalDue });
  try {
    const callbackURL = process.env.BKASH_CALLBACK_URL;
    if (!callbackURL) throw Object.assign(new Error("Set BKASH_CALLBACK_URL to the publicly reachable API callback URL in .env."), { status: 503 });
    const checkout = await createBkashPayment({
      amount: totalDue,
      invoice: item.app_id,
      payerReference: String(req.user.sub),
      callbackURL,
    });
    const paymentID = String(checkout.paymentID || "");
    const paymentURL = String(checkout.bkashURL || checkout.paymentCreateURL || "");
    if (!paymentID || !paymentURL)
      throw Object.assign(new Error("bKash did not return a checkout URL."), { status: 502 });
    await query("UPDATE payments SET status='REJECTED',remark='Replaced by a newer checkout' WHERE application_id=? AND status='PENDING'", [item.id]);
    await query("INSERT INTO payments(application_id,amount,bank_name,transaction_ref,receipt_path,status,remark,gateway_url) VALUES(?,?,'bKash',?,NULL,'PENDING','Awaiting verified bKash callback',?)", [item.id, totalDue, paymentID, paymentURL]);
    await audit({ userId: req.user.sub, applicationId: item.id, action: "BKASH_CHECKOUT_STARTED", oldStatus: item.status, newStatus: item.status, remark: `Checkout initiated for ${item.app_id}`, ip: req.ip });
    return res.status(201).json({ ok: true, paymentURL, amount: totalDue });
  } catch (error) {
    console.error("bKash checkout initiation failed:", error.message);
    return respondError(res, error);
  }
};

export const api_payments_bkash_callback_40 = async (req, res) => {
  const paymentID = String(req.query.paymentID || "");
  const callbackStatus = String(req.query.status || "").toLowerCase();
  const resultURL = (outcome, appId) => `${(process.env.CLIENT_ORIGIN || "http://localhost:5173").replace(/\/$/, "")}/?payment=${outcome}${appId ? `&appId=${encodeURIComponent(appId)}` : ""}`;
  if (!paymentID) return res.redirect(303, resultURL("failed"));
  if (callbackStatus !== "success") {
    const pending = (await query("SELECT a.app_id,p.id FROM payments p JOIN applications a ON a.id=p.application_id WHERE p.transaction_ref=? AND p.bank_name='bKash' AND p.status='PENDING'", [paymentID]))[0];
    if (pending) await query("UPDATE payments SET status='REJECTED',gateway_url=NULL,remark='Checkout cancelled or failed by payer' WHERE id=?", [pending.id]);
    return res.redirect(303, resultURL("failed", pending?.app_id));
  }
  let provider;
  try {
    provider = await verifyBkashPayment(paymentID);
  } catch (error) {
    console.error("bKash callback verification failed:", error.message);
    return res.redirect(303, resultURL("failed"));
  }
  if (provider.transactionStatus !== "Completed") return res.redirect(303, resultURL("failed"));
  const c = await pool.getConnection();
  let userId, appId;
  try {
    await c.beginTransaction();
    const [rows] = await c.execute("SELECT p.id payment_id,p.amount,p.status payment_status,a.* FROM payments p JOIN applications a ON a.id=p.application_id WHERE (p.transaction_ref=? OR p.remark LIKE CONCAT('%paymentID ',?,'%')) AND p.bank_name='bKash' FOR UPDATE", [paymentID, paymentID]);
    const item = rows[0];
    if (!item) { await c.rollback(); return res.redirect(303, resultURL("failed")); }
    if (item.payment_status === "VERIFIED") { await c.commit(); return res.redirect(303, resultURL("success", item.app_id)); }
    if (item.payment_status !== "PENDING" || item.current_step !== "PAYMENT" || Number(provider.amount) !== Number(item.amount) || String(provider.trxID || "") === "") {
      await c.rollback();
      return res.redirect(303, resultURL("failed"));
    }
    let next, nextStatus;
    await c.execute("UPDATE payments SET status='VERIFIED',transaction_ref=?,receipt_path='BKASH_DIGITAL_RECEIPT',remark=?,gateway_url=NULL WHERE id=?", [String(provider.trxID), 'Verified by bKash provider; paymentID ' + paymentID, item.payment_id]);
    await c.execute("UPDATE workflow_steps SET status='APPROVED',acted_by=NULL,remark='Verified by bKash provider',acted_at=NOW() WHERE application_id=? AND step_key='PAYMENT' AND status IN ('PENDING','IN_PROGRESS')", [item.id]);
    if (item.type === 'CANCELLATION') {
      await c.execute("UPDATE workflow_steps SET status='PENDING' WHERE application_id=? AND step_key='LIBRARY' AND status='IN_PROGRESS'", [item.id]);
      await c.execute("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND step_key='HALL' AND status='PENDING'", [item.id]);
      next = 'HALL';
      nextStatus = statusFor(item.type, next);
    } else {
      const [pendingSteps] = await c.execute("SELECT step_key,parallel_group FROM workflow_steps WHERE application_id=? AND status IN ('PENDING','IN_PROGRESS') ORDER BY position_no,id LIMIT 1", [item.id]);
      const parallelClearance = pendingSteps[0]?.parallel_group === 'CLEARANCE';
      next = parallelClearance ? 'CLEARANCE' : (pendingSteps[0]?.step_key || 'COMPLETED');
      nextStatus = pendingSteps[0] ? statusFor(item.type, next) : 'COMPLETED';
      if (parallelClearance) await c.execute("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND parallel_group='CLEARANCE' AND status='PENDING'", [item.id]);
      else if (pendingSteps[0]) await c.execute("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND step_key=? AND status='PENDING'", [item.id, next]);
    }
    await c.execute("UPDATE applications SET status=?,current_step=? WHERE id=?", [nextStatus, next, item.id]);
    await c.execute("INSERT INTO audit_logs(user_id,application_id,action,old_status,new_status,remark,ip_address) VALUES(?,?,?,?,?,?,?)", [null,item.id,"BKASH_PAYMENT_VERIFIED",item.status,nextStatus,`Provider verified transaction ${provider.trxID} (${item.amount} BDT)`,req.ip]);
    userId = item.student_id; appId = item.app_id;
    await c.commit();
  } catch (error) {
    await c.rollback().catch(() => {});
    console.error("Could not record verified bKash payment:", error.message);
    return res.redirect(303, resultURL("failed"));
  } finally { c.release(); }
  try { await notify(userId, appId, `bKash payment verified. Transaction ID: ${provider.trxID}. Your application has moved to ${appId.startsWith("RAD-") ? "Dean review" : "Hall clearance"}.`); } catch (error) { console.error("Payment notification failed:", error.message); }
  return res.redirect(303, resultURL("success", appId));
};
export const api_verify_token_23 = async (req, res) => {
  const row = (
    await query(
      "SELECT s.status,s.issued_at,u.name FROM clearance_slips s JOIN applications a ON a.id=s.application_id JOIN account_profiles u ON u.id=a.student_id WHERE s.verify_token=? OR s.verify_code=?",
      [req.params.token, req.params.token],
    )
  )[0];
  if (!row) return res.status(404).json({ status: "INVALID" });
  res.json({
    status: row.status,
    maskedName: row.name
      .split(/\s+/)
      .map((w, i) => (i === 0 ? w.slice(0, 2) + "***" : w[0] + "***"))
      .join(" "),
    issuedAt: row.issued_at,
  });
};
export const api_applications_appid_slip_pdf_24 = async (req, res) => {
  const item = await ownedApplication(req, req.params.appId);
  if (!item) return res.status(404).json({ error: "Application not found." });
  if (item.type !== "CANCELLATION")
    return res.status(404).json({ error: "Final clearance slips are only available for Admission Cancellation." });
  const slip = (
    await query(
      "SELECT verify_token,verify_code,status,issued_at FROM clearance_slips WHERE application_id=?",
      [item.id],
    )
  )[0];
  if (!slip || slip.status === "REVOKED")
    return res
      .status(404)
      .json({ error: "Final clearance slip is not available." });
  const user = (
      await query(
        "SELECT name,roll_no,active_session,faculty,department FROM account_profiles WHERE id=?",
        [item.student_id],
      )
    )[0],
    steps = await query(
      "SELECT step_key,title,status,acted_by,acted_at FROM workflow_steps WHERE application_id=? ORDER BY position_no,id",
      [item.id],
    ),
    entry = (
      await query(
        "SELECT serial_no FROM register_entries WHERE application_id=?",
        [item.id],
      )
    )[0];
  const pdf = new PDFDocument({ size: "A4", margin: 48 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${item.app_id}-clearance.pdf"`,
  );
  pdf.pipe(res);
  pdf
    .fontSize(19)
    .fillColor("#174d42")
    .text("UNIVERSITY STUDENT SERVICES", { align: "center" });
  pdf
    .moveDown(0.3)
    .fontSize(15)
    .fillColor("#18352f")
    .text(
      "Admission Cancellation – Final Clearance Slip",
      { align: "center" },
    );
  pdf.moveDown();
  pdf
    .fontSize(11)
    .fillColor("#172c29")
    .text(
      `Student: ${user.name}\nAdmission roll: ${user.roll_no}\nSession: ${user.active_session || "—"}\nFaculty / Department: ${user.faculty || ""} / ${user.department || ""}\nApplication ID: ${item.app_id}\nIssue date: ${slip.issued_at}\nRegister serial: ${entry?.serial_no || "—"}`,
    );
  pdf.moveDown().fontSize(13).text("Approval timeline");
  pdf.moveDown(0.3);
  for (const s of steps)
    pdf
      .fontSize(10)
      .text(
        `${s.status === "APPROVED" ? "✓" : "○"}  ${s.title} · ${s.status}${s.acted_at ? " · " + s.acted_at : ""}`,
      );
  pdf.moveDown();
  const qr = await QRCode.toBuffer(
    `${process.env.PUBLIC_BASE_URL || "http://localhost:5173"}/verify/${slip.verify_token}`,
    { width: 150, margin: 1 },
  );
  pdf.image(qr, { width: 130 });
  pdf.moveDown(0.4).fontSize(10).text(`Verification code: ${slip.verify_code}`);
  pdf
    .fontSize(9)
    .fillColor("#62736b")
    .text("Valid only once. Verify at Academy Branch.");
  pdf.end();
};
export const api_notifications_36 = async (req, res) =>
  res.json({
    notifications: await query(
      "SELECT id,application_id,message,is_read,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50",
      [req.user.sub],
    ),
  });
export const api_notifications_id_read_37 = async (req, res) => {
  await query("UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?", [
    req.params.id,
    req.user.sub,
  ]);
  res.json({ ok: true });
};
export const api_audit_appid_38 = async (req, res) => {
  const item = await ownedApplication(req, req.params.appId);
  if (!item && !["SUPER_ADMIN"].includes(req.user.role))
    return res.status(404).json({ error: "Application not found." });
  const rows = await query(
    "SELECT l.action,l.old_status,l.new_status,l.remark,l.created_at,u.name actor FROM audit_logs l LEFT JOIN account_profiles u ON u.id=l.user_id WHERE l.application_id=(SELECT id FROM applications WHERE app_id=?) ORDER BY l.created_at",
    [req.params.appId],
  );
  res.json({ events: rows });
};
