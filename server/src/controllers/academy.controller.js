import {
  pool,query,audit,bcrypt,z,crypto,path,PDFDocument,QRCode,issueToken,setSession,
  workflows,docsByReason,returnedDocs,cancellationReasons,readmissionReasons,sendNotice,
  uploadDir,upload,authLimit,rolesList,respondError,schema,notify,ownedApplication,usesSplitAccounts,
  createSteps,setStep,status,statusFor,advanceWorkflow
} from '../utils/controller-context.js';

export const api_academy_slip_token_20=async(req,res)=>{const row=(await query('SELECT s.status slip_status,s.issued_at,a.app_id,a.status,a.reason,u.name,u.roll_no,u.active_session,u.faculty,u.department,r.serial_no FROM clearance_slips s JOIN applications a ON a.id=s.application_id JOIN account_profiles u ON u.id=a.student_id LEFT JOIN register_entries r ON r.application_id=a.id WHERE s.verify_token=? OR s.verify_code=?',[req.params.token,req.params.token]))[0];if(!row)return res.status(404).json({error:'Slip token is invalid.'});const items=await query('SELECT id,item_name,returned FROM document_checklist WHERE application_id=(SELECT application_id FROM clearance_slips WHERE verify_token=? OR verify_code=?)',[req.params.token,req.params.token]);const steps=await query('SELECT step_key,title,status,acted_at,remark FROM workflow_steps WHERE application_id=(SELECT application_id FROM clearance_slips WHERE verify_token=? OR verify_code=?) ORDER BY position_no,id',[req.params.token,req.params.token]);res.json({slip:row,checklist:items,steps})};
export const api_academy_applications_appid_documents_21=async(req,res)=>{const item=await ownedApplication(req,req.params.appId);if(!item||item.current_step!=='ACADEMY')return res.status(404).json({error:'Academy application not found.'});const id=Number(req.body?.itemId);const r=await query('UPDATE document_checklist SET returned=?,returned_at=IF(?,NOW(),NULL),returned_by=IF(?,?,NULL) WHERE id=? AND application_id=?',[!!req.body?.returned,!!req.body?.returned,!!req.body?.returned,req.user.sub,id,item.id]);if(!r.affectedRows)return res.status(404).json({error:'Checklist item not found.'});await audit({userId:req.user.sub,applicationId:item.id,action:'DOCUMENT_RETURN_CHECKLIST',newStatus:req.body.returned?'RETURNED':'NOT_RETURNED',ip:req.ip});res.json({ok:true})};
export const api_academy_applications_appid_complete_22=async(req,res)=>{
 try{
  const item=await ownedApplication(req,req.params.appId);
  if(!item||item.type!=='CANCELLATION')return res.status(404).json({error:'Academy cancellation application not found.'});
  if(item.current_step!=='ACADEMY')return res.status(409).json({error:'This application has already been forwarded to IT Cell or is no longer at the Academic Section step.'});
  const c=await pool.getConnection();let uuid;
  try{
   await c.beginTransaction();
   const [lockedApps]=await c.execute('SELECT current_step,status,documents_handed_over_at FROM applications WHERE id=? FOR UPDATE',[item.id]);
   const lockedApp=lockedApps[0];
   if(!lockedApp||lockedApp.current_step!=='ACADEMY'||lockedApp.documents_handed_over_at)throw Object.assign(new Error('This application has already been forwarded to IT Cell.'),{status:409});
   const [missingRows]=await c.execute('SELECT COUNT(*) count FROM document_checklist WHERE application_id=? AND returned=0',[item.id]);
   if(Number(missingRows[0].count))throw Object.assign(new Error('Mark all physical documents as handed over before forwarding.'),{status:409});
   const [payments]=await c.execute("SELECT id FROM payments WHERE application_id=? AND status='VERIFIED' LIMIT 1",[item.id]);
   if(!payments.length)throw Object.assign(new Error('Verified cancellation payment is required.'),{status:409});
   const [approvals]=await c.execute("SELECT step_key,status FROM workflow_steps WHERE application_id=? AND step_key IN ('DEAN','PAYMENT','HALL','LIBRARY','REGISTRAR')",[item.id]);
   if(approvals.length!==5||approvals.some(x=>x.status!=='APPROVED'))throw Object.assign(new Error('Dean, payment, Hall, Library and Registrar must be approved first.'),{status:409});
   const [existingTasks]=await c.execute('SELECT id FROM it_cell_tasks WHERE application_id=? LIMIT 1',[item.id]);
   if(existingTasks.length)throw Object.assign(new Error('An IT Cell forwarding task already exists for this application.'),{status:409});
   const [rows]=await c.execute(`SELECT ${usesSplitAccounts?'uuid AS student_uuid':'student_uuid'} FROM ${usesSplitAccounts?'student_details':'users'} WHERE id=? FOR UPDATE`,[item.student_id]);
   uuid=rows[0]?.student_uuid;
   if(!uuid||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(uuid)))throw Object.assign(new Error('Student UUID is missing or invalid. Run the safe student UUID migration, then retry.'),{status:409});
   const [appUpdate]=await c.execute('UPDATE applications SET documents_handed_over_by=?,documents_handed_over_at=NOW(),current_step=\'IT\',status=\'IT_PENDING\' WHERE id=? AND current_step=\'ACADEMY\' AND documents_handed_over_at IS NULL',[req.user.sub,item.id]);
   if(!appUpdate.affectedRows)throw Object.assign(new Error('This application has already been forwarded to IT Cell.'),{status:409});
   const [academyUpdate]=await c.execute("UPDATE workflow_steps SET status='APPROVED',acted_by=?,remark='Student collected required physical documents; forwarded to IT Cell',acted_at=NOW() WHERE application_id=? AND step_key='ACADEMY' AND status IN ('PENDING','IN_PROGRESS')",[req.user.sub,item.id]);
   if(!academyUpdate.affectedRows)throw Object.assign(new Error('The Academic Section step is no longer active.'),{status:409});
   const [itUpdate]=await c.execute("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND step_key='IT' AND status='PENDING'",[item.id]);
   if(!itUpdate.affectedRows)throw Object.assign(new Error('The IT Cell workflow step is unavailable; forwarding was cancelled.'),{status:409});
   await c.execute('INSERT INTO it_cell_tasks(application_id,student_id,student_uuid,status,forwarded_by) VALUES(?,?,?,\'PENDING\',?)',[item.id,item.student_id,uuid,req.user.sub]);
   await c.execute("INSERT INTO audit_logs(user_id,application_id,action,old_status,new_status,remark,ip_address) VALUES(?,?,'ACADEMY_DOCUMENTS_COLLECTED',?,'IT_PENDING',?,?)",[req.user.sub,item.id,item.status,`Academic Section confirmed the student collected the required documents. Forwarded to IT Cell. Student UUID: ${uuid}`,req.ip]);
   await c.commit();
  }catch(error){await c.rollback().catch(()=>{});throw error}finally{c.release()}
  await notify(item.student_id,item.app_id,'Academic Section confirmed that you collected the required documents. Your cancellation has been forwarded to IT Cell.').catch(error=>console.error('[academy] Forward succeeded, but notification delivery failed:',error.message));
  res.json({ok:true,status:'IT_PENDING',nextStep:'IT',studentUuid:uuid});
 }catch(error){respondError(res,error)}
};
