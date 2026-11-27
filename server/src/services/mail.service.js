import nodemailer from 'nodemailer';
let transport=null;
if(process.env.SMTP_HOST){transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_SECURE==='true',auth:process.env.SMTP_USER?{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}:undefined})}
export async function sendNotice(to,name,message){if(!transport||!to)return;try{await transport.sendMail({from:process.env.MAIL_FROM||'UniClear <no-reply@uniclear.local>',to,subject:'UniClear application update',text:`Hello ${name},\n\n${message}\n\nSign in to UniClear to view your application status.`})}catch(error){console.error('Email notification failed:',error.message)}}
