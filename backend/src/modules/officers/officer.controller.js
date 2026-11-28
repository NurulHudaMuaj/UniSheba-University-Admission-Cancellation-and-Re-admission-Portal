import {
  pool,query,audit,bcrypt,z,crypto,path,PDFDocument,QRCode,issueToken,setSession,
  workflows,docsByReason,returnedDocs,cancellationReasons,readmissionReasons,sendNotice,
  uploadDir,upload,authLimit,rolesList,respondError,schema,notify,ownedApplication,
  verifiedFullPayment,createSteps,setStep,status,statusFor,advanceWorkflow,usesSplitAccounts,facultyMatches,
} from '../../utils/controller-context.js';

export const api_officer_queue_15=async(req,res)=>{
 const params=[req.user.role];
 let deanFaculty='';
 const where=[
  'ws.role_required=?',
  "ws.status IN ('PENDING','IN_PROGRESS')",
  "a.status NOT IN ('COMPLETED','REJECTED')",
  "(ws.step_key=a.current_step OR (a.current_step IN ('CLEARANCE','HALL') AND ((ws.step_key='HALL' AND EXISTS(SELECT 1 FROM workflow_steps hs WHERE hs.application_id=a.id AND hs.step_key='HALL' AND hs.status<>'APPROVED')) OR (ws.step_key='LIBRARY' AND EXISTS(SELECT 1 FROM workflow_steps hs WHERE hs.application_id=a.id AND hs.step_key='HALL' AND hs.status='APPROVED')))))"
 ];
 if(req.user.role==='ACCOUNTS')where.push("(a.fee_waived=1 OR EXISTS(SELECT 1 FROM payments p WHERE p.application_id=a.id AND p.status='PENDING'))");
 if(req.user.role==='DEAN'){
  deanFaculty=String((await query('SELECT faculty FROM account_profiles WHERE id=?',[req.user.sub]))[0]?.faculty||'').trim();
 }
 const rows=await query(`SELECT a.app_id,a.type,a.reason,a.status,a.current_step,a.created_at,a.faculty application_faculty,u.faculty student_faculty,u.name student_name,u.roll_no,ws.step_key,ws.title step_title FROM workflow_steps ws JOIN applications a ON a.id=ws.application_id JOIN account_profiles u ON u.id=a.student_id WHERE ${where.join(' AND ')} ORDER BY a.created_at`,params);
 const queue=rows.filter(row=>req.user.role!=='DEAN'||!deanFaculty||facultyMatches(deanFaculty,row.application_faculty,row.student_faculty)).map(({application_faculty,student_faculty,...row})=>row);
 res.json({queue});
};
export const api_officer_applications_appid_steps_stepkey_approve_16 = async (req, res) => {
  try {
    const appRow = await ownedApplication(req, req.params.appId);
    if (!appRow) return res.status(404).json({ error: 'Application not found.' });
    const key = req.params.stepKey.toUpperCase();
    const remark = String(req.body?.remark || '').slice(0, 2000);
    const step = (await query('SELECT * FROM workflow_steps WHERE application_id=? AND step_key=?', [appRow.id, key]))[0];

    if ((appRow.type === 'READMISSION' || appRow.type === 'CANCELLATION') && key === 'DEAN') {
      const needed = appRow.type === 'READMISSION'
        ? ['Acknowledgement slip', ...(docsByReason[appRow.reason] || [])]
        : ['Acknowledgement slip', 'Live Verification (Front)', 'Live Verification (Left)', 'Live Verification (Right)'];
      const saved = await query('SELECT category FROM documents WHERE application_id=?', [appRow.id]);
      if (needed.some((name) => !saved.some((document) => document.category === name))) {
        return res.status(409).json({ error: 'Required acknowledgement/supporting documents and face photos are missing.' });
      }
      if (appRow.type === 'READMISSION') {
        const paid = await verifiedFullPayment(appRow);
        if (!paid.matches) return res.status(409).json({ error: 'Verified readmission payment matching the application fee is required before Dean review.' });
      }
    }

    if (!step || step.role_required !== req.user.role) return res.status(403).json({ error: 'This step is not assigned to your office.' });
    if (key === 'IT') return res.status(403).json({ error: 'IT Cell must use UUID verification to complete cancellation.' });

    let active = appRow.current_step === key;
    if (appRow.type === 'CANCELLATION' && appRow.current_step === 'CLEARANCE') {
      const hallStep = (await query("SELECT status FROM workflow_steps WHERE application_id=? AND step_key='HALL'", [appRow.id]))[0];
      active = key === 'HALL'
        ? hallStep?.status !== 'APPROVED'
        : key === 'LIBRARY' && hallStep?.status === 'APPROVED';
    }
    if (!active || !['PENDING', 'IN_PROGRESS'].includes(step.status)) {
      return res.status(409).json({ error: 'This workflow step is not currently actionable.' });
    }

    if (appRow.type === 'CANCELLATION' && ['HALL', 'LIBRARY'].includes(key)) {
      const paid = await verifiedFullPayment(appRow);
      if (!paid.matches) return res.status(409).json({ error: 'Verified payment of ৳' + paid.expected.toLocaleString() + ' matching the application fee is required before clearance.' });
    }

    if (key === 'REGISTRAR' && appRow.type === 'CANCELLATION') {
      const previous = await query("SELECT step_key,status FROM workflow_steps WHERE application_id=? AND step_key IN ('DEAN','PAYMENT','HALL','LIBRARY')", [appRow.id]);
      if (previous.length !== 4 || previous.some((row) => row.status !== 'APPROVED')) {
        return res.status(409).json({ error: 'All earlier approvals and payment must be complete first.' });
      }
      const serial = 'REG-' + new Date().getFullYear() + '-' + String(appRow.id).padStart(6, '0');
      await query('INSERT INTO register_entries(serial_no,application_id,entry_date,remark,created_by) VALUES(?,?,CURDATE(),?,?)', [serial, appRow.id, remark || 'Admission cancellation register entry', req.user.sub]);
    }

    if (key === 'DEAN' && appRow.type === 'READMISSION') {
      await query('UPDATE ' + (usesSplitAccounts ? 'student_details' : 'users') + " SET admission_status='READMITTED',active_session=COALESCE(?,active_session) WHERE id=?", [appRow.session_name, appRow.student_id]);
    }
    const old = appRow.status;
    await setStep(appRow.id, key, 'APPROVED', req.user.sub, remark);

    if (key === 'HALL' && appRow.type === 'CANCELLATION') {
      const library = (await query("SELECT status FROM workflow_steps WHERE application_id=? AND step_key='LIBRARY'", [appRow.id]))[0];
      if (library?.status === 'APPROVED') {
        await advanceWorkflow(req, appRow, old, remark);
      } else {
        await query("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND step_key='LIBRARY' AND status='PENDING'", [appRow.id]);
        await status(req, appRow.id, old, statusFor(appRow.type, 'LIBRARY'), 'LIBRARY', 'Hall clearance approved. The application is now with Library.', remark);
      }
    } else {
      if (appRow.type === 'CANCELLATION' && key === 'IT') {
        await query('UPDATE ' + (usesSplitAccounts ? 'student_details' : 'users') + " SET admission_status='CANCELLED' WHERE id=?", [appRow.student_id]);
      }
      if (key === 'IT') {
        const token = crypto.randomBytes(32).toString('hex');
        const code = crypto.randomBytes(8).toString('hex').slice(0, 12).toUpperCase();
        await query('INSERT INTO clearance_slips(application_id,verify_token,verify_code) VALUES(?,?,?)', [appRow.id, token, code]);
      }
      if (key === 'IT' && appRow.type === 'READMISSION') {
        await query('UPDATE ' + (usesSplitAccounts ? 'student_details' : 'users') + " SET admission_status='READMITTED',active_session=COALESCE(?,active_session) WHERE id=?", [appRow.session_name, appRow.student_id]);
      }
      await advanceWorkflow(req, appRow, old, remark);
    }
    return res.json({ ok: true, step: key });
  } catch (error) {
    return respondError(res, error);
  }
};
export const api_officer_applications_appid_steps_stepkey_reject_17 = async (req, res) => {
  try {
    const item = await ownedApplication(req, req.params.appId);
    if (!item) return res.status(404).json({ error: 'Application not found.' });
    const key = req.params.stepKey.toUpperCase();
    if (item.type === 'CANCELLATION' && req.user.role !== 'DEAN') {
      return res.status(403).json({ error: 'Only the Dean can reject an admission cancellation application.' });
    }
    const step = (await query('SELECT * FROM workflow_steps WHERE application_id=? AND step_key=?', [item.id, key]))[0];
    if (!step || step.role_required !== req.user.role) return res.status(403).json({ error: 'This step is not assigned to you.' });
    if (key === 'IT') return res.status(403).json({ error: 'IT Cell cancellation tasks cannot be rejected.' });

    let active = item.current_step === key;
    if (item.type === 'CANCELLATION' && item.current_step === 'CLEARANCE') {
      const hallStep = (await query("SELECT status FROM workflow_steps WHERE application_id=? AND step_key='HALL'", [item.id]))[0];
      active = key === 'HALL'
        ? hallStep?.status !== 'APPROVED'
        : key === 'LIBRARY' && hallStep?.status === 'APPROVED';
    }
    if (!active || !['PENDING', 'IN_PROGRESS'].includes(step.status)) {
      return res.status(403).json({ error: 'This step is not assigned to you.' });
    }
    if (item.type === 'CANCELLATION' && ['HALL', 'LIBRARY'].includes(key)) {
      const paid = await verifiedFullPayment(item);
      if (paid.matches) return res.status(409).json({ error: 'The verified full application payment has cleared these dues; rejection is disabled.' });
    }
    const remark = String(req.body?.remark || '').trim();
    if (!remark) return res.status(400).json({ error: 'Add a reason before rejecting this application.' });
    await setStep(item.id, key, 'REJECTED', req.user.sub, remark);
    if (item.type === 'CANCELLATION') {
      const slip = (await query('SELECT id FROM clearance_slips WHERE application_id=?', [item.id]))[0];
      if (slip) await query("UPDATE clearance_slips SET status='REVOKED' WHERE application_id=?", [item.id]);
    }
    await status(req, item.id, item.status, 'REJECTED', 'REJECTED', 'Your application was rejected at ' + step.title + '.', remark);
    return res.json({ ok: true, status: 'REJECTED' });
  } catch (error) {
    return respondError(res, error);
  }
};
export const api_officer_payments_appid_receipt_18=async(req,res)=>{const item=await ownedApplication(req,req.params.appId);if(!item)return res.status(404).json({error:'Application not found.'});const p=(await query('SELECT receipt_path FROM payments WHERE application_id=? ORDER BY id DESC LIMIT 1',[item.id]))[0];if(!p?.receipt_path)return res.status(404).json({error:'Receipt not found.'});res.download(path.join(uploadDir,p.receipt_path),item.app_id+'-receipt')};
export const api_officer_payments_appid_verify_19=async(req,res)=>{try{const item=await ownedApplication(req,req.params.appId);if(!item)return res.status(404).json({error:'Application not found.'});const p=(await query('SELECT * FROM payments WHERE application_id=? ORDER BY id DESC LIMIT 1',[item.id]))[0];if(!p||item.current_step!=='PAYMENT'||p.status!=='PENDING')return res.status(409).json({error:'No pending payment to verify.'});if(p.bank_name==='bKash')return res.status(409).json({error:'bKash payments can only be verified by the provider callback.'});const ok=req.body?.decision==='VERIFY';const remark=String(req.body?.remark||'').slice(0,2000);await query('UPDATE payments SET status=?,verified_by=?,remark=? WHERE id=?',[ok?'VERIFIED':'REJECTED',req.user.sub,remark,p.id]);if(!ok){await setStep(item.id,'PAYMENT','REJECTED',req.user.sub,remark);await status(req,item.id,item.status,'PAYMENT_REJECTED','PAYMENT',remark||'Your receipt needs correction. Please contact Accounts.',remark);return res.json({ok:true,status:'REJECTED'})}await setStep(item.id,'PAYMENT','APPROVED',req.user.sub,remark);await advanceWorkflow(req,item,item.status,remark);res.json({ok:true,status:'VERIFIED'})}catch(e){respondError(res,e)}};

