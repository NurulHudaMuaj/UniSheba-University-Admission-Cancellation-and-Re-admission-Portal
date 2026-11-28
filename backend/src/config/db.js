import 'dotenv/config';
import mysql from 'mysql2/promise';

// The active database is selected only through DB_NAME in .env.
export const usesSplitAccounts=(process.env.DB_NAME||'uniseba_db')==='uniseba_db';
export const pool=mysql.createPool({
 host:process.env.DB_HOST||'127.0.0.1',
 port:Number(process.env.DB_PORT||3307),
 user:process.env.DB_USER||'root',
 password:process.env.DB_PASSWORD||'',
 database:process.env.DB_NAME||'uniseba_db',
 waitForConnections:true,
 connectionLimit:10,
 queueLimit:0,
 timezone:'Z',
 dateStrings:true,
});

export async function query(sql,params=[]){
 const compatibleSql=usesSplitAccounts?sql:sql.replaceAll('account_profiles','users');
 const [rows]=await pool.execute(compatibleSql,params);return rows;
}
export async function audit({userId,applicationId,action,oldStatus=null,newStatus=null,remark=null,ip=null}){
 await query('INSERT INTO audit_logs(user_id,application_id,action,old_status,new_status,remark,ip_address) VALUES(?,?,?,?,?,?,?)',[userId||null,applicationId||null,action,oldStatus,newStatus,remark,ip]);
}

export async function createAccountIdentity(connection,accountType,email){
 if(!usesSplitAccounts)throw new Error('Separate account records can only be created in uniseba_db.');
 const [result]=await connection.execute('INSERT INTO account_identities(account_type,email) VALUES(?,?)',[accountType,email]);
 return result.insertId;
}
