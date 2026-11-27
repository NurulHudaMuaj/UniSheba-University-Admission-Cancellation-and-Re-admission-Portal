# API quick reference

All authenticated routes accept the HttpOnly `uniclear_session` cookie. The API also accepts a Bearer JWT for API clients.

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Student signup |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Signed in | Current user |
| POST | `/api/applications` | Student | Submit cancellation or readmission |
| GET | `/api/applications/my` | Student | List own applications |
| GET | `/api/applications/:appId` | Owner/officer | Full application detail |
| POST | `/api/applications/:appId/documents` | Owner/officer | Private document upload |
| POST | `/api/applications/:appId/payment` | Student | Submit manual payment reference and receipt |
| GET | `/api/officer/queue` | Officer | Role-assigned queue |
| PATCH | `/api/officer/applications/:appId/steps/:stepKey/approve` | Assigned office | Approve current workflow step |
| PATCH | `/api/officer/applications/:appId/steps/:stepKey/reject` | Assigned office | Reject with required remark |
| POST | `/api/officer/payments/:appId/verify` | Accounts | Verify/reject manual receipt |
| GET | `/api/academy/slip/:token` | Academy | Full QR/slip verification |
| PATCH | `/api/academy/applications/:appId/documents` | Academy | Mark an original document returned |
| POST | `/api/academy/applications/:appId/complete` | Academy | Mark slip used and application complete |
| GET | `/api/verify/:token` | Public | Limited QR validity check |
| GET | `/api/applications/:appId/slip/pdf` | Owner/officer | Download generated QR PDF |

Validation is performed server-side with Zod. Each state change creates an audit record and in-app notification. Uploaded files are stored outside the public web root.
