import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
export const uploadDir=path.resolve(dir,'../../uploads');
const fileStore=multer.diskStorage({destination:uploadDir,filename:(req,file,cb)=>cb(null,crypto.randomUUID()+path.extname(file.originalname).toLowerCase())});
export const upload=multer({storage:fileStore,limits:{fileSize:5*1024*1024,files:1},fileFilter:(req,file,cb)=>['application/pdf','image/jpeg','image/png'].includes(file.mimetype)?cb(null,true):cb(new Error('Only PDF, JPG, and PNG files up to 5 MB are accepted.'))});
