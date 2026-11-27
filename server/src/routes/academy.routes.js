import {Router} from 'express';
import * as controller from '../controllers/academy.controller.js';
import {authRequired,roles,rolesList,authLimit,upload} from './route-deps.js';
const router=Router();
router.get('/api/academy/slip/:token', authRequired, roles('ACADEMY'), controller.api_academy_slip_token_20);
router.patch('/api/academy/applications/:appId/documents', authRequired, roles('ACADEMY'), controller.api_academy_applications_appid_documents_21);
router.post('/api/academy/applications/:appId/complete', authRequired, roles('ACADEMY'), controller.api_academy_applications_appid_complete_22);
export default router;
