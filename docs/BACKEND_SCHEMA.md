# Backend Database Schema

> **Project:** Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine  
> **Database Engine:** MySQL 8.0  
> **Last Updated:** 2025-07-14

---

## Table of Contents

1. [Database Overview](#1-database-overview)  
2. [ER Diagram](#2-er-diagram)  
3. [Table Definitions](#3-table-definitions)  
4. [Complete SQL CREATE TABLE Statements](#4-complete-sql-create-table-statements)  
5. [Relationships Summary](#5-relationships-summary)  
6. [Indexes](#6-indexes)  
7. [Data Types Rationale](#7-data-types-rationale)  
8. [Sample Seed Data](#8-sample-seed-data)  
9. [Migration Strategy](#9-migration-strategy)  

---

## 1. Database Overview

The Student Management System uses a **MySQL 8.0** relational database following **Third Normal Form (3NF)** normalization principles. The schema is designed to support multi-role access (Admin, Teacher, Student) across eight functional modules: Authentication, Students, Teachers, Courses, Attendance, Marks/Results, Notices, and Documents.

### Design Principles

| Principle | Implementation |
|---|---|
| **Normalization** | 3NF — eliminates redundancy; each fact is stored once |
| **Referential Integrity** | All foreign keys enforced with appropriate `ON DELETE` / `ON UPDATE` actions |
| **Unique Constraints** | Business-critical fields (email, enrollment numbers, employee IDs) are uniquely constrained |
| **Composite Uniqueness** | Junction / bridge tables use composite unique keys to prevent duplicate associations |
| **Audit Columns** | Every table carries `created_at` and most carry `updated_at` timestamps |
| **Soft Configuration** | Boolean `is_active` / `is_published` flags for logical state management |
| **Charset** | `utf8mb4` with `utf8mb4_unicode_ci` collation for full Unicode support |

### Schema Statistics

| Metric | Value |
|---|---|
| Total Tables | 11 |
| Total Foreign Keys | 14 |
| Enum Columns | 6 |
| Junction / Bridge Tables | 2 (`enrollments`, `attendance_records`) |

---

## 2. ER Diagram

```mermaid
erDiagram
    users {
        INT id PK
        VARCHAR email
        VARCHAR password_hash
        ENUM role
        BOOLEAN is_active
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    students {
        INT id PK
        INT user_id FK
        VARCHAR first_name
        VARCHAR last_name
        VARCHAR enrollment_number
        DATE date_of_birth
        ENUM gender
        VARCHAR phone
        TEXT address
        VARCHAR department
        INT semester
        DATE admission_date
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    teachers {
        INT id PK
        INT user_id FK
        VARCHAR first_name
        VARCHAR last_name
        VARCHAR employee_id
        VARCHAR department
        VARCHAR designation
        VARCHAR phone
        VARCHAR qualification
        VARCHAR specialization
        DATE joining_date
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    courses {
        INT id PK
        VARCHAR course_code
        VARCHAR course_name
        TEXT description
        VARCHAR department
        INT semester
        INT credits
        INT teacher_id FK
        VARCHAR academic_year
        BOOLEAN is_active
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    enrollments {
        INT id PK
        INT student_id FK
        INT course_id FK
        TIMESTAMP enrolled_at
        ENUM status
    }

    attendance_sessions {
        INT id PK
        INT course_id FK
        DATE date
        INT created_by FK
        TIMESTAMP created_at
    }

    attendance_records {
        INT id PK
        INT session_id FK
        INT student_id FK
        ENUM status
    }

    assessments {
        INT id PK
        INT course_id FK
        VARCHAR title
        ENUM type
        DECIMAL max_marks
        DATE date
        INT created_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    marks {
        INT id PK
        INT assessment_id FK
        INT student_id FK
        DECIMAL marks_obtained
        TEXT remarks
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    notices {
        INT id PK
        VARCHAR title
        TEXT content
        ENUM target_role
        INT published_by FK
        BOOLEAN is_published
        DATE publish_date
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    files {
        INT id PK
        VARCHAR filename
        VARCHAR original_name
        VARCHAR mime_type
        INT file_size
        VARCHAR storage_path
        INT uploaded_by FK
        INT course_id FK
        TEXT description
        TIMESTAMP created_at
    }

    users ||--o| students : "has profile"
    users ||--o| teachers : "has profile"
    teachers ||--o{ courses : "teaches"
    students ||--o{ enrollments : "enrolls in"
    courses ||--o{ enrollments : "has enrollments"
    courses ||--o{ attendance_sessions : "has sessions"
    users ||--o{ attendance_sessions : "creates"
    attendance_sessions ||--o{ attendance_records : "contains"
    students ||--o{ attendance_records : "has records"
    courses ||--o{ assessments : "has assessments"
    users ||--o{ assessments : "creates"
    assessments ||--o{ marks : "has marks"
    students ||--o{ marks : "receives marks"
    users ||--o{ notices : "publishes"
    users ||--o{ files : "uploads"
    courses ||--o{ files : "has files"
```

---

## 3. Table Definitions

### 3.1 `users`

> Central authentication table. Every person in the system (admin, teacher, or student) has exactly one row here.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique user identifier |
| `email` | `VARCHAR(255)` | `UNIQUE`, `NOT NULL` | Login email address |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | bcrypt-hashed password (60 chars typical) |
| `role` | `ENUM('admin','teacher','student')` | `NOT NULL` | Authorization role |
| `is_active` | `BOOLEAN` | `DEFAULT true` | Soft-disable flag; inactive users cannot log in |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Row creation time |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Last modification time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Unique Index** | `email` |

---

### 3.2 `students`

> Extended profile for users with the `student` role. One-to-one relationship with `users`.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique student identifier |
| `user_id` | `INT` | `UNIQUE`, `NOT NULL`, `FK → users.id` | Link to authentication record |
| `first_name` | `VARCHAR(100)` | `NOT NULL` | Student's first name |
| `last_name` | `VARCHAR(100)` | `NOT NULL` | Student's last name |
| `enrollment_number` | `VARCHAR(50)` | `UNIQUE`, `NOT NULL` | University enrollment / roll number |
| `date_of_birth` | `DATE` | `NULL` | Date of birth |
| `gender` | `ENUM('male','female','other')` | `NULL` | Gender identity |
| `phone` | `VARCHAR(20)` | `NULL` | Contact phone number |
| `address` | `TEXT` | `NULL` | Residential address |
| `department` | `VARCHAR(100)` | `NOT NULL` | Academic department (e.g., "Computer Science") |
| `semester` | `INT` | `NOT NULL` | Current semester (1–8 typical) |
| `admission_date` | `DATE` | `NULL` | Date of admission |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Row creation time |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Last modification time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `user_id` → `users(id)` ON DELETE CASCADE |
| **Unique Index** | `user_id` |
| **Unique Index** | `enrollment_number` |
| **Index** | `department` |

---

### 3.3 `teachers`

> Extended profile for users with the `teacher` role. One-to-one relationship with `users`.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique teacher identifier |
| `user_id` | `INT` | `UNIQUE`, `NOT NULL`, `FK → users.id` | Link to authentication record |
| `first_name` | `VARCHAR(100)` | `NOT NULL` | Teacher's first name |
| `last_name` | `VARCHAR(100)` | `NOT NULL` | Teacher's last name |
| `employee_id` | `VARCHAR(50)` | `UNIQUE`, `NOT NULL` | Institution employee ID |
| `department` | `VARCHAR(100)` | `NOT NULL` | Academic department |
| `designation` | `VARCHAR(100)` | `NULL` | Job title (e.g., "Assistant Professor") |
| `phone` | `VARCHAR(20)` | `NULL` | Contact phone number |
| `qualification` | `VARCHAR(255)` | `NULL` | Highest qualification (e.g., "Ph.D. Computer Science") |
| `specialization` | `VARCHAR(255)` | `NULL` | Research / teaching specialization |
| `joining_date` | `DATE` | `NULL` | Date of joining the institution |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Row creation time |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Last modification time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `user_id` → `users(id)` ON DELETE CASCADE |
| **Unique Index** | `user_id` |
| **Unique Index** | `employee_id` |
| **Index** | `department` |

---

### 3.4 `courses`

> Academic courses offered by the institution. Each course is assigned to one teacher.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique course identifier |
| `course_code` | `VARCHAR(20)` | `UNIQUE`, `NOT NULL` | Short code (e.g., "CS301") |
| `course_name` | `VARCHAR(255)` | `NOT NULL` | Full course title |
| `description` | `TEXT` | `NULL` | Syllabus summary or description |
| `department` | `VARCHAR(100)` | `NOT NULL` | Offering department |
| `semester` | `INT` | `NOT NULL` | Target semester |
| `credits` | `INT` | `NOT NULL` | Credit hours |
| `teacher_id` | `INT` | `NULL`, `FK → teachers.id` | Assigned teacher (nullable if unassigned) |
| `academic_year` | `VARCHAR(20)` | `NOT NULL` | Academic year (e.g., "2025-26") |
| `is_active` | `BOOLEAN` | `DEFAULT true` | Whether the course is currently offered |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Row creation time |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Last modification time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `teacher_id` → `teachers(id)` ON DELETE SET NULL |
| **Unique Index** | `course_code` |
| **Index** | `teacher_id` |
| **Index** | `department` |
| **Index** | `semester` |

---

### 3.5 `enrollments`

> Junction table linking students to courses. The composite unique constraint prevents duplicate enrollments.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique enrollment identifier |
| `student_id` | `INT` | `NOT NULL`, `FK → students.id` | Enrolled student |
| `course_id` | `INT` | `NOT NULL`, `FK → courses.id` | Target course |
| `enrolled_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Enrollment timestamp |
| `status` | `ENUM('active','dropped','completed')` | `DEFAULT 'active'` | Enrollment lifecycle state |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `student_id` → `students(id)` ON DELETE CASCADE |
| **Foreign Key** | `course_id` → `courses(id)` ON DELETE CASCADE |
| **Unique Composite** | `(student_id, course_id)` |

---

### 3.6 `attendance_sessions`

> Represents a single attendance-taking event for a course on a specific date.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique session identifier |
| `course_id` | `INT` | `NOT NULL`, `FK → courses.id` | Course for which attendance is taken |
| `date` | `DATE` | `NOT NULL` | Date of the session |
| `created_by` | `INT` | `NOT NULL`, `FK → users.id` | Teacher/admin who created the session |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Row creation time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `course_id` → `courses(id)` ON DELETE CASCADE |
| **Foreign Key** | `created_by` → `users(id)` ON DELETE RESTRICT |
| **Index** | `course_id, date` (composite) |

---

### 3.7 `attendance_records`

> Individual student attendance entries within a session. The composite unique key ensures one record per student per session.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique record identifier |
| `session_id` | `INT` | `NOT NULL`, `FK → attendance_sessions.id` | Parent attendance session |
| `student_id` | `INT` | `NOT NULL`, `FK → students.id` | Student being marked |
| `status` | `ENUM('present','absent','late')` | `NOT NULL` | Attendance status |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `session_id` → `attendance_sessions(id)` ON DELETE CASCADE |
| **Foreign Key** | `student_id` → `students(id)` ON DELETE CASCADE |
| **Unique Composite** | `(session_id, student_id)` |

---

### 3.8 `assessments`

> Defines an evaluative event (quiz, midterm, final, assignment, project) for a course.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique assessment identifier |
| `course_id` | `INT` | `NOT NULL`, `FK → courses.id` | Associated course |
| `title` | `VARCHAR(255)` | `NOT NULL` | Assessment title (e.g., "Midterm Exam") |
| `type` | `ENUM('quiz','midterm','final','assignment','project')` | `NOT NULL` | Category of assessment |
| `max_marks` | `DECIMAL(6,2)` | `NOT NULL` | Maximum achievable marks |
| `date` | `DATE` | `NULL` | Scheduled date |
| `created_by` | `INT` | `NOT NULL`, `FK → users.id` | Teacher/admin who created it |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Row creation time |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Last modification time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `course_id` → `courses(id)` ON DELETE CASCADE |
| **Foreign Key** | `created_by` → `users(id)` ON DELETE RESTRICT |
| **Index** | `course_id` |

---

### 3.9 `marks`

> Stores the marks obtained by a student for a specific assessment. Composite unique key prevents duplicate grading.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique mark record identifier |
| `assessment_id` | `INT` | `NOT NULL`, `FK → assessments.id` | Parent assessment |
| `student_id` | `INT` | `NOT NULL`, `FK → students.id` | Student who was graded |
| `marks_obtained` | `DECIMAL(6,2)` | `NOT NULL` | Marks scored |
| `remarks` | `TEXT` | `NULL` | Optional teacher comments |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Row creation time |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Last modification time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `assessment_id` → `assessments(id)` ON DELETE CASCADE |
| **Foreign Key** | `student_id` → `students(id)` ON DELETE CASCADE |
| **Unique Composite** | `(assessment_id, student_id)` |

---

### 3.10 `notices`

> System-wide or role-targeted announcements published by administrators or teachers.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique notice identifier |
| `title` | `VARCHAR(255)` | `NOT NULL` | Notice headline |
| `content` | `TEXT` | `NOT NULL` | Full notice body |
| `target_role` | `ENUM('all','admin','teacher','student')` | `DEFAULT 'all'` | Intended audience |
| `published_by` | `INT` | `NOT NULL`, `FK → users.id` | Author |
| `is_published` | `BOOLEAN` | `DEFAULT false` | Whether the notice is visible |
| `publish_date` | `DATE` | `NULL` | Scheduled publication date |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Row creation time |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Last modification time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `published_by` → `users(id)` ON DELETE RESTRICT |
| **Index** | `target_role` |
| **Index** | `is_published` |
| **Index** | `publish_date` |

---

### 3.11 `files`

> File metadata for documents uploaded to the system (course materials, assignments, etc.). Actual file binaries are stored on disk or cloud storage; this table tracks metadata only.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Unique file identifier |
| `filename` | `VARCHAR(255)` | `NOT NULL` | System-generated unique filename (UUID-based) |
| `original_name` | `VARCHAR(255)` | `NOT NULL` | Original filename as uploaded |
| `mime_type` | `VARCHAR(100)` | `NOT NULL` | MIME type (e.g., `application/pdf`) |
| `file_size` | `INT` | `NOT NULL` | File size in bytes |
| `storage_path` | `VARCHAR(500)` | `NOT NULL` | Path to file on storage volume |
| `uploaded_by` | `INT` | `NOT NULL`, `FK → users.id` | Uploader |
| `course_id` | `INT` | `NULL`, `FK → courses.id` | Associated course (nullable for general files) |
| `description` | `TEXT` | `NULL` | File description |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Upload time |

| Key Type | Column(s) |
|---|---|
| **Primary Key** | `id` |
| **Foreign Key** | `uploaded_by` → `users(id)` ON DELETE RESTRICT |
| **Foreign Key** | `course_id` → `courses(id)` ON DELETE SET NULL |
| **Index** | `uploaded_by` |
| **Index** | `course_id` |

---

## 4. Complete SQL CREATE TABLE Statements

```sql
-- ============================================================
-- Student Management System — Full Schema
-- Database: MySQL 8.0
-- Charset: utf8mb4 / utf8mb4_unicode_ci
-- ============================================================

CREATE DATABASE IF NOT EXISTS student_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management;

-- ============================================================
-- 1. users
-- ============================================================
CREATE TABLE users (
    id            INT           AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(255)  NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    role          ENUM('admin', 'teacher', 'student') NOT NULL,
    is_active     BOOLEAN       DEFAULT true,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 2. students
-- ============================================================
CREATE TABLE students (
    id                 INT           AUTO_INCREMENT PRIMARY KEY,
    user_id            INT           NOT NULL,
    first_name         VARCHAR(100)  NOT NULL,
    last_name          VARCHAR(100)  NOT NULL,
    enrollment_number  VARCHAR(50)   NOT NULL,
    date_of_birth      DATE          NULL,
    gender             ENUM('male', 'female', 'other') NULL,
    phone              VARCHAR(20)   NULL,
    address            TEXT          NULL,
    department         VARCHAR(100)  NOT NULL,
    semester           INT           NOT NULL,
    admission_date     DATE          NULL,
    created_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX idx_students_user_id (user_id),
    UNIQUE INDEX idx_students_enrollment (enrollment_number),
    INDEX idx_students_department (department),

    CONSTRAINT fk_students_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 3. teachers
-- ============================================================
CREATE TABLE teachers (
    id              INT           AUTO_INCREMENT PRIMARY KEY,
    user_id         INT           NOT NULL,
    first_name      VARCHAR(100)  NOT NULL,
    last_name       VARCHAR(100)  NOT NULL,
    employee_id     VARCHAR(50)   NOT NULL,
    department      VARCHAR(100)  NOT NULL,
    designation     VARCHAR(100)  NULL,
    phone           VARCHAR(20)   NULL,
    qualification   VARCHAR(255)  NULL,
    specialization  VARCHAR(255)  NULL,
    joining_date    DATE          NULL,
    created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX idx_teachers_user_id (user_id),
    UNIQUE INDEX idx_teachers_employee_id (employee_id),
    INDEX idx_teachers_department (department),

    CONSTRAINT fk_teachers_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 4. courses
-- ============================================================
CREATE TABLE courses (
    id             INT           AUTO_INCREMENT PRIMARY KEY,
    course_code    VARCHAR(20)   NOT NULL,
    course_name    VARCHAR(255)  NOT NULL,
    description    TEXT          NULL,
    department     VARCHAR(100)  NOT NULL,
    semester       INT           NOT NULL,
    credits        INT           NOT NULL,
    teacher_id     INT           NULL,
    academic_year  VARCHAR(20)   NOT NULL,
    is_active      BOOLEAN       DEFAULT true,
    created_at     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX idx_courses_code (course_code),
    INDEX idx_courses_teacher (teacher_id),
    INDEX idx_courses_department (department),
    INDEX idx_courses_semester (semester),

    CONSTRAINT fk_courses_teacher
        FOREIGN KEY (teacher_id) REFERENCES teachers(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 5. enrollments
-- ============================================================
CREATE TABLE enrollments (
    id          INT       AUTO_INCREMENT PRIMARY KEY,
    student_id  INT       NOT NULL,
    course_id   INT       NOT NULL,
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status      ENUM('active', 'dropped', 'completed') DEFAULT 'active',

    UNIQUE INDEX idx_enrollments_unique (student_id, course_id),

    CONSTRAINT fk_enrollments_student
        FOREIGN KEY (student_id) REFERENCES students(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_enrollments_course
        FOREIGN KEY (course_id) REFERENCES courses(id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 6. attendance_sessions
-- ============================================================
CREATE TABLE attendance_sessions (
    id          INT       AUTO_INCREMENT PRIMARY KEY,
    course_id   INT       NOT NULL,
    date        DATE      NOT NULL,
    created_by  INT       NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_attsess_course_date (course_id, date),

    CONSTRAINT fk_attsess_course
        FOREIGN KEY (course_id) REFERENCES courses(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_attsess_created_by
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 7. attendance_records
-- ============================================================
CREATE TABLE attendance_records (
    id          INT   AUTO_INCREMENT PRIMARY KEY,
    session_id  INT   NOT NULL,
    student_id  INT   NOT NULL,
    status      ENUM('present', 'absent', 'late') NOT NULL,

    UNIQUE INDEX idx_attrec_unique (session_id, student_id),

    CONSTRAINT fk_attrec_session
        FOREIGN KEY (session_id) REFERENCES attendance_sessions(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_attrec_student
        FOREIGN KEY (student_id) REFERENCES students(id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 8. assessments
-- ============================================================
CREATE TABLE assessments (
    id          INT            AUTO_INCREMENT PRIMARY KEY,
    course_id   INT            NOT NULL,
    title       VARCHAR(255)   NOT NULL,
    type        ENUM('quiz', 'midterm', 'final', 'assignment', 'project') NOT NULL,
    max_marks   DECIMAL(6, 2)  NOT NULL,
    date        DATE           NULL,
    created_by  INT            NOT NULL,
    created_at  TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_assessments_course (course_id),

    CONSTRAINT fk_assessments_course
        FOREIGN KEY (course_id) REFERENCES courses(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_assessments_created_by
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 9. marks
-- ============================================================
CREATE TABLE marks (
    id              INT            AUTO_INCREMENT PRIMARY KEY,
    assessment_id   INT            NOT NULL,
    student_id      INT            NOT NULL,
    marks_obtained  DECIMAL(6, 2)  NOT NULL,
    remarks         TEXT           NULL,
    created_at      TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX idx_marks_unique (assessment_id, student_id),

    CONSTRAINT fk_marks_assessment
        FOREIGN KEY (assessment_id) REFERENCES assessments(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_marks_student
        FOREIGN KEY (student_id) REFERENCES students(id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 10. notices
-- ============================================================
CREATE TABLE notices (
    id            INT           AUTO_INCREMENT PRIMARY KEY,
    title         VARCHAR(255)  NOT NULL,
    content       TEXT          NOT NULL,
    target_role   ENUM('all', 'admin', 'teacher', 'student') DEFAULT 'all',
    published_by  INT           NOT NULL,
    is_published  BOOLEAN       DEFAULT false,
    publish_date  DATE          NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_notices_target (target_role),
    INDEX idx_notices_published (is_published),
    INDEX idx_notices_date (publish_date),

    CONSTRAINT fk_notices_published_by
        FOREIGN KEY (published_by) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 11. files
-- ============================================================
CREATE TABLE files (
    id            INT           AUTO_INCREMENT PRIMARY KEY,
    filename      VARCHAR(255)  NOT NULL,
    original_name VARCHAR(255)  NOT NULL,
    mime_type     VARCHAR(100)  NOT NULL,
    file_size     INT           NOT NULL,
    storage_path  VARCHAR(500)  NOT NULL,
    uploaded_by   INT           NOT NULL,
    course_id     INT           NULL,
    description   TEXT          NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_files_uploaded_by (uploaded_by),
    INDEX idx_files_course (course_id),

    CONSTRAINT fk_files_uploaded_by
        FOREIGN KEY (uploaded_by) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_files_course
        FOREIGN KEY (course_id) REFERENCES courses(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 5. Relationships Summary

| # | Foreign Key Constraint | Source Table.Column | Target Table.Column | ON DELETE | ON UPDATE | Relationship |
|---|---|---|---|---|---|---|
| 1 | `fk_students_user` | `students.user_id` | `users.id` | CASCADE | CASCADE | One-to-One |
| 2 | `fk_teachers_user` | `teachers.user_id` | `users.id` | CASCADE | CASCADE | One-to-One |
| 3 | `fk_courses_teacher` | `courses.teacher_id` | `teachers.id` | SET NULL | CASCADE | Many-to-One |
| 4 | `fk_enrollments_student` | `enrollments.student_id` | `students.id` | CASCADE | CASCADE | Many-to-One |
| 5 | `fk_enrollments_course` | `enrollments.course_id` | `courses.id` | CASCADE | CASCADE | Many-to-One |
| 6 | `fk_attsess_course` | `attendance_sessions.course_id` | `courses.id` | CASCADE | CASCADE | Many-to-One |
| 7 | `fk_attsess_created_by` | `attendance_sessions.created_by` | `users.id` | RESTRICT | CASCADE | Many-to-One |
| 8 | `fk_attrec_session` | `attendance_records.session_id` | `attendance_sessions.id` | CASCADE | CASCADE | Many-to-One |
| 9 | `fk_attrec_student` | `attendance_records.student_id` | `students.id` | CASCADE | CASCADE | Many-to-One |
| 10 | `fk_assessments_course` | `assessments.course_id` | `courses.id` | CASCADE | CASCADE | Many-to-One |
| 11 | `fk_assessments_created_by` | `assessments.created_by` | `users.id` | RESTRICT | CASCADE | Many-to-One |
| 12 | `fk_marks_assessment` | `marks.assessment_id` | `assessments.id` | CASCADE | CASCADE | Many-to-One |
| 13 | `fk_marks_student` | `marks.student_id` | `students.id` | CASCADE | CASCADE | Many-to-One |
| 14 | `fk_notices_published_by` | `notices.published_by` | `users.id` | RESTRICT | CASCADE | Many-to-One |
| 15 | `fk_files_uploaded_by` | `files.uploaded_by` | `users.id` | RESTRICT | CASCADE | Many-to-One |
| 16 | `fk_files_course` | `files.course_id` | `courses.id` | SET NULL | CASCADE | Many-to-One |

> [!IMPORTANT]
> **ON DELETE RESTRICT** is used for `created_by`, `published_by`, and `uploaded_by` foreign keys to prevent accidental deletion of users who have authored content. The referenced user must first be deactivated (`is_active = false`) rather than deleted.

> [!NOTE]
> **ON DELETE SET NULL** is used for `courses.teacher_id` and `files.course_id` so that removing a teacher or course does not destroy the dependent record — instead, the reference is simply cleared.

---

## 6. Indexes

All indexes beyond auto-generated primary key indexes, with justifications:

| Index Name | Table | Column(s) | Type | Justification |
|---|---|---|---|---|
| `idx_users_email` | `users` | `email` | UNIQUE | Login lookups by email; enforces uniqueness |
| `idx_students_user_id` | `students` | `user_id` | UNIQUE | JOIN with `users` on login; enforces 1:1 |
| `idx_students_enrollment` | `students` | `enrollment_number` | UNIQUE | Search by enrollment number; enforces uniqueness |
| `idx_students_department` | `students` | `department` | INDEX | Filter students by department |
| `idx_teachers_user_id` | `teachers` | `user_id` | UNIQUE | JOIN with `users` on login; enforces 1:1 |
| `idx_teachers_employee_id` | `teachers` | `employee_id` | UNIQUE | Lookup by employee ID; enforces uniqueness |
| `idx_teachers_department` | `teachers` | `department` | INDEX | Filter teachers by department |
| `idx_courses_code` | `courses` | `course_code` | UNIQUE | Lookup by course code; enforces uniqueness |
| `idx_courses_teacher` | `courses` | `teacher_id` | INDEX | List courses by teacher (FK join optimization) |
| `idx_courses_department` | `courses` | `department` | INDEX | Filter courses by department |
| `idx_courses_semester` | `courses` | `semester` | INDEX | Filter courses by semester |
| `idx_enrollments_unique` | `enrollments` | `(student_id, course_id)` | UNIQUE | Prevents duplicate enrollment; covers JOINs |
| `idx_attsess_course_date` | `attendance_sessions` | `(course_id, date)` | INDEX | Fetch sessions for a course on a date range |
| `idx_attrec_unique` | `attendance_records` | `(session_id, student_id)` | UNIQUE | Prevents duplicate marking; covers JOINs |
| `idx_assessments_course` | `assessments` | `course_id` | INDEX | List assessments for a course |
| `idx_marks_unique` | `marks` | `(assessment_id, student_id)` | UNIQUE | Prevents duplicate grading; covers JOINs |
| `idx_notices_target` | `notices` | `target_role` | INDEX | Filter notices by audience |
| `idx_notices_published` | `notices` | `is_published` | INDEX | Filter published vs. draft notices |
| `idx_notices_date` | `notices` | `publish_date` | INDEX | Sort/filter by publication date |
| `idx_files_uploaded_by` | `files` | `uploaded_by` | INDEX | List files by uploader |
| `idx_files_course` | `files` | `course_id` | INDEX | List files for a course |

---

## 7. Data Types Rationale

| Data Type | Used For | Rationale |
|---|---|---|
| `INT AUTO_INCREMENT` | All primary keys | Standard surrogate key; supports up to ~2.1 billion rows; avoids UUID overhead in JOINs |
| `VARCHAR(255)` | Email, names, titles | Generous but bounded; indexes on `VARCHAR(255)` are efficient in InnoDB with the `utf8mb4` prefix |
| `VARCHAR(50)` | Enrollment numbers, employee IDs | Bounded to realistic lengths for institutional IDs |
| `VARCHAR(20)` | Course codes, phone, academic year | Short fixed-format strings |
| `VARCHAR(100)` | Department, designation | Medium-length descriptive fields |
| `VARCHAR(500)` | `storage_path` | File system paths can be long, especially with nested directories |
| `TEXT` | Address, description, content, remarks | Unbounded text; not indexed directly (use full-text indexes if search is needed) |
| `ENUM(...)` | Role, gender, status, type, target_role | Enforces domain constraints at the database level; stored as 1–2 bytes internally |
| `BOOLEAN` | `is_active`, `is_published` | Stored as `TINYINT(1)` in MySQL; clean semantic intent |
| `DATE` | Birth dates, session dates, joining dates | Day-precision dates without time component |
| `TIMESTAMP` | `created_at`, `updated_at`, `enrolled_at` | Automatic timezone-aware timestamps; supports `ON UPDATE CURRENT_TIMESTAMP` |
| `DECIMAL(6,2)` | `max_marks`, `marks_obtained` | Exact numeric type avoids floating-point rounding; supports up to 9999.99 |
| `INT` (non-PK) | `semester`, `credits`, `file_size` | Whole numbers; `file_size` in bytes supports files up to ~2 GB |

> [!TIP]
> `DECIMAL` is preferred over `FLOAT`/`DOUBLE` for marks because academic grading requires exact decimal arithmetic. A `FLOAT` value of `99.99` could be stored as `99.98999786...`, causing comparison and display issues.

---

## 8. Sample Seed Data

The application seeds the database on first run (or via a dedicated seed script) to provide a functional starting point for development and demonstration.

### 8.1 Seed Data Overview

| Entity | Count | Details |
|---|---|---|
| **Admin User** | 1 | Default administrator account for initial system access |
| **Teacher Users** | 3 | Sample teachers across different departments |
| **Student Users** | 5 | Sample students across different semesters |
| **Courses** | 4 | Courses spanning Computer Science and Electronics departments |
| **Enrollments** | 10 | Each student enrolled in 2 courses |
| **Notices** | 2 | One published welcome notice, one draft notice |

### 8.2 Default Admin Account

```
Email:    admin@sms.edu
Password: [REDACTED] (bcrypt hashed)
Role:     admin
```

> [!CAUTION]
> The default admin password **must be changed** immediately after the first login in any non-development environment. The seed script should only run in development or during initial deployment.

### 8.3 Sample Teachers

| Employee ID | Name | Department | Designation |
|---|---|---|---|
| `TCH001` | Dr. Rajesh Kumar | Computer Science | Associate Professor |
| `TCH002` | Prof. Anita Sharma | Electronics | Assistant Professor |
| `TCH003` | Dr. Vikram Patel | Computer Science | Professor |

### 8.4 Sample Students

| Enrollment # | Name | Department | Semester |
|---|---|---|---|
| `STU2025001` | Amit Verma | Computer Science | 5 |
| `STU2025002` | Priya Singh | Computer Science | 5 |
| `STU2025003` | Rahul Gupta | Electronics | 3 |
| `STU2025004` | Sneha Reddy | Computer Science | 5 |
| `STU2025005` | Karan Joshi | Electronics | 3 |

### 8.5 Sample Courses

| Code | Name | Department | Semester | Credits | Teacher |
|---|---|---|---|---|---|
| `CS301` | Data Structures & Algorithms | Computer Science | 5 | 4 | Dr. Rajesh Kumar |
| `CS302` | Database Management Systems | Computer Science | 5 | 4 | Dr. Vikram Patel |
| `EC201` | Digital Electronics | Electronics | 3 | 3 | Prof. Anita Sharma |
| `CS303` | Cloud Computing | Computer Science | 5 | 3 | Dr. Rajesh Kumar |

### 8.6 Seed Script Location

```
backend/
└── src/
    └── database/
        ├── schema.sql          # CREATE TABLE statements
        ├── seed.sql            # INSERT statements for seed data
        └── init.ts             # Programmatic initialization
```

---

## 9. Migration Strategy

### 9.1 Approach

The project uses a **version-controlled SQL migration** approach. Each schema change is captured as a numbered, timestamped SQL file containing both `UP` (apply) and `DOWN` (rollback) statements.

```
backend/
└── src/
    └── database/
        └── migrations/
            ├── 001_initial_schema.sql
            ├── 002_add_file_category.sql
            └── 003_add_student_photo_url.sql
```

### 9.2 Migration File Format

Each migration file follows this structure:

```sql
-- Migration: 002_add_file_category
-- Created: 2025-07-15
-- Description: Add category column to files table

-- ========== UP ==========
ALTER TABLE files
  ADD COLUMN category ENUM('material', 'assignment', 'submission', 'other')
  DEFAULT 'other' AFTER description;

-- ========== DOWN ==========
ALTER TABLE files
  DROP COLUMN category;
```

### 9.3 Migration Workflow

```mermaid
flowchart LR
    A["Developer writes migration SQL"] --> B["Code review & merge"]
    B --> C["CI pipeline runs pending migrations"]
    C --> D["Schema updated in staging"]
    D --> E["Verified & promoted to production"]
    E --> F["Migration recorded in tracking table"]
```

### 9.4 Migration Tracking Table

A `schema_migrations` meta-table tracks which migrations have been applied:

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
    id          INT           AUTO_INCREMENT PRIMARY KEY,
    version     VARCHAR(100)  NOT NULL UNIQUE,
    applied_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    description VARCHAR(255)  NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 9.5 Rules

| Rule | Description |
|---|---|
| **Immutability** | Once a migration is merged and applied, it must never be edited |
| **Forward-only in production** | Rollbacks in production require a new forward migration |
| **Backward compatibility** | Migrations should not break the currently running application version |
| **Atomic** | Each migration file contains a single logical change |
| **Idempotent checks** | Use `IF NOT EXISTS` / `IF EXISTS` guards where appropriate |

### 9.6 Docker & Kubernetes Considerations

In the containerized deployment:

- **Docker Compose (dev):** The MySQL container runs an init script (`schema.sql` + `seed.sql`) on first startup via the `/docker-entrypoint-initdb.d/` mount.
- **GKE (production):** Migrations are executed as a Kubernetes **Job** that runs before the backend Deployment rolls out. The Job connects to Cloud SQL and applies pending migrations.
- **Rollback:** In case of a failed migration, the Kubernetes Job exits with a non-zero code, preventing the backend Deployment from proceeding.

```mermaid
flowchart TD
    A["kubectl apply -f migration-job.yaml"] --> B{"Migration Job"}
    B -->|Success| C["Backend Deployment rolls out"]
    B -->|Failure| D["Deployment blocked — alert sent"]
    C --> E["Application connects to updated schema"]
```

---

> [!NOTE]
> This schema document is the single source of truth for the database design. All backend models (TypeScript interfaces and database queries) must align with the table definitions specified here. Any schema changes must go through the migration process described in Section 9.
