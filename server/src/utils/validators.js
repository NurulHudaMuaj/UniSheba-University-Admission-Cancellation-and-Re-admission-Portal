import {z} from 'zod';
export {z};
export const schema=(shape)=>z.object(shape);
export const rolesList=['STUDENT','DEAN','ACCOUNTS','HALL','LIBRARY','IT_CELL','REGISTRAR','DEPUTY_REGISTRAR','ACADEMY','SUPER_ADMIN'];