export const api_officer_it_tasks_appid_complete_41=async(req,res)=>{
 let item;try{item=await ownedApplication(req,req.params.appId)}catch(error){return respondError(res,error)}
 if(req.user.role!=='IT_CELL')return res.status(403).json({error:'Only IT Cell can complete this task.'});
 if(!item||item.type!=='CANCELLATION'||item.current_step!=='IT')return res.status(404).json({error:'Pending IT Cell task not found.'});
 const c=await pool.getConnection();let documentNames=[],photoPath=null,userId;
 try{
  await c.beginTransaction();
  const [rows]=await c.execute(`SELECT t.status task_status,t.student_uuid,u.${usesSplitAccounts?'uuid':'student_uuid'} actual_uuid,u.student_id student_id_card,u.photo_path FROM it_cell_tasks t JOIN ${usesSplitAccounts?'student_details':'users'} u ON u.id=t.student_id WHERE t.application_id=? AND t.student_id=? FOR UPDATE`,[item.id,item.student_id]);
  const task=rows[0];
  if(!task||task.task_status!=='PENDING')throw Object.assign(new Error('No pending IT Cell task exists.'),{status:409});
  if(String(req.body?.studentUuid||'').trim().toLowerCase()!==String(task.actual_uuid||'').toLowerCase()||task.student_uuid!==task.actual_uuid)throw Object.assign(new Error('The UUID does not match the forwarded student record.'),{status:409});
  if(String(req.body?.studentId||'').trim().toLowerCase()!==String(task.student_id_card||'').trim().toLowerCase())throw Object.assign(new Error('The Student ID does not match the forwarded student record.'),{status:409});
  const [steps]=await c.execute("SELECT step_key,status FROM workflow_steps WHERE application_id=? AND step_key IN ('DEAN','PAYMENT','HALL','LIBRARY','REGISTRAR','ACADEMY','IT')",[item.id]);
  if(steps.length!==7||steps.some(step=>step.step_key!=='IT'&&step.status!=='APPROVED')||steps.find(step=>step.step_key==='IT')?.status!=='IN_PROGRESS')throw Object.assign(new Error('All prior approvals, verified payment and Academy handover must be complete.'),{status:409});
  const [docs]=await c.execute('SELECT stored_name FROM documents WHERE application_id=?',[item.id]);documentNames=docs.map(x=>x.stored_name);photoPath=task.photo_path;userId=item.student_id;
  const verifyToken=crypto.randomBytes(32).toString('hex'),verifyCode=crypto.randomBytes(8).toString('hex').slice(0,12).toUpperCase();
  await c.execute('INSERT IGNORE INTO clearance_slips(application_id,verify_token,verify_code) VALUES(?,?,?)',[item.id,verifyToken,verifyCode]);
  await c.execute('DELETE FROM documents WHERE application_id=?',[item.id]);
  await c.execute("UPDATE workflow_steps SET status='APPROVED',acted_by=?,remark='UUID and Student ID verified; account deactivated',acted_at=NOW() WHERE application_id=? AND step_key='IT'",[req.user.sub,item.id]);
  await c.execute("UPDATE applications SET current_step='COMPLETED',status='COMPLETED' WHERE id=?",[item.id]);
  await c.execute("UPDATE it_cell_tasks SET status='COMPLETED',completed_by=?,completed_at=NOW(),remark='Identity verified; student access revoked and active personal files purged' WHERE application_id=?",[req.user.sub,item.id]);
  const retiredEmail=`cancelled-${userId}@retired.unisheba.invalid`;
  const replacementHash=await bcrypt.hash(crypto.randomBytes(48).toString('hex'),12);
  await c.execute(`UPDATE ${usesSplitAccounts?'student_details':'users'} SET is_active=0,admission_status='CANCELLED',name='Former student',email=?,phone=NULL,faculty=NULL,department=NULL,hall=NULL,active_session=NULL,photo_path=NULL,password_hash=? WHERE id=?`,[retiredEmail,replacementHash,userId]);
  if(usesSplitAccounts)await c.execute('UPDATE account_identities SET email=? WHERE id=?',[retiredEmail,userId]);
  await c.execute("INSERT INTO audit_logs(user_id,application_id,action,old_status,new_status,remark,ip_address) VALUES(?,?,'IT_CELL_CANCELLATION_COMPLETED',?,'COMPLETED','UUID and Student ID verified; account deactivated and personal uploads purged',?)",[req.user.sub,item.id,item.status,req.ip]);
  await c.commit();
 }catch(error){await c.rollback().catch(()=>{});if(error.status)return res.status(error.status).json({error:error.message});return respondError(res,error)}finally{c.release()}
 const fs=await import('node:fs/promises');for(const storedName of [...documentNames,photoPath].filter(Boolean))await fs.unlink(path.join(uploadDir,path.basename(storedName))).catch(()=>{});
 res.json({ok:true,status:'COMPLETED',message:'Cancellation completed. Student login has been deactivated.'});
};
