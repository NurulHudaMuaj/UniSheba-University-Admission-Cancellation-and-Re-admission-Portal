import {pool,query,audit,createAccountIdentity,usesSplitAccounts,bcrypt,z,issueToken,setSession,respondError,schema,uploadDir} from '../utils/controller-context.js';
import {readFile,unlink} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';

async function removeUpload(file){if(file?.path)await unlink(file.path).catch(()=>{})}
const normalizeBdPhone=value=>String(value||'').trim().replace(/[\s()-]/g,'').replace(/^\+?880/,'0');
const isValidBdPhone=value=>/^01[3-9]\d{8}$/.test(normalizeBdPhone(value));

export const api_auth_register_3=async(req,res)=>{
 try{
  if(!req.file||!['image/jpeg','image/png'].includes(req.file.mimetype)){await removeUpload(req.file);return res.status(400).json({error:'Upload a student photograph in JPG or PNG format.'})}
  const photoBytes=await readFile(req.file.path),isJpeg=photoBytes.length>=3&&photoBytes[0]===0xff&&photoBytes[1]===0xd8&&photoBytes[2]===0xff,isPng=photoBytes.length>=8&&photoBytes.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
  if((req.file.mimetype==='image/jpeg'&&!isJpeg)||(req.file.mimetype==='image/png'&&!isPng)){await removeUpload(req.file);return res.status(400).json({error:'The uploaded file is not a valid JPG or PNG photograph.'})}
  const body=schema({name:z.string().trim().min(2).max(120),studentId:z.string().trim().min(1).max(50),email:z.string().trim().max(190).pipe(z.email()),phone:z.string().trim().refine(isValidBdPhone,'Enter a valid Bangladesh mobile number.'),father_name:z.string().trim().min(2).max(120),mother_name:z.string().trim().min(2).max(120),guardian_phone:z.string().trim().refine(isValidBdPhone,'Enter a valid guardian Bangladesh mobile number.'),password:z.string().trim().min(8).max(128),rememberMe:z.string().optional(),faculty:z.string().trim().min(1).max(120),department:z.string().trim().min(1).max(120),hall:z.string().trim().max(120).optional(),session:z.string().trim().min(1).max(32)}).parse(req.body);
  const duplicate=(await query('SELECT id FROM account_profiles WHERE LOWER(TRIM(student_id))=LOWER(?) OR LOWER(TRIM(email))=? LIMIT 1',[body.studentId,body.email.toLowerCase()]))[0];if(duplicate){await removeUpload(req.file);return res.status(409).json({error:'Student ID or email is already registered.'})}
  const hash=await bcrypt.hash(body.password,12),connection=await pool.getConnection();let id;
  try{await connection.beginTransaction();const email=body.email.trim().toLowerCase(),uuid=randomUUID();if(usesSplitAccounts){id=await createAccountIdentity(connection,'STUDENT',email);await connection.execute('INSERT INTO student_details(id,name,roll_no,student_id,uuid,email,phone,father_name,mother_name,guardian_phone,password_hash,faculty,department,hall,active_session,photo_path) VALUES(?,?,NULL,?,?,?,?,?,?,?,?,?,?,?,?,?)',[id,body.name,body.studentId,uuid,email,normalizeBdPhone(body.phone),body.father_name,body.mother_name,normalizeBdPhone(body.guardian_phone),hash,body.faculty,body.department,body.hall||null,body.session,req.file.filename])}else{const [r]=await connection.execute('INSERT INTO users(name,roll_no,student_id,student_uuid,email,phone,father_name,mother_name,guardian_phone,password_hash,role,faculty,department,hall,active_session,photo_path) VALUES(?,NULL,?,?,?, ?,?,?,?,?,?,?,?,?,?,?)',[body.name,body.studentId,uuid,email,normalizeBdPhone(body.phone),body.father_name,body.mother_name,normalizeBdPhone(body.guardian_phone),hash,'STUDENT',body.faculty,body.department,body.hall||null,body.session,req.file.filename]);id=r.insertId}await connection.execute('INSERT INTO student_fees(student_id) VALUES(?)',[id]);await connection.commit()}catch(e){await connection.rollback();throw e}finally{connection.release()}
  const user=(await query('SELECT id,name,student_id,email,phone,father_name,mother_name,guardian_phone,faculty,department,hall,active_session,student_uuid,photo_path,role,created_at,admission_status FROM account_profiles WHERE id=?',[id]))[0];
  const remember=body.rememberMe!=='false';setSession(res,issueToken(user,remember),remember);await audit({userId:user.id,action:'REGISTER',newStatus:'ACTIVE',ip:req.ip});res.status(201).json({user});
 }catch(e){await removeUpload(req.file);if(e.name==='ZodError')return res.status(400).json({error:e.issues[0]?.message||'Invalid registration details.'});if(e.code==='ER_DUP_ENTRY')return res.status(409).json({error:'Student ID or email is already registered.'});respondError(res,e)}
};

