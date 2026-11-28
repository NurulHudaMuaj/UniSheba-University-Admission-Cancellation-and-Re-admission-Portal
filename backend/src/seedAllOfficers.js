import 'dotenv/config';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import {pool,query,createAccountIdentity,usesSplitAccounts} from './db.js';

const password='OfficerPass123!';
const roster=[
 {email:'dean@uniservice.edu',role:'DEAN',faculty:'CSE',name:'Dean Officer'},
 {email:'accounts@uniservice.edu',role:'ACCOUNTS',name:'Accounts Officer'},
 {email:'hall@uniservice.edu',role:'HALL',hall:'Sheikh Russel Hall',name:'Hall Provost'},
 {email:'library@uniservice.edu',role:'LIBRARY',name:'Librarian'},
 {email:'it@uniservice.edu',role:'IT_CELL',name:'IT System Analyst'},
 {email:'registrar@uniservice.edu',role:'REGISTRAR',name:'Registrar Officer'},
 {email:'deputy@uniservice.edu',role:'DEPUTY_REGISTRAR',name:'Deputy Registrar'},
 {email:'academy@uniservice.edu',role:'ACADEMY',name:'Academy Officer'},
 {email:'admin@uniservice.edu',role:'SUPER_ADMIN',name:'UniService Demo Admin'},
 {email:'student@uniservice.edu',role:'STUDENT',name:'Demo Student',roll:'DEMO-UNICLEAR-001',studentId:'DEMO-UNICLEAR-001',faculty:'CSE',department:'CSE',session:'DEMO'},
];

try{
 const hash=await bcrypt.hash(password,12),results=[];
 for(const account of roster){
  const email=account.email.toLowerCase();
  const prior=(await query('SELECT id,role FROM account_profiles WHERE email=?',[email]))[0];
  if(prior&&prior.role!==account.role)throw new Error(`${email} already belongs to role ${prior.role}; refusing to change the account type.`);
  if(prior){
   if(account.role==='STUDENT')await query(`UPDATE ${usesSplitAccounts?'student_details':'users'} SET name=?,roll_no=?,password_hash=?,is_active=TRUE WHERE id=?`,[account.name,account.roll||null,hash,prior.id]);
   else if(usesSplitAccounts)await query('UPDATE administration_details SET user_name=?,role=?,faculty=?,hall=?,password_hash=?,is_active=TRUE WHERE id=?',[account.name,account.role,account.faculty||null,account.hall||null,hash,prior.id]);
   else await query('UPDATE users SET name=?,role=?,faculty=?,hall=?,password_hash=?,is_active=TRUE WHERE id=?',[account.name,account.role,account.faculty||null,account.hall||null,hash,prior.id]);
   results.push({email,role:account.role,action:'updated'});
   continue;
  }
  const c=await pool.getConnection();
  try{
   await c.beginTransaction();
   let id;
   if(usesSplitAccounts){
    id=await createAccountIdentity(c,account.role==='STUDENT'?'STUDENT':'ADMIN',email);
    if(account.role==='STUDENT')await c.execute('INSERT INTO student_details(id,name,roll_no,student_id,email,password_hash,faculty,department,active_session,uuid) VALUES(?,?,?,?,?,?,?,?,?,?)',[id,account.name,account.roll||null,account.studentId,email,hash,account.faculty||null,account.department||null,account.session||null,crypto.randomUUID()]);
    else await c.execute('INSERT INTO administration_details(id,user_name,roll_no,email,password_hash,role,faculty,department,hall) VALUES(?,?,?,?,?,?,?,?,?)',[id,account.name,account.roll||null,email,hash,account.role,account.faculty||null,account.department||null,account.hall||null]);
   }else{
    const [created]=await c.execute("INSERT INTO users(name,roll_no,student_id,student_uuid,email,password_hash,role,faculty,department,hall,active_session) VALUES(?,?,?,?,?,?,?, ?,?,?,?)",[account.name,account.roll||null,account.studentId||null,account.role==='STUDENT'?crypto.randomUUID():null,email,hash,account.role,account.faculty||null,account.department||null,account.hall||null,account.session||null]);
    id=created.insertId;
   }
   if(account.role==='STUDENT')await c.execute('INSERT INTO student_fees(student_id) VALUES(?)',[id]);
   await c.commit();
  }catch(error){await c.rollback().catch(()=>{});throw error}finally{c.release()}
  results.push({email,role:account.role,action:'created'});
 }
 console.table(results);console.log('Unified demo password set for all listed accounts.');
}catch(error){console.error('Officer seeding failed:',error.message);process.exitCode=1}finally{await pool.end()}
