-- Schema-only layout for the new uniseba_db database.
-- Do not run against uniservice_db. No rows or demo accounts are created here.
CREATE TABLE account_identities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  account_type ENUM('STUDENT','ADMIN') NOT NULL,
  email VARCHAR(190) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_account_identity_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE student_details (
  id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  roll_no VARCHAR(50) DEFAULT NULL,
  student_id VARCHAR(50) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(32) DEFAULT NULL,
  father_name VARCHAR(120) DEFAULT NULL,
  mother_name VARCHAR(120) DEFAULT NULL,
  guardian_phone VARCHAR(32) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  faculty VARCHAR(120) DEFAULT NULL,
  department VARCHAR(120) DEFAULT NULL,
  hall VARCHAR(120) DEFAULT NULL,
  admission_status ENUM('ACTIVE','CANCELLED','READMITTED') NOT NULL DEFAULT 'ACTIVE',
  active_session VARCHAR(32) DEFAULT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  uuid CHAR(36) NOT NULL,
  photo_path VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_student_id (student_id),
  UNIQUE KEY uq_student_email (email),
  UNIQUE KEY uq_student_roll (roll_no),
  UNIQUE KEY uq_student_uuid (uuid),
  CONSTRAINT fk_student_identity FOREIGN KEY (id) REFERENCES account_identities(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE administration_details (
  id BIGINT UNSIGNED NOT NULL,
  user_name VARCHAR(120) NOT NULL,
  roll_no VARCHAR(50) DEFAULT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(32) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL,
  faculty VARCHAR(120) DEFAULT NULL,
  department VARCHAR(120) DEFAULT NULL,
  hall VARCHAR(120) DEFAULT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_user_name (user_name),
  UNIQUE KEY uq_admin_email (email),
  UNIQUE KEY uq_admin_roll (roll_no),
  CONSTRAINT fk_admin_identity FOREIGN KEY (id) REFERENCES account_identities(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE applications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  app_id VARCHAR(32) DEFAULT NULL,
  type ENUM('CANCELLATION','READMISSION') NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL,
  reason VARCHAR(255) NOT NULL,
  application_text TEXT DEFAULT NULL,
  guardian_text TEXT DEFAULT NULL,
  session_name VARCHAR(32) DEFAULT NULL,
  faculty VARCHAR(120) DEFAULT NULL,
  department VARCHAR(120) DEFAULT NULL,
  hall VARCHAR(120) DEFAULT NULL,
  phone VARCHAR(32) DEFAULT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'SUBMITTED',
  current_step VARCHAR(40) NOT NULL DEFAULT 'DEAN',
  fee_amount DECIMAL(10,2) NOT NULL DEFAULT 3000.00,
  fee_waived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  student_id_card VARCHAR(50) DEFAULT NULL,
  father_name VARCHAR(120) DEFAULT NULL,
  mother_name VARCHAR(120) DEFAULT NULL,
  base_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  hall_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  library_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  documents_handed_over_by BIGINT UNSIGNED DEFAULT NULL,
  documents_handed_over_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_app_id (app_id),
  KEY idx_app_student (student_id),
  KEY idx_app_handover_admin (documents_handed_over_by),
  CONSTRAINT fk_app_handover_admin FOREIGN KEY (documents_handed_over_by) REFERENCES administration_details(id),
  CONSTRAINT fk_app_student_details FOREIGN KEY (student_id) REFERENCES student_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE app_settings (
  setting_key VARCHAR(80) NOT NULL,
  setting_value JSON NOT NULL,
  updated_by BIGINT UNSIGNED DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key),
  KEY idx_setting_admin (updated_by),
  CONSTRAINT fk_setting_admin FOREIGN KEY (updated_by) REFERENCES administration_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED DEFAULT NULL,
  application_id BIGINT UNSIGNED DEFAULT NULL,
  action VARCHAR(80) NOT NULL,
  old_status VARCHAR(40) DEFAULT NULL,
  new_status VARCHAR(40) DEFAULT NULL,
  remark TEXT DEFAULT NULL,
  ip_address VARCHAR(64) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_identity (user_id),
  KEY idx_audit_app (application_id),
  CONSTRAINT fk_audit_identity FOREIGN KEY (user_id) REFERENCES account_identities(id),
  CONSTRAINT fk_audit_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE clearance_slips (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id BIGINT UNSIGNED NOT NULL,
  verify_token CHAR(64) NOT NULL,
  verify_code CHAR(12) NOT NULL,
  status ENUM('ACTIVE','USED','REVOKED') NOT NULL DEFAULT 'ACTIVE',
  issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  used_at DATETIME DEFAULT NULL,
  used_by BIGINT UNSIGNED DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_slip_app (application_id),
  UNIQUE KEY uq_slip_token (verify_token),
  UNIQUE KEY uq_slip_code (verify_code),
  KEY idx_slip_admin (used_by),
  CONSTRAINT fk_slip_app FOREIGN KEY (application_id) REFERENCES applications(id),
  CONSTRAINT fk_slip_admin FOREIGN KEY (used_by) REFERENCES administration_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE document_checklist (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id BIGINT UNSIGNED NOT NULL,
  item_name VARCHAR(160) NOT NULL,
  returned BOOLEAN NOT NULL DEFAULT FALSE,
  returned_at DATETIME DEFAULT NULL,
  returned_by BIGINT UNSIGNED DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_check_item (application_id,item_name),
  KEY idx_check_admin (returned_by),
  CONSTRAINT fk_check_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  CONSTRAINT fk_check_admin FOREIGN KEY (returned_by) REFERENCES administration_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE documents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id BIGINT UNSIGNED NOT NULL,
  uploaded_by BIGINT UNSIGNED NOT NULL,
  category VARCHAR(80) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_doc_app (application_id),
  KEY idx_doc_student (uploaded_by),
  CONSTRAINT fk_doc_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  CONSTRAINT fk_doc_student FOREIGN KEY (uploaded_by) REFERENCES student_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE it_cell_tasks (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id BIGINT UNSIGNED NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL,
  student_uuid CHAR(36) NOT NULL,
  status ENUM('PENDING','COMPLETED') NOT NULL DEFAULT 'PENDING',
  forwarded_by BIGINT UNSIGNED NOT NULL,
  forwarded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_by BIGINT UNSIGNED DEFAULT NULL,
  completed_at DATETIME DEFAULT NULL,
  remark TEXT DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_it_app (application_id),
  KEY idx_it_student (student_id),
  KEY idx_it_forwarder (forwarded_by),
  KEY idx_it_completer (completed_by),
  KEY idx_it_tasks_status (status),
  CONSTRAINT fk_it_task_app FOREIGN KEY (application_id) REFERENCES applications(id),
  CONSTRAINT fk_it_task_student FOREIGN KEY (student_id) REFERENCES student_details(id),
  CONSTRAINT fk_it_task_forwarder FOREIGN KEY (forwarded_by) REFERENCES administration_details(id),
  CONSTRAINT fk_it_task_completer FOREIGN KEY (completed_by) REFERENCES administration_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE notifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  application_id BIGINT UNSIGNED DEFAULT NULL,
  message VARCHAR(500) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_note_identity (user_id),
  KEY idx_note_app (application_id),
  CONSTRAINT fk_note_identity FOREIGN KEY (user_id) REFERENCES account_identities(id),
  CONSTRAINT fk_note_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE payments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  bank_name VARCHAR(100) NOT NULL DEFAULT 'Rupali Bank',
  transaction_ref VARCHAR(120) NOT NULL,
  receipt_path VARCHAR(255) DEFAULT NULL,
  status ENUM('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING',
  verified_by BIGINT UNSIGNED DEFAULT NULL,
  remark TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  gateway_url VARCHAR(1000) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_transaction (transaction_ref),
  KEY idx_payment_app (application_id),
  KEY idx_payment_admin (verified_by),
  CONSTRAINT fk_payment_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  CONSTRAINT fk_payment_admin FOREIGN KEY (verified_by) REFERENCES administration_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE register_entries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  serial_no VARCHAR(32) DEFAULT NULL,
  application_id BIGINT UNSIGNED NOT NULL,
  entry_date DATE NOT NULL,
  remark TEXT DEFAULT NULL,
  created_by BIGINT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_register_app (application_id),
  UNIQUE KEY uq_register_serial (serial_no),
  KEY idx_register_admin (created_by),
  CONSTRAINT fk_reg_app FOREIGN KEY (application_id) REFERENCES applications(id),
  CONSTRAINT fk_reg_admin FOREIGN KEY (created_by) REFERENCES administration_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE student_fees (
  student_id BIGINT UNSIGNED NOT NULL,
  hall_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  library_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  updated_by BIGINT UNSIGNED DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id),
  KEY idx_student_fees_admin (updated_by),
  CONSTRAINT fk_student_fees_student FOREIGN KEY (student_id) REFERENCES student_details(id) ON DELETE CASCADE,
  CONSTRAINT fk_student_fees_admin FOREIGN KEY (updated_by) REFERENCES administration_details(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE workflow_steps (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id BIGINT UNSIGNED NOT NULL,
  step_key VARCHAR(40) NOT NULL,
  title VARCHAR(120) NOT NULL,
  role_required VARCHAR(32) NOT NULL,
  position_no INT NOT NULL,
  parallel_group VARCHAR(40) DEFAULT NULL,
  status ENUM('PENDING','IN_PROGRESS','APPROVED','REJECTED','WAIVED') NOT NULL DEFAULT 'PENDING',
  acted_by BIGINT UNSIGNED DEFAULT NULL,
  remark TEXT DEFAULT NULL,
  acted_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_app_step (application_id,step_key),
  KEY idx_step_actor (acted_by),
  KEY idx_step_queue (role_required,status),
  CONSTRAINT fk_step_admin FOREIGN KEY (acted_by) REFERENCES administration_details(id),
  CONSTRAINT fk_step_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE VIEW account_profiles AS
SELECT s.id,s.name,s.roll_no,s.student_id,s.email,s.phone,s.father_name,s.mother_name,s.guardian_phone,
       s.password_hash,'STUDENT' AS role,s.faculty,s.department,s.hall,s.admission_status,s.active_session,
       s.is_active,s.created_at,s.uuid AS student_uuid,s.photo_path,'STUDENT' AS account_type
FROM student_details s
UNION ALL
SELECT a.id,a.user_name AS name,a.roll_no,NULL AS student_id,a.email,a.phone,NULL AS father_name,
       NULL AS mother_name,NULL AS guardian_phone,a.password_hash,a.role,a.faculty,a.department,a.hall,
       'ACTIVE' AS admission_status,NULL AS active_session,a.is_active,a.created_at,NULL AS student_uuid,
       NULL AS photo_path,'ADMIN' AS account_type
FROM administration_details a;

CREATE TABLE password_reset_codes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  code_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  used_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_password_reset_user_active (user_id, used_at, created_at),
  KEY idx_password_reset_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
