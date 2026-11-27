import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
import {assertEnvironment} from './config/env.js';
import {query} from './config/db.js';
import {uploadDir} from './middleware/upload.middleware.js';
import apiRoutes from './routes/index.js';
import {errorMiddleware,notFoundMiddleware} from './middleware/error.middleware.js';

assertEnvironment();
const app=express();
const port=Number(process.env.API_PORT||4000);
app.disable('x-powered-by');
app.use(express.json({limit:'1mb'}));
app.use((req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');next()});
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use(cors({origin:(origin,done)=>{const allowed=process.env.CLIENT_ORIGIN||'http://localhost:5173';const local=origin&&(origin.startsWith('http://localhost:')||origin.startsWith('http://127.0.0.1:'));if(!origin||origin===allowed||(process.env.NODE_ENV!=='production'&&local))return done(null,true);done(null,false)},credentials:true}));
app.use(cookieParser());
app.use(morgan('tiny'));
app.use(apiRoutes);
app.use(errorMiddleware);
app.use(notFoundMiddleware);

try{await query('SELECT 1');await query('SELECT 1 FROM account_profiles LIMIT 0');await mkdir(uploadDir,{recursive:true});app.listen(port,()=>console.log(`UniClear API listening on http://localhost:${port} using database ${process.env.DB_NAME||'uniseba_db'}`))}catch(error){console.error('Cannot start API:',error.message);process.exit(1)}
