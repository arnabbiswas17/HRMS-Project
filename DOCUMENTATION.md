# HRMS (Human Resource Management System) Documentation

This document outlines the high-level features, system architecture, and database schema for the HRMS project as requested by the initial project requirements.

## 1. Core Features & Modules

### 1.1 Employee Management
- **Comprehensive Profiles:** Add, edit, and delete employee records securely.
- **Detailed Capture:** Track name, contact details, position, department, banking details, and employment status.
- **Search & Filtering:** Quickly locate employees using text search, department filters, and status dropdowns.
- **Profile Views:** Employees and Admins can view individual profiles, salary histories, and historical payroll records.

### 1.2 Salary Management
- **Salary Tracking:** Set, view, and update base salaries for employees.
- **Allowances & Deductions:** Manage housing, medical, and transport allowances alongside tax and social security deductions.
- **Historical Tracking:** Maintain historical records of salary revisions to preserve audit integrity.

### 1.3 Payroll Management
- **Automated Generation:** One-click monthly payroll generation for all active employees.
- **Dynamic Calculation:** Automatically aggregates basic salary, allowances, deductions, and bonuses to compute precise Net Salaries.
- **Payslip Notification:** Automatically sends beautifully formatted HTML payslip emails to employees when payrolls are marked as Paid.
- **Status Workflows:** Track payroll states (Draft, Processed, Approved, Paid).

### 1.4 Security & User Experience
- **Role-Based Access Control:** Distinct roles (`Admin`, `HR`, `Employee`) dictate what data can be viewed or modified.
- **Modern Interactive Dashboard:** Visual breakdown of departmental employee distribution via interactive charts and historical payroll trends.
- **Responsive Design:** Clean, intuitive UI built with vibrant gradients, modern typography, and robust Angular Material components.

---

## 2. System Architecture

The application is built using a modern decoupled architecture consisting of an ASP.NET Core backend and an Angular frontend, utilizing RESTful APIs for communication.

### 2.1 Frontend (Client Application)
- **Framework:** Angular 18 (Standalone Components Architecture)
- **UI Component Library:** Angular Material (Forms, Tables, Dialogs, SnackBars, Tabs)
- **Styling:** Vanilla CSS with custom modern design tokens (Glassmorphism, gradients, modern typography)
- **State Management & Data Fetching:** RxJS and Angular HTTP Client (`HttpClient`)
- **Key Modules:**
  - `Auth`: Handles JWT login, authentication guarding, and password management.
  - `Dashboard`: Aggregates analytics, charts, and recent audit activities.
  - `Employees`: CRUD operations, filtering, employee profiles.
  - `Salary & Payroll`: Complex forms for managing allowances, deductions, generation, and tracking.
- **Interceptors:** A global `AuthInterceptor` automatically attaches the JWT token to outgoing requests and gracefully handles `401 Unauthorized` responses by terminating invalid sessions.

### 2.2 Backend (API Service)
- **Framework:** Microsoft .NET 8 (ASP.NET Core Web API)
- **ORM:** Entity Framework Core 8
- **Authentication:** JWT Bearer Authentication & Role-based Authorization (`Admin`, `HR`, `Employee`)
- **Security:** Passwords are cryptographically hashed using `BCrypt`.
- **Services layer:** Contains business logic (e.g., `PayrollService`, `EmailService`) ensuring controllers remain thin.
- **Email Service:** Integration with SMTP for automated email notifications (payslips, welcome emails, leave status).

### 2.3 Database Layer
- **Engine:** Microsoft SQL Server
- **Schema Management:** Code-First Migrations via Entity Framework Core.

---

## 3. Database Schema

The database uses a relational structure designed to handle employee records, departmental configurations, salary constraints, and payroll tracking over time.

### Core Tables

#### `Users`
Stores authentication credentials and application roles.
- `Id` (Primary Key)
- `Username` (String, Unique)
- `Email` (String, Unique)
- `PasswordHash` (String)
- `Role` (String - Admin/HR/Employee)
- `CreatedAt`, `LastLogin` (DateTime)

#### `Departments`
Organizational structure for employees.
- `Id` (Primary Key)
- `Name` (String)
- `Description` (String)
- `ManagerId` (Integer, Nullable, Foreign Key -> Employees)
- `CreatedAt` (DateTime)

#### `Employees`
The central entity for the workforce.
- `Id` (Primary Key)
- `UserId` (Integer, Nullable, Foreign Key -> Users)
- `DepartmentId` (Integer, Foreign Key -> Departments)
- `FirstName`, `LastName`, `FullName` (String)
- `Email`, `Phone` (String)
- `DateOfBirth`, `DateHired`, `DateTerminated` (DateTime)
- `Gender`, `NationalId` (String)
- `Position` (String)
- `BankName`, `AccountNumber` (String)
- `Status` (Enum/String - Active, Inactive, OnLeave, Terminated)
- `ProfileImageUrl` (String)

#### `Salaries`
Tracks the current and historical compensation packages for employees.
- `Id` (Primary Key)
- `EmployeeId` (Integer, Foreign Key -> Employees)
- `EffectiveDate`, `EndDate` (DateTime)
- `BasicSalary`, `HousingAllowance`, `MedicalAllowance`, `TransportAllowance`, `OtherAllowances` (Decimal)
- `TaxDeduction`, `SocialSecurityDeduction`, `OtherDeductions` (Decimal)
- `IsActive` (Boolean - determines current salary package)

#### `Payrolls`
Records generated monthly payroll runs based on active salary packages.
- `Id` (Primary Key)
- `EmployeeId` (Integer, Foreign Key -> Employees)
- `Month`, `Year` (Integer)
- `BasicSalary`, `Bonus`, `TotalAllowances`, `TotalDeductions`, `GrossSalary`, `NetSalary` (Decimal)
- `Status` (String - Draft, Processed, Approved, Paid)
- `ProcessedDate`, `PaidDate` (DateTime, Nullable)

#### `LeaveRequests`
Tracks time-off requests.
- `Id` (Primary Key)
- `EmployeeId` (Integer, Foreign Key -> Employees)
- `LeaveType` (String)
- `StartDate`, `EndDate` (DateTime)
- `Status` (String - Pending, Approved, Rejected)
- `Reason`, `RejectionReason` (String)

#### `AuditLogs`
Maintains a security trail of administrative actions.
- `Id` (Primary Key)
- `Action` (String)
- `Entity` (String)
- `Timestamp` (DateTime)

## 4. Database Schema Diagram

```mermaid
erDiagram
    Users ||--o{ Employees : "1:1 or 1:N"
    Departments ||--o{ Employees : "contains"
    Employees ||--o{ Salaries : "has"
    Employees ||--o{ Payrolls : "receives"
    Employees ||--o{ LeaveRequests : "requests"
    Employees }|--o| Departments : "manages"

    Users {
        int Id PK
        string Username
        string PasswordHash
        string Role
    }
    
    Departments {
        int Id PK
        string Name
        int ManagerId FK
    }

    Employees {
        int Id PK
        int UserId FK
        int DepartmentId FK
        string FullName
        string Status
    }

    Salaries {
        int Id PK
        int EmployeeId FK
        decimal BasicSalary
        boolean IsActive
    }

    Payrolls {
        int Id PK
        int EmployeeId FK
        int Month
        int Year
        decimal NetSalary
    }

    LeaveRequests {
        int Id PK
        int EmployeeId FK
        string LeaveType
        string Status
    }

    AuditLogs {
        int Id PK
        string Action
        string Entity
        string PerformedBy
        DateTime Timestamp
    }
```