export const api_auth_login_4=async(req,res)=>{
 try{
  const {identifier,password,rememberMe}=schema({identifier:z.string().trim().min(1).max(190),password:z.string().trim().min(1).max(128),rememberMe:z.boolean().optional()}).parse(req.body);
  const normalized=identifier.trim().toLowerCase();
  const matches=await query('SELECT id,name,roll_no,student_id,email,phone,father_name,mother_name,guardian_phone,faculty,department,hall,active_session,student_uuid,photo_path,admission_status,created_at,password_hash,role,is_active FROM account_profiles WHERE email=? OR (student_id=? AND role=\'STUDENT\')',[normalized,identifier.trim()]);
  if(matches.length>1)return res.status(409).json({error:'This Student ID matches multiple accounts. Contact the administrator to resolve duplicate records.'});
  const row=matches[0];
  if(!row){if(process.env.NODE_ENV!=='production')console.warn(`[auth] Login failed: account not found for ${normalized}`);return res.status(401).json({error:'Student ID/email or password is incorrect.'})}
  if(!row.is_active||row.admission_status==='CANCELLED')return res.status(403).json({error:'This account is disabled. Contact your administrator.'});
  if(!(await bcrypt.compare(password.trim(),row.password_hash))){if(process.env.NODE_ENV!=='production')console.warn(`[auth] Login failed: password mismatch for ${normalized}`);return res.status(401).json({error:'Student ID/email or password is incorrect.'})}
  const user={id:row.id,name:row.name,roll:row.roll_no,student_id:row.student_id,email:row.email,phone:row.phone,father_name:row.father_name,mother_name:row.mother_name,guardian_phone:row.guardian_phone,faculty:row.faculty,department:row.department,hall:row.hall,active_session:row.active_session,student_uuid:row.student_uuid,photo_path:row.photo_path,admission_status:row.admission_status,created_at:row.created_at,role:row.role};
  const remember=rememberMe!==false;setSession(res,issueToken(user,remember),remember);await audit({userId:user.id,action:'LOGIN',newStatus:'AUTHENTICATED',ip:req.ip});res.json({user});
 }catch(e){if(e.name==='ZodError')return res.status(400).json({error:'Enter your Student ID or officer email and password.'});respondError(res,e)}
};
export const api_auth_logout_5=async(req,res)=>{res.clearCookie('uniclear_session',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/'});await audit({userId:req.user.sub,action:'LOGOUT',ip:req.ip});res.json({ok:true})};
export const api_auth_me_6=async(req,res)=>{const u=(await query('SELECT id,name,roll_no,student_id,email,created_at,phone,father_name,mother_name,guardian_phone,role,faculty,department,hall,active_session,student_uuid,photo_path,admission_status FROM account_profiles WHERE id=? AND is_active=1',[req.user.sub]))[0];if(!u||u.admission_status==='CANCELLED')return res.status(401).json({error:'Account is unavailable.'});res.json({user:{...u,roll:u.roll_no}})};
export const api_auth_photo_7=async(req,res)=>{const table=usesSplitAccounts?'student_details':'users';const row=(await query(`SELECT photo_path FROM ${table} WHERE id=? AND is_active=1`,[req.user.sub]))[0];if(!row?.photo_path)return res.status(404).json({error:'Student photo not found.'});res.sendFile(path.join(uploadDir,path.basename(row.photo_path)))};
