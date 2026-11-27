import 'dotenv/config';
import bcrypt from 'bcryptjs';
import {pool,createAccountIdentity,usesSplitAccounts} from './db.js';

const {SEED_ADMIN_NAME:name,SEED_ADMIN_EMAIL:rawEmail,SEED_ADMIN_PASSWORD:password}=process.env;
if(!name||!rawEmail||!password||password.length<12){console.error('Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL and a 12+ character SEED_ADMIN_PASSWORD in .env first.');process.exit(1)}
const email=rawEmail.trim().toLowerCase();
try{
 const hash=await bcrypt.hash(password,12),connection=await pool.getConnection();
 try{
  await connection.beginTransaction();
  let id;
  if(usesSplitAccounts){
   id=await createAccountIdentity(connection,'ADMIN',email);
   await connection.execute("INSERT INTO administration_details(id,user_name,email,password_hash,role) VALUES(?,?,?,?,'SUPER_ADMIN')",[id,name,email,hash]);
  }else{
   const [result]=await connection.execute("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'SUPER_ADMIN')",[name,email,hash]);id=result.insertId;
  }
  await connection.commit();
  console.log(`Super Admin created: ${email}`);
 }catch(error){await connection.rollback().catch(()=>{});throw error}finally{connection.release()}
}catch(error){if(error.code==='ER_DUP_ENTRY')console.error('That email already exists; no account was changed.');else{console.error('Super Admin creation failed:',error.message);process.exitCode=1}}finally{await pool.end()}
