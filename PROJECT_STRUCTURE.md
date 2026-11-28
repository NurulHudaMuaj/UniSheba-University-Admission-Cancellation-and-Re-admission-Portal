# UniSheba project structure

This document describes where each part of the application lives. Run npm commands from the repository root unless a section says otherwise.

```text
uniseba/
├── frontend/                              # React + Vite student and officer portal
│   ├── src/
│   │   ├── app/                           # Main application shell and navigation
│   │   │   └── App.jsx
│   │   ├── assets/                        # Static images and local visual assets
│   │   ├── components/                    # Shared UI components
│   │   │   ├── common/                    # Account photo and notification bell
│   │   │   └── layout/                    # Page header
│   │   ├── features/                      # User-facing features, grouped by responsibility
│   │   │   ├── applications/              # Application list, detail, documents, capture
│   │   │   ├── authentication/            # Sign-in, registration, password reset
│   │   │   ├── dashboards/                # Officer queue and administration dashboard
│   │   │   ├── payments/                  # Payment form and demo checkout
│   │   │   └── profiles/                  # Student profile
│   │   ├── pages/                         # Standalone route pages
│   │   ├── services/                      # HTTP API client
│   │   ├── styles/                        # Global styles
│   │   ├── utils/                         # Application labels, workflow steps, defaults
│   │   └── main.jsx                       # Browser entry point
│   ├── index.html
│   ├── package.json                       # Frontend dependencies and scripts
│   └── vite.config.js                     # Vite and API proxy configuration
├── backend/                               # Node.js + Express API
│   ├── src/
│   │   ├── config/                        # Environment and database configuration
│   │   ├── middleware/                    # Authentication, permissions, uploads, errors
│   │   ├── modules/                       # API features grouped by university function
│   │   │   ├── academy/                   # Academic document handover endpoints
│   │   │   ├── admin/                     # Super Admin endpoints
│   │   │   ├── applications/              # Student applications and documents
│   │   │   ├── authentication/            # Accounts, sign-in, password reset
│   │   │   └── officers/                  # Officer queues and approval actions
│   │   ├── routes/                        # Route composition and shared route middleware
│   │   ├── services/                      # Email, PDF, payment, workflow services
│   │   ├── utils/                         # Shared controllers' helpers and validation
│   │   ├── workflow.js                    # Workflow definitions and required documents
│   │   └── server.js                      # Express server entry point
│   ├── docs/API.md                        # API reference
│   ├── sql/                               # MySQL schema files
│   ├── uploads/                           # Private uploaded files; ignored by Git
│   └── package.json                       # Backend dependencies and maintenance scripts
├── docs/                                  # Project documentation
│   ├── archive/                           # Preserved older scripts and project snapshots
├── .env.example                           # Root environment template (never commit .env)
├── package.json                           # npm workspace and root command shortcuts
├── package-lock.json                      # Shared dependency lockfile
├── PROJECT_STRUCTURE.md                  # Folder guide for the project viva
├── README.md                              # Setup and run instructions
└── .gitignore
```

## How to explain the organization

- Frontend files are grouped by what the user does. For example, application review screens are under `frontend/src/features/applications/`.
- Reusable UI pieces live under `frontend/src/components/`.
- Backend modules keep an API route and its controller together for each feature. Shared services, middleware, and configuration stay in their own folders.
- SQL schemas are under `backend/sql/`; uploaded private files are under `backend/uploads/`.
- Root npm scripts workspaces-এর সঠিক script চালায়, তাই setup commands root folder থেকেই চালানো যায়।
- Older patch scripts and zipped snapshots are preserved in `docs/archive/` and excluded from Git to keep the active source tree clear.
