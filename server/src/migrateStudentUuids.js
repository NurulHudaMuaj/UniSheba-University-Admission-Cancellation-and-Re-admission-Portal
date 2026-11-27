import 'dotenv/config';
import {randomUUID} from 'node:crypto';
import {pool} from './config/db.js';

const UUID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
if((process.env.DB_NAME||'uniseba_db')!=='uniseba_db'){
 console.error('UUID migration is limited to uniseba_db. Rollback databases are never migrated by this script.');
 process.exitCode=1;
}else{
 const c=await pool.getConnection();
 try{
  await c.beginTransaction();
  const [students]=await c.execute('SELECT id,uuid FROM student_details ORDER BY id FOR UPDATE');
  const seen=new Set();let repaired=0;
  for(const student of students){
   const value=String(student.uuid||'').trim(),normalized=value.toLowerCase();
   if(UUID_RE.test(value)&&!seen.has(normalized)){seen.add(normalized);continue}
   let uuid;do{uuid=randomUUID()}while(seen.has(uuid.toLowerCase()));
   seen.add(uuid.toLowerCase());await c.execute('UPDATE student_details SET uuid=? WHERE id=?',[uuid,student.id]);repaired++;
  }
  await c.commit();
  console.log(`Student UUID migration completed: ${repaired} record(s) repaired; ${students.length-repaired} valid UUID(s) preserved.`);
 }catch(error){await c.rollback().catch(()=>{});console.error('Student UUID migration failed:',error.message);process.exitCode=1}finally{c.release()}
}
await pool.end();
