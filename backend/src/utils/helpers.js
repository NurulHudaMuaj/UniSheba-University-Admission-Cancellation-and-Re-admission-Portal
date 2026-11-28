import {query} from '../config/db.js';
import {sendNotice} from '../services/mail.service.js';
export async function notify(userId,appId,message){await query('INSERT INTO notifications(user_id,application_id,message) VALUES(?,?,?)',[userId,appId,message]);const user=(await query('SELECT name,email FROM account_profiles WHERE id=?',[userId]))[0];if(user)await sendNotice(user.email,user.name,message)}
export async function verifiedFullPayment(item){const payment=(await query("SELECT amount,transaction_ref,status FROM payments WHERE application_id=? AND status='VERIFIED' ORDER BY id DESC LIMIT 1",[item.id]))[0]||null;const saved=Number(item.fee_amount||0);const expected=saved>0?saved:Number(item.base_fee||3000)+Number(item.hall_fee||0)+Number(item.library_fee||0);return{payment,expected,matches:!!payment&&Math.abs(Number(payment.amount)-expected)<0.01}}
export function normalizeFaculty(value) {
  const compact = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/^(faculty|department)\s+of\s+/, '')
    .replace(/[^a-z0-9]/g, '');
  if (['cse', 'computerscienceandengineering', 'computerscienceengineering'].includes(compact)) return 'cse';
  return compact;
}
export function facultyMatches(expected, ...candidates) {
  const target = normalizeFaculty(expected);
  return !target || candidates.some(value => normalizeFaculty(value) === target);
}
export async function ownedApplication(req, appId) {
  const item = (await query('SELECT * FROM applications WHERE app_id=?', [appId]))[0];
  if (!item) return null;
  if (req.user.role === 'STUDENT') return Number(item.student_id) === Number(req.user.sub) ? item : null;
  if (req.user.role === 'SUPER_ADMIN') return item;
  if (req.user.role === 'DEAN') {
    const faculty = String((await query('SELECT faculty FROM account_profiles WHERE id=?', [req.user.sub]))[0]?.faculty || '').trim();
    if (faculty) {
      const studentFaculty = (await query("SELECT faculty FROM account_profiles WHERE id=? AND role='STUDENT'", [item.student_id]))[0]?.faculty;
      if (!facultyMatches(faculty, item.faculty, studentFaculty)) return null;
    }
  }
  const access = await query(
    "SELECT ws.id FROM workflow_steps ws WHERE ws.application_id=? AND ws.role_required=? AND ws.status IN ('PENDING','IN_PROGRESS') AND ((ws.step_key=? AND ?<>'CLEARANCE') OR (? IN ('CLEARANCE','HALL') AND ((ws.role_required='HALL' AND ws.step_key='HALL' AND NOT EXISTS(SELECT 1 FROM workflow_steps h WHERE h.application_id=ws.application_id AND h.step_key='HALL' AND h.status='APPROVED')) OR (ws.role_required='LIBRARY' AND ws.step_key='LIBRARY' AND EXISTS(SELECT 1 FROM workflow_steps h WHERE h.application_id=ws.application_id AND h.step_key='HALL' AND h.status='APPROVED'))))) LIMIT 1",
    [item.id, req.user.role, item.current_step, item.current_step, item.current_step],
  );
  if (access.length) return item;
  if (['ACADEMY', 'IT_CELL'].includes(req.user.role)) {
    const history = await query("SELECT id FROM workflow_steps WHERE application_id=? AND role_required=? AND status='APPROVED' LIMIT 1", [item.id, req.user.role]);
    if (history.length) return item;
  }
  return null;
}
