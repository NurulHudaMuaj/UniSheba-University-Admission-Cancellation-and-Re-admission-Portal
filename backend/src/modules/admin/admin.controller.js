import {
  pool,
  query,
  audit,
  createAccountIdentity,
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
} from "../../utils/controller-context.js";

export const api_admin_users_25 = async (req, res) => {
  const rows = await query(
    "SELECT u.id,u.name,u.roll_no,u.student_id,u.email,u.phone,u.role,u.faculty,u.department,u.hall,u.is_active,u.created_at,COALESCE(sf.hall_fee,0) hall_fee,COALESCE(sf.library_fee,0) library_fee FROM account_profiles u LEFT JOIN student_fees sf ON sf.student_id=u.id ORDER BY u.created_at DESC",
  );
  res.json({ users: rows });
};
export const api_admin_users_id_fees_39=async(req,res)=>{
 const parsed=schema({hallFee:z.number().min(0).max(100000),libraryFee:z.number().min(0).max(100000)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:'Enter valid non-negative Hall and Library fees.'});
 const student=(await query("SELECT id FROM account_profiles WHERE id=? AND role='STUDENT'",[req.params.id]))[0];
 if(!student)return res.status(404).json({error:'Student account not found.'});
 await query('INSERT INTO student_fees(student_id,hall_fee,library_fee,updated_by) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE hall_fee=VALUES(hall_fee),library_fee=VALUES(library_fee),updated_by=VALUES(updated_by)',[student.id,parsed.data.hallFee,parsed.data.libraryFee,req.user.sub]);
 await audit({userId:req.user.sub,action:'STUDENT_FEES_UPDATED',remark:'Student '+student.id,ip:req.ip});
 res.json({ok:true,fees:parsed.data});
};
export const api_admin_users_26 = async (req, res) => {
  try {
    const d = schema({
      name: z.string().trim().min(2).max(120),
      email: z.email().max(190),
      password: z.string().min(12).max(128),
      role: z.enum(rolesList.filter((x) => x !== "STUDENT")),
      roll: z.string().max(50).optional(),
      faculty: z.string().max(120).optional(),
      department: z.string().max(120).optional(),
    }).parse(req.body);
    const hash = await bcrypt.hash(d.password, 12),email=d.email.trim().toLowerCase(),connection=await pool.getConnection();
    let id;
    try{
      await connection.beginTransaction();
      if(usesSplitAccounts){
        id=await createAccountIdentity(connection,'ADMIN',email);
        await connection.execute('INSERT INTO administration_details(id,user_name,roll_no,email,password_hash,role,faculty,department) VALUES(?,?,?,?,?,?,?,?)',[id,d.name,d.roll||null,email,hash,d.role,d.faculty||null,d.department||null]);
      }else{
        const [result]=await connection.execute('INSERT INTO users(name,roll_no,email,password_hash,role,faculty,department) VALUES(?,?,?,?,?,?,?)',[d.name,d.roll||null,email,hash,d.role,d.faculty||null,d.department||null]);
        id=result.insertId;
      }
      await connection.commit();
    }catch(error){await connection.rollback();throw error}finally{connection.release()}
    await audit({
      userId: req.user.sub,
      action: "OFFICER_CREATED",
      newStatus: d.role,
      remark: d.email,
      ip: req.ip,
    });
    res
      .status(201)
      .json({ id, name: d.name, email, role: d.role });
  } catch (e) {
    if (e.name === "ZodError")
      return res.status(400).json({ error: e.issues[0]?.message });
    if (e.code === "ER_DUP_ENTRY")
      return res
        .status(409)
        .json({ error: "Email or roll is already registered." });
    respondError(res, e);
  }
};
export const api_admin_users_id_27 = async (req, res) => {
  if (!["true", "false"].includes(String(req.body?.isActive)))
    return res.status(400).json({ error: "isActive must be true or false." });
  const target=(await query('SELECT id,role FROM account_profiles WHERE id=?',[req.params.id]))[0];
  if(!target)return res.status(404).json({error:'User account not found.'});
  const table=usesSplitAccounts?(target.role==='STUDENT'?'student_details':'administration_details'):'users';
  await query(`UPDATE ${table} SET is_active=? WHERE id=?`, [
    req.body.isActive === "true" || req.body.isActive === true,
    req.params.id,
  ]);
  await audit({
    userId: req.user.sub,
    action: "USER_ACCESS_UPDATED",
    newStatus: String(req.body.isActive),
    remark: `User ${req.params.id}`,
    ip: req.ip,
  });
  res.json({ ok: true });
};
export const api_admin_users_id_password_28 = async (req, res) => {
  try {
    const d = schema({ password: z.string().min(8).max(128) }).parse(req.body);
    const target = (
      await query("SELECT id,role,email FROM account_profiles WHERE id=?", [req.params.id])
    )[0];
    if (!target)
      return res.status(404).json({ error: "User account not found." });
    const min = target.role === "STUDENT" ? 8 : 12;
    if (d.password.length < min)
      return res.status(400).json({
        error: `${target.role} passwords must be at least ${min} characters.`,
      });
    const hash = await bcrypt.hash(d.password, 12);
    const table=usesSplitAccounts?(target.role==='STUDENT'?'student_details':'administration_details'):'users';
    await query(`UPDATE ${table} SET password_hash=? WHERE id=?`, [hash,target.id]);
    await audit({
      userId: req.user.sub,
      action: "ADMIN_PASSWORD_RESET",
      remark: `User ${target.id} (${target.email})`,
      ip: req.ip,
    });
    res.json({ ok: true });
  } catch (e) {
    if (e.name === "ZodError")
      return res
        .status(400)
        .json({ error: "Password must be between 8 and 128 characters." });
    respondError(res, e);
  }
};
export const api_admin_fee_29 = async (req, res) => {
  const row = (
    await query(
      "SELECT setting_value FROM app_settings WHERE setting_key='fees'",
    )
  )[0];

  const defaults = {
    cancellation: 3000,
    readmission: 3000,
    hallClearance: 0,
    libraryClearance: 0,
  };

  const saved = row
    ? typeof row.setting_value === "string"
      ? JSON.parse(row.setting_value)
      : row.setting_value
    : {};

  res.json({ fees: { ...defaults, ...saved } });
};
export const api_admin_fee_30 = async (req, res) => {
  const d = schema({
    cancellation: z.number().int().min(0).max(100000),
    readmission: z.number().int().min(0).max(100000),
    hallClearance: z.number().int().min(0).max(100000),
    libraryClearance: z.number().int().min(0).max(100000)
  }).parse(req.body);
  await query(
    "INSERT INTO app_settings(setting_key,setting_value,updated_by) VALUES('fees',?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value),updated_by=VALUES(updated_by)",
    [JSON.stringify(d), req.user.sub],
  );
  await audit({
    userId: req.user.sub,
    action: "FEE_CONFIG_UPDATED",
    remark: JSON.stringify(d),
    ip: req.ip,
  });
  res.json({ fees: d });
};
export const api_admin_readmission_window_31 = async (req, res) => {
  const row = (
    await query(
      "SELECT setting_value FROM app_settings WHERE setting_key='readmission_window'",
    )
  )[0];
  res.json({
    window: row
      ? typeof row.setting_value === "string"
        ? JSON.parse(row.setting_value)
        : row.setting_value
      : { start: null, end: null },
  });
};
export const api_admin_readmission_window_32 = async (req, res) => {
  const d = schema({
    start: z.iso.datetime().nullable(),
    end: z.iso.datetime().nullable(),
  }).parse(req.body);
  if (d.start && d.end && new Date(d.start) >= new Date(d.end))
    return res
      .status(400)
      .json({ error: "Window start must be earlier than its end." });
  await query(
    "INSERT INTO app_settings(setting_key,setting_value,updated_by) VALUES('readmission_window',?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value),updated_by=VALUES(updated_by)",
    [JSON.stringify(d), req.user.sub],
  );
  await audit({
    userId: req.user.sub,
    action: "READMISSION_WINDOW_UPDATED",
    remark: JSON.stringify(d),
    ip: req.ip,
  });
  res.json({ window: d });
};
export const api_admin_workflow_type_33 = async (req, res) => {
  const type = req.params.type.toUpperCase();
  if (!workflows[type]) return res.status(400).json({ error: "Unknown workflow type." });
  return res.json({ workflow: workflows[type] });
};
export const api_admin_workflow_type_34 = async (req, res) => {
  const type = req.params.type.toUpperCase();
  if (!workflows[type]) return res.status(400).json({ error: "Unknown workflow type." });
  return res.status(409).json({ error: "Application approval order is fixed by university policy." });
};export const api_admin_reports_35 = async (req, res) => {
  const rows = await query(
    "SELECT type,status,COUNT(*) count FROM applications GROUP BY type,status",
  );
  const recent = await query(
    "SELECT DATE(created_at) day,COUNT(*) count FROM applications WHERE created_at>=DATE_SUB(CURDATE(),INTERVAL 30 DAY) GROUP BY DATE(created_at) ORDER BY day",
  );
  res.json({ byStatus: rows, last30Days: recent });
};
