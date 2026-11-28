import 'dotenv/config';
import {readFile} from 'node:fs/promises';
import mysql from 'mysql2/promise';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const databaseName='uniseba_db';
const here=path.dirname(fileURLToPath(import.meta.url));
const schemaPath=path.resolve(here,'../sql/schema-uniseba.sql');
const connection=await mysql.createConnection({
 host:process.env.DB_HOST||'127.0.0.1',
 port:Number(process.env.DB_PORT||3307),
 user:process.env.DB_USER||'root',
 password:process.env.DB_PASSWORD||'',
 multipleStatements:false,
});

try{
 const [schemas]=await connection.execute('SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME=?',[databaseName]);
 if(schemas.length)throw new Error(`${databaseName} already exists; refusing to modify or overwrite it.`);
 const [oldSchemas]=await connection.execute('SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME=?',['uniservice_db']);
 if(!oldSchemas.length)throw new Error('uniservice_db is unavailable; refusing to create a schema without verifying the source database.');
 const [charsetRows]=await connection.query("SELECT DEFAULT_CHARACTER_SET_NAME charset,DEFAULT_COLLATION_NAME collation FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='uniservice_db'");
 const charset=String(charsetRows[0]?.charset||'utf8mb4');
 const collation=String(charsetRows[0]?.collation||'utf8mb4_general_ci');
 if(!/^[a-z0-9_]+$/i.test(charset)||!/^[a-z0-9_]+$/i.test(collation))throw new Error('Unexpected source database character set/collation.');
 await connection.query(`CREATE DATABASE \`${databaseName}\` CHARACTER SET ${charset} COLLATE ${collation}`);
 await connection.changeUser({database:databaseName});
 const sql=(await readFile(schemaPath,'utf8')).replace(/^\s*--.*$/gm,'');
 const statements=sql.split(/;\s*(?:\r?\n|$)/).map(x=>x.trim()).filter(Boolean);
 for(const statement of statements)await connection.query(statement);
 const [tables]=await connection.query("SELECT TABLE_NAME,TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME",[databaseName]);
 const [counts]=await connection.query("SELECT TABLE_NAME,TABLE_ROWS FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_TYPE='BASE TABLE'",[databaseName]);
 console.log('Created schema-only uniseba_db. No application rows were inserted.');
 console.table(tables);
 console.log('Base tables created:',tables.filter(x=>x.TABLE_TYPE==='BASE TABLE').length,'; account_profiles is a read-only compatibility view.');
 console.log('Estimated table rows (new tables should all be zero):');
 console.table(counts);
}catch(error){
 console.error('New database creation failed:',error.message);
 process.exitCode=1;
}finally{
 await connection.end().catch(()=>{});
}
