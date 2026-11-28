import nodemailer from 'nodemailer';
let transport=null;
if(process.env.SMTP_HOST){transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_SECURE==='true',auth:process.env.SMTP_USER?{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}:undefined})}
const sender=()=>process.env.MAIL_FROM||process.env.SMTP_USER||'UniClear <no-reply@uniclear.local>';
export const isMailConfigured=()=>Boolean(transport);
export async function sendNotice(to,name,message){if(!transport||!to)return;try{await transport.sendMail({from:process.env.MAIL_FROM||'UniClear <no-reply@uniclear.local>',to,subject:'UniClear application update',text:`Hello ${name},\n\n${message}\n\nSign in to UniClear to view your application status.`})}catch(error){console.error('Email notification failed:',error.message)}}
export async function sendPasswordResetCode(to,name,code){if(!transport)throw new Error('SMTP email is not configured.');await transport.sendMail({from:sender(),to,subject:'UniSheba password reset verification code',text:`Hello ${name},\n\nYour UniSheba password reset verification code is: ${code}\n\nThis code expires in 10 minutes and can be used only once. If you did not request a password reset, ignore this message.`})}
