-- Seed Data for Team Report Management System

-- Seed Employees
INSERT INTO employees (name, email) VALUES
('Alice Smith', 'alice.smith@example.com'),
('Bob Johnson', 'bob.johnson@example.com'),
('Charlie Brown', 'charlie.brown@example.com'),
('Diana Prince', 'diana.prince@example.com')
ON CONFLICT (email) DO NOTHING;

-- Seed Teams
INSERT INTO teams (team_name) VALUES
('Cloud Architecture'),
('DevOps Pipeline'),
('Frontend UI'),
('Security Compliance');

-- Seed Mappings (Employee to Teams)
-- Assuming sequential IDs 1, 2, 3, 4 for employees and teams
INSERT INTO employee_teams (employee_id, team_id) VALUES
(1, 1), -- Alice in Cloud Architecture
(1, 2), -- Alice in DevOps Pipeline
(2, 2), -- Bob in DevOps Pipeline
(3, 3), -- Charlie in Frontend UI
(4, 4), -- Diana in Security Compliance
(4, 1)  -- Diana in Cloud Architecture
ON CONFLICT (employee_id, team_id) DO NOTHING;

-- Seed Reports
INSERT INTO reports (team_id, uploaded_by, file_name, s3_key, status, uploaded_at, processed_at) VALUES
(1, 1, 'cloud_setup_v1.pdf', 'reports/1/cloud_setup_v1.pdf', 'processed', '2026-05-20 10:00:00', '2026-05-20 10:05:00'),
(2, 2, 'ci_cd_deployment_log.txt', 'reports/2/ci_cd_deployment_log.txt', 'pending', '2026-05-21 14:30:00', NULL),
(4, 4, 'security_audit_q2.pdf', 'reports/4/security_audit_q2.pdf', 'pending', '2026-05-21 15:00:00', NULL);
