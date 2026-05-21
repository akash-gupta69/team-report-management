-- Common SQL Queries for Team Report Management System

-- 1. Get all employees in a specific team (JOIN query)
-- Used in GET /teams/:teamId/employees
SELECT 
    e.id AS employee_id,
    e.name AS employee_name,
    e.email AS employee_email,
    et.assigned_at
FROM employees e
INNER JOIN employee_teams et ON e.id = et.employee_id
WHERE et.team_id = $1;

-- 2. Get all teams a specific employee belongs to (JOIN query)
-- Used in GET /employees/:employeeId/teams
SELECT 
    t.id AS team_id,
    t.team_name,
    et.assigned_at
FROM teams t
INNER JOIN employee_teams et ON t.id = et.team_id
WHERE et.employee_id = $1;

-- 3. Get all reports with details of who uploaded it and for which team (JOIN query)
-- Used in GET /reports
SELECT 
    r.id AS report_id,
    r.file_name,
    r.s3_key,
    r.status,
    r.uploaded_at,
    r.processed_at,
    t.id AS team_id,
    t.team_name,
    e.id AS uploader_id,
    e.name AS uploader_name,
    e.email AS uploader_email
FROM reports r
LEFT JOIN teams t ON r.team_id = t.id
LEFT JOIN employees e ON r.uploaded_by = e.id
ORDER BY r.uploaded_at DESC;

-- 4. Get all reports for a specific team with uploader details (JOIN query)
-- Used in GET /teams/:teamId/reports
SELECT 
    r.id AS report_id,
    r.file_name,
    r.s3_key,
    r.status,
    r.uploaded_at,
    r.processed_at,
    e.id AS uploader_id,
    e.name AS uploader_name,
    e.email AS uploader_email
FROM reports r
LEFT JOIN employees e ON r.uploaded_by = e.id
WHERE r.team_id = $1
ORDER BY r.uploaded_at DESC;
