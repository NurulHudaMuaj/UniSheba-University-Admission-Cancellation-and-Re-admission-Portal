import {query,audit} from '../config/db.js';
import {workflows} from '../workflow.js';
import {notify} from '../utils/helpers.js';
export async function createSteps(connection,applicationId,type){const definitions=workflows[type];if(!definitions)throw new Error('Unknown application workflow type.');for(const [key,title,role,pos,group]of definitions)await connection.execute('INSERT INTO workflow_steps(application_id,step_key,title,role_required,position_no,parallel_group,status) VALUES(?,?,?,?,?,?,?)',[applicationId,key,title,role,pos,group,'PENDING']);}
export async function setStep(applicationId,key,status,userId,remark){await query('UPDATE workflow_steps SET status=?,acted_by=?,remark=?,acted_at=NOW() WHERE application_id=? AND step_key=?',[status,userId||null,remark||null,applicationId,key])}
export async function status(req,applicationId,oldStatus,newStatus,step,message,remark){await query('UPDATE applications SET status=?,current_step=? WHERE id=?',[newStatus,step,applicationId]);await audit({userId:req.user.sub,applicationId,action:'WORKFLOW_STEP',oldStatus,newStatus,remark,ip:req.ip});const row=(await query('SELECT student_id FROM applications WHERE id=?',[applicationId]))[0];if(row)await notify(row.student_id,applicationId,message)}
export function statusFor(type,key){const map=type==='CANCELLATION'?{DEAN:'DEAN_REVIEW',PAYMENT:'PAYMENT_PENDING',HALL:'HALL_PENDING',LIBRARY:'LIBRARY_PENDING',CLEARANCE:'CLEARANCE_PENDING',IT:'IT_PENDING',REGISTRAR:'REGISTRAR_PENDING',DEPUTY:'DEPUTY_PENDING',ACADEMY:'ACADEMY_PENDING'}:{PAYMENT:'PAYMENT_PENDING',DEAN:'DEAN_REVIEW',REGISTRAR:'REGISTRAR_PENDING',IT:'IT_PENDING'};return map[key]||'IN_PROGRESS'}
export async function advanceWorkflow(req,item,oldStatus,remark){
 const pending=await query("SELECT step_key,parallel_group,position_no FROM workflow_steps WHERE application_id=? AND status IN ('PENDING','IN_PROGRESS') ORDER BY position_no,id",[item.id]);
 if(!pending.length){await status(req,item.id,oldStatus,'COMPLETED','COMPLETED','All workflow steps are complete.',remark);return}
 const first=pending[0],parallel=first.parallel_group==='CLEARANCE',next=parallel?'CLEARANCE':first.step_key;
 if(parallel)await query("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND parallel_group='CLEARANCE' AND status='PENDING'",[item.id]);
 else await query("UPDATE workflow_steps SET status='IN_PROGRESS' WHERE application_id=? AND step_key=? AND status='PENDING'",[item.id,first.step_key]);
 await status(req,item.id,oldStatus,statusFor(item.type,next),next,'Next step: '+first.step_key+'.',remark)
}
