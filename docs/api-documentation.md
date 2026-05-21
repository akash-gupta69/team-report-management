# Team Report Management System - API Documentation

This document outlines the API endpoints, request bodies, query parameters, and example responses for the Team Report Management System backend.

- **Base URL**: `http://localhost:5000` (or as configured in `.env`)
- **Default Headers**: `Content-Type: application/json` (except for file upload endpoints)

---

## 1. Health & Welcome

### 1.1 Welcome Route
- **Endpoint**: `GET /`
- **Description**: Returns a simple welcome message and details.
- **Response**: `200 OK`
```json
{
  "message": "Welcome to the Team Report Management System API",
  "documentation": "/docs"
}
```

### 1.2 Health Check
- **Endpoint**: `GET /health`
- **Description**: Verifies if the backend API and server are healthy.
- **Response**: `200 OK`
```json
{
  "status": "UP",
  "timestamp": "2026-05-21T15:00:00.000Z",
  "message": "Team Report Management System API is running"
}
```

---

## 2. Employees

### 2.1 Create Employee
- **Endpoint**: `POST /employees`
- **Description**: Creates a new employee in the system.
- **Request Body**:
```json
{
  "name": "Jane Doe",
  "email": "jane.doe@example.com"
}
```
- **Responses**:
  - `201 Created`
    ```json
    {
      "message": "Employee created successfully.",
      "employee": {
        "id": 5,
        "name": "Jane Doe",
        "email": "jane.doe@example.com"
      }
    }
    ```
  - `400 Bad Request` (missing/invalid fields)
    ```json
    {
      "error": "ApplicationError",
      "message": "Name and email are required fields."
    }
    ```
  - `409 Conflict` (email already exists)
    ```json
    {
      "error": "ApplicationError",
      "message": "Employee with this email already exists."
    }
    ```

### 2.2 Get All Employees
- **Endpoint**: `GET /employees`
- **Description**: Retrieves a list of all employees in the system.
- **Response**: `200 OK`
```json
{
  "count": 2,
  "employees": [
    {
      "id": 1,
      "name": "Alice Smith",
      "email": "alice.smith@example.com"
    },
    {
      "id": 2,
      "name": "Bob Johnson",
      "email": "bob.johnson@example.com"
    }
  ]
}
```

---

## 3. Teams

### 3.1 Create Team
- **Endpoint**: `POST /teams`
- **Description**: Creates a new team in the system.
- **Request Body**:
```json
{
  "team_name": "Analytics & BI"
}
```
- **Responses**:
  - `201 Created`
    ```json
    {
      "message": "Team created successfully.",
      "team": {
        "id": 5,
        "team_name": "Analytics & BI"
      }
    }
    ```
  - `400 Bad Request` (missing/invalid name)
    ```json
    {
      "error": "ApplicationError",
      "message": "team_name is required and must be a non-empty string."
    }
    ```

### 3.2 Get All Teams
- **Endpoint**: `GET /teams`
- **Description**: Retrieves all teams in the system.
- **Response**: `200 OK`
```json
{
  "count": 2,
  "teams": [
    {
      "id": 1,
      "team_name": "Cloud Architecture"
    },
    {
      "id": 2,
      "team_name": "DevOps Pipeline"
    }
  ]
}
```

---

## 4. Mappings (Employee-Team Assignments)

### 4.1 Map Employee to Team
- **Endpoint**: `POST /teams/:teamId/employees/:employeeId`
- **Description**: Maps an existing employee to an existing team.
- **Responses**:
  - `201 Created`
    ```json
    {
      "message": "Employee mapped to team successfully.",
      "mapping": {
        "employee_id": 1,
        "team_id": 3,
        "assigned_at": "2026-05-21T15:10:00.000Z"
      }
    }
    ```
  - `404 Not Found` (employee or team does not exist)
    ```json
    {
      "error": "ApplicationError",
      "message": "Team with ID 999 not found."
    }
    ```
  - `409 Conflict` (already mapped)
    ```json
    {
      "error": "ApplicationError",
      "message": "Employee is already mapped to this team."
    }
    ```

### 4.2 Get Employees of a Team
- **Endpoint**: `GET /teams/:teamId/employees`
- **Description**: Returns all employees mapped to a specific team (uses SQL JOIN query).
- **Responses**:
  - `200 OK`
    ```json
    {
      "team_id": 1,
      "team_name": "Cloud Architecture",
      "count": 2,
      "employees": [
        {
          "employee_id": 1,
          "employee_name": "Alice Smith",
          "employee_email": "alice.smith@example.com",
          "assigned_at": "2026-05-21T14:30:00.000Z"
        },
        {
          "employee_id": 4,
          "employee_name": "Diana Prince",
          "employee_email": "diana.prince@example.com",
          "assigned_at": "2026-05-21T14:30:00.000Z"
        }
      ]
    }
    ```
  - `404 Not Found` (team does not exist)
    ```json
    {
      "error": "ApplicationError",
      "message": "Team with ID 999 not found."
    }
    ```

