import 'dotenv/config';
import bcrypt from 'bcryptjs';
import {pool,query,usesSplitAccounts} from './db.js';
async function main(){
 const [rawEmail,password,...extra]=process.argv.slice(2);
 if(!rawEmail||!password||extra.length){console.error('Usage: npm run reset:password -- <email> <new_password>');process.exitCode=1;return}
 const email=rawEmail.trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){console.error('Enter a valid email address.');process.exitCode=1;return}
 const user=(await query('SELECT id,role FROM account_profiles WHERE email=? LIMIT 1',[email]))[0];
 if(!user){console.error('No account found for that email.');process.exitCode=1;return}
 const minimum=user.role==='STUDENT'?8:12;
 if(password.length<minimum){console.error('Password must be at least '+minimum+' characters for this account role.');process.exitCode=1;return}
 const hash=await bcrypt.hash(password,12);
 const table=usesSplitAccounts?(user.role==='STUDENT'?'student_details':'administration_details'):'users';
 await query(`UPDATE ${table} SET password_hash=? WHERE id=?`,[hash,user.id]);
 console.log('Password reset successfully for '+email+'.');
}
try{await main()}catch(error){console.error('Password reset failed:',error.message);process.exitCode=1}finally{await pool.end().catch(()=>{})}