### 4.3 Get Teams of an Employee
- **Endpoint**: `GET /employees/:employeeId/teams`
- **Description**: Returns all teams an employee belongs to (uses SQL JOIN query).
- **Responses**:
  - `200 OK`
    ```json
    {
      "employee_id": 1,
      "employee_name": "Alice Smith",
      "employee_email": "alice.smith@example.com",
      "count": 2,
      "teams": [
        {
          "team_id": 1,
          "team_name": "Cloud Architecture",
          "assigned_at": "2026-05-21T14:30:00.000Z"
        },
        {
          "team_id": 2,
          "team_name": "DevOps Pipeline",
          "assigned_at": "2026-05-21T14:30:00.000Z"
        }
      ]
    }
    ```
  - `404 Not Found` (employee does not exist)
    ```json
    {
      "error": "ApplicationError",
      "message": "Employee with ID 999 not found."
    }
    ```

---

## 5. Reports

### 5.1 Upload Report
- **Endpoint**: `POST /upload-report`
- **Content-Type**: `multipart/form-data`
- **Description**: Uploads a report file to AWS S3 and logs metadata in PostgreSQL.
- **Request Parameters** (Form Data fields):
  - `file`: The file to upload (attached as file).
  - `team_id`: (Integer) The ID of the team.
  - `uploaded_by`: (Integer) The ID of the employee uploading the file.
- **Validation**:
  - Requires the employee to be assigned to the specified team. If not assigned, returns `403 Forbidden`.
- **Responses**:
  - `201 Created`
    ```json
    {
      "message": "Report uploaded and saved successfully.",
      "report": {
        "id": 4,
        "team_id": 1,
        "uploaded_by": 1,
        "file_name": "quarterly_budget.pdf",
        "s3_key": "reports/1716303000000_quarterly_budget.pdf",
        "status": "Uploaded",
        "uploaded_at": "2026-05-21T15:20:00.000Z"
      }
    }
    ```
  - `400 Bad Request` (missing parameters/file)
    ```json
    {
      "error": "ApplicationError",
      "message": "No file uploaded. Please upload a file under the field name \"file\" or \"report\"."
    }
    ```
  - `403 Forbidden` (employee not mapped to the team)
    ```json
    {
      "error": "ApplicationError",
      "message": "Employee is not assigned to this team."
    }
    ```
  - `404 Not Found` (employee or team does not exist)
    ```json
    {
      "error": "ApplicationError",
      "message": "Team with ID 999 not found."
    }
    ```

### 5.2 Get All Reports
- **Endpoint**: `GET /reports`
- **Description**: Returns all reports stored in the system (uses SQL JOIN query to include team names and employee names).
- **Response**: `200 OK`
```json
{
  "count": 1,
  "reports": [
    {
      "report_id": 1,
      "file_name": "cloud_setup_v1.pdf",
      "s3_key": "reports/1/cloud_setup_v1.pdf",
      "status": "Processed",
      "uploaded_at": "2026-05-20T04:30:00.000Z",
      "processed_at": "2026-05-20T04:35:00.000Z",
      "team_id": 1,
      "team_name": "Cloud Architecture",
      "uploader_id": 1,
      "uploader_name": "Alice Smith",
      "uploader_email": "alice.smith@example.com"
    }
  ]
}
```

### 5.3 Get Reports of a Team
- **Endpoint**: `GET /teams/:teamId/reports`
- **Description**: Returns all reports uploaded for a specific team (uses SQL JOIN query to include employee names).
- **Responses**:
  - `200 OK`
    ```json
    {
      "team_id": 1,
      "team_name": "Cloud Architecture",
      "count": 1,
      "reports": [
        {
          "report_id": 1,
          "file_name": "cloud_setup_v1.pdf",
          "s3_key": "reports/1/cloud_setup_v1.pdf",
          "status": "Processed",
          "uploaded_at": "2026-05-20T04:30:00.000Z",
          "processed_at": "2026-05-20T04:35:00.000Z",
          "uploader_id": 1,
          "uploader_name": "Alice Smith",
          "uploader_email": "alice.smith@example.com"
        }
      ]
    }
    ```
  - `404 Not Found` (team does not exist)
    ```json
    {
      "error": "ApplicationError",
      "message": "Team with ID 999 not found."
    }
    ```
