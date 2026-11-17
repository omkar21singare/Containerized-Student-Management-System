# Web Application Flow

> **Project:** Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine  
> **Version:** 1.0  
> **Last Updated:** 2025-07-14

This document describes the complete user-facing web application flow — every page, interaction, and navigation path — for the Student Management System. It covers the three primary roles (Student, Teacher, Administrator) and their respective dashboards, features, and workflows.

---

## Table of Contents

1. [Application Entry Point](#1-application-entry-point)
2. [Authentication Flow](#2-authentication-flow)
3. [Student Flow](#3-student-flow)
4. [Teacher Flow](#4-teacher-flow)
5. [Administrator Flow](#5-administrator-flow)
6. [Common UI Patterns](#6-common-ui-patterns)
7. [Route Structure](#7-route-structure)

---

## 1. Application Entry Point

### 1.1 Landing Page (`/`)

The landing page is the first screen a visitor encounters. It serves as a minimal, branded gateway into the application.

| Element | Description |
|---|---|
| **App Logo & Title** | "Student Management System" with institutional branding |
| **Tagline** | Brief one-liner, e.g., *"Manage courses, attendance, and results — all in one place."* |
| **Login Button** | Primary CTA button navigating to `/login` |
| **Footer** | Copyright notice, version number |

**Behavior:**
- If the user already has a valid JWT token stored in `localStorage`, they are automatically redirected to their role-specific dashboard (`/student`, `/teacher`, or `/admin`).
- If the token is expired or missing, the user remains on the landing page.

### 1.2 Navigation from Landing

```mermaid
flowchart LR
    A["Landing Page /"] -->|Click Login| B["Login Page /login"]
    A -->|Valid JWT exists| C{"Check Role"}
    C -->|student| D["/student/dashboard"]
    C -->|teacher| E["/teacher/dashboard"]
    C -->|admin| F["/admin/dashboard"]
```

---

## 2. Authentication Flow

### 2.1 Login Page (`/login`)

The login page presents a centered card-style form for credential entry.

| Field | Type | Validation |
|---|---|---|
| **Email** | `email` input | Required, valid email format |
| **Password** | `password` input | Required, minimum 6 characters |
| **Remember Me** | Checkbox | Optional — extends token TTL |
| **Login Button** | Submit | Disabled until form is valid |

### 2.2 Login Sequence

```mermaid
flowchart TD
    A["User opens /login"] --> B["Enter email & password"]
    B --> C["Click Login"]
    C --> D["POST /api/auth/login"]
    D --> E{"Server Response"}
    E -->|200 OK| F["Store JWT in localStorage"]
    E -->|401 Unauthorized| G["Show error toast: Invalid credentials"]
    E -->|403 Forbidden| H["Show error toast: Account deactivated"]
    E -->|500 Server Error| I["Show error toast: Server error, try again"]
    G --> B
    H --> B
    I --> B
    F --> J["Decode JWT → extract role"]
    J --> K{"Role?"}
    K -->|student| L["Redirect → /student/dashboard"]
    K -->|teacher| M["Redirect → /teacher/dashboard"]
    K -->|admin| N["Redirect → /admin/dashboard"]
```

### 2.3 JWT Token Handling

| Aspect | Detail |
|---|---|
| **Storage** | `localStorage` under key `token` |
| **Attachment** | Axios interceptor adds `Authorization: Bearer <token>` to every API request |
| **Expiry Check** | Before each route navigation, the app decodes the token and checks `exp` claim |
| **Token Refresh** | On 401 response from any API call, the user is logged out and redirected to `/login` |
| **Logout** | Clears `token` from `localStorage`, resets app state, redirects to `/login` |

### 2.4 Role-Based Route Protection

Every protected route is wrapped in a `<ProtectedRoute>` component that:

1. Checks if a JWT token exists in `localStorage`.
2. Decodes the token to extract `role`.
3. Compares the role against the route's `allowedRoles` prop.
4. If unauthorized → redirects to `/login` with a toast notification.
5. If authorized → renders the child component.

```
<ProtectedRoute allowedRoles={["admin"]}>
  <AdminDashboard />
</ProtectedRoute>
```

---

## 3. Student Flow

### 3.1 Flow Overview

```mermaid
flowchart TD
    A["Student Login"] --> B["Student Dashboard"]
    B --> C["View Profile"]
    B --> D["Enrolled Courses"]
    B --> E["Attendance"]
    B --> F["Marks & Results"]
    B --> G["Notices"]
    B --> H["Documents"]
    B --> I["Logout"]

    C --> C1["Edit Profile"]
    D --> D1["Course Detail"]
    E --> E1["Per-Course Attendance"]
    F --> F1["Assessment-wise Marks"]
    H --> H1["Download Material"]
    I --> J["Redirect to /login"]
```

### 3.2 Student Dashboard (`/student/dashboard`)

The dashboard provides a high-level overview of the student's academic status via summary cards and quick-access links.

#### Overview Cards

| Card | Data Source | Display |
|---|---|---|
| **Enrolled Courses** | `GET /api/enrollments/my` | Count of active enrollments (e.g., "6 Courses") |
| **Overall Attendance** | `GET /api/attendance/my/summary` | Aggregate percentage across all courses (e.g., "82%") with color indicator (green ≥75%, yellow 60–74%, red <60%) |
| **Recent Marks** | `GET /api/marks/my/recent` | Last 3 assessment scores with course name |
| **Active Notices** | `GET /api/notices?active=true` | Count of unread/recent notices (e.g., "4 New Notices") |

#### Quick Actions

- **View Full Attendance** → navigates to `/student/attendance`
- **View All Results** → navigates to `/student/results`
- **View Notices** → navigates to `/student/notices`

### 3.3 View Profile (`/student/profile`)

Displays the student's personal and academic information.

| Section | Fields |
|---|---|
| **Personal Info** | Full name, email, phone, date of birth, profile photo |
| **Academic Info** | Student ID (roll number), department, year/semester, enrollment date |
| **Account Info** | Account status (active/inactive), last login time |

#### Edit Profile (`/student/profile/edit`)

Students may edit a limited subset of fields:

| Editable | Non-Editable |
|---|---|
| Phone number | Full name |
| Profile photo | Email |
| Address | Student ID |
| | Department, Year |

**Flow:** Click "Edit Profile" button → form pre-fills with current data → modify fields → click "Save" → `PUT /api/students/me` → success toast → redirect back to profile view.

### 3.4 Enrolled Courses (`/student/courses`)

Displays a card grid or table of all courses the student is enrolled in.

| Column | Description |
|---|---|
| **Course Code** | e.g., CS301 |
| **Course Name** | e.g., Database Systems |
| **Teacher** | Assigned teacher name |
| **Schedule** | Days and time (if available) |
| **Status** | Active / Completed |

**Interaction:** Clicking a course card navigates to `/student/courses/:courseId` showing:
- Course description
- Teacher contact info
- Attendance summary for that course
- Marks received in that course
- Uploaded study materials

### 3.5 Attendance (`/student/attendance`)

#### Attendance Summary View

A table listing per-course attendance:

| Course | Total Sessions | Present | Absent | Percentage | Status |
|---|---|---|---|---|---|
| CS301 — Database Systems | 30 | 25 | 5 | 83.3% | ✅ Above 75% |
| CS302 — Computer Networks | 28 | 18 | 10 | 64.3% | ⚠️ Below 75% |

**Percentage Calculation:**
```
Attendance % = (Present Sessions / Total Sessions) × 100
```

#### Per-Course Attendance Detail (`/student/attendance/:courseId`)

A chronological log showing each session:

| Date | Day | Status | Marked By |
|---|---|---|---|
| 2025-07-10 | Thursday | ✅ Present | Prof. Sharma |
| 2025-07-09 | Wednesday | ❌ Absent | Prof. Sharma |

**Features:**
- Filter by date range (date pickers for start/end)
- Filter by status (All / Present / Absent)
- Visual progress bar showing overall percentage at the top

### 3.6 Marks & Results (`/student/results`)

#### Subject-wise Summary

| Course | Assessment | Score | Max Marks | Percentage |
|---|---|---|---|---|
| CS301 | Mid-Term Exam | 35 | 50 | 70% |
| CS301 | Final Exam | 68 | 100 | 68% |
| CS302 | Quiz 1 | 18 | 20 | 90% |

#### Assessment-wise Detail (`/student/results/:courseId`)

Drilling into a specific course shows all assessments:

| Assessment | Type | Date | Score | Max Marks | Grade |
|---|---|---|---|---|---|
| Quiz 1 | Quiz | 2025-06-15 | 18 | 20 | A |
| Mid-Term | Exam | 2025-07-01 | 35 | 50 | B+ |

**Features:**
- Sort by date, score, or assessment type
- Visual bar chart showing score distribution (optional)

### 3.7 Notices (`/student/notices`)

Displays a paginated list of notices relevant to the student.

| Column | Description |
|---|---|
| **Title** | Notice headline |
| **Posted By** | Teacher or Admin name |
| **Date** | Publication date |
| **Target** | All / Specific course / Specific year |

**Interaction:** Clicking a notice opens a detail modal or page showing the full notice content and any attachments.

### 3.8 Documents (`/student/documents`)

Lists downloadable study materials uploaded by teachers.

| Column | Description |
|---|---|
| **File Name** | Original filename |
| **Course** | Associated course |
| **Uploaded By** | Teacher name |
| **Date** | Upload date |
| **Size** | File size in KB/MB |
| **Action** | Download button |

**Flow:** Click "Download" → `GET /api/files/:fileId/download` → browser triggers file download.

### 3.9 Logout

- Click "Logout" in the sidebar or profile dropdown.
- Confirmation dialog: *"Are you sure you want to log out?"*
- On confirm → clear JWT from `localStorage` → redirect to `/login` → success toast.

---

## 4. Teacher Flow

### 4.1 Flow Overview

```mermaid
flowchart TD
    A["Teacher Login"] --> B["Teacher Dashboard"]
    B --> C["View Profile"]
    B --> D["Assigned Courses"]
    B --> E["Mark Attendance"]
    B --> F["Manage Marks"]
    B --> G["Publish Notices"]
    B --> H["Upload Materials"]
    B --> I["Logout"]

    D --> D1["Select Course"]
    D1 --> D2["View Enrolled Students"]
    D1 --> E
    D1 --> F

    E --> E1["Select Date"]
    E1 --> E2["Bulk Mark Attendance"]
    E2 --> E3["Submit Attendance"]

    F --> F1["Create Assessment"]
    F1 --> F2["Enter Marks per Student"]
    F2 --> F3["Save Marks"]

    G --> G1["Create/Edit Notice"]
    H --> H1["Upload File to Course"]
    I --> J["Redirect to /login"]
```

### 4.2 Teacher Dashboard (`/teacher/dashboard`)

#### Overview Cards

| Card | Data Source | Display |
|---|---|---|
| **Assigned Courses** | `GET /api/courses/my` | Count of courses (e.g., "4 Courses") |
| **Total Students** | Aggregated from enrollments | Total unique students across all assigned courses |
| **Pending Attendance** | `GET /api/attendance/pending` | Number of courses without today's attendance marked |
| **Recent Assessments** | `GET /api/assessments/my/recent` | Last 3 assessments created |

#### Quick Actions

- **Mark Today's Attendance** → navigates to `/teacher/attendance`
- **Create Assessment** → navigates to `/teacher/marks`
- **Post Notice** → navigates to `/teacher/notices/create`

### 4.3 Assigned Courses (`/teacher/courses`)

A table/card list of all courses assigned to the teacher.

| Column | Description |
|---|---|
| **Course Code** | e.g., CS301 |
| **Course Name** | e.g., Database Systems |
| **Students Enrolled** | Count of enrolled students |
| **Department** | Associated department |
| **Actions** | View Students, Mark Attendance, Enter Marks |

### 4.4 View Enrolled Students (`/teacher/courses/:courseId/students`)

After selecting a course, the teacher sees all enrolled students:

| Roll No | Name | Email | Attendance % | Actions |
|---|---|---|---|---|
| 101 | Rahul Sharma | rahul@example.com | 85% | View Detail |
| 102 | Priya Patel | priya@example.com | 72% | View Detail |

**Features:**
- Search by name or roll number
- Sort by name, roll number, or attendance percentage
- Export list as CSV (optional)

### 4.5 Mark Attendance (`/teacher/attendance`)

#### Step-by-Step Flow

1. **Select Course** — Dropdown of assigned courses.
2. **Select Date** — Date picker (defaults to today; cannot select future dates).
3. **Load Student List** — `GET /api/attendance/session?courseId=X&date=Y`
   - If session exists → load saved attendance for editing.
   - If no session → create new session, show blank attendance sheet.
4. **Bulk Marking** — Default all students to "Present". Teacher toggles individual students to "Absent".
5. **Submit** — `POST /api/attendance/mark` sends the full attendance record.

#### Attendance Marking Interface

| Roll No | Student Name | Status | Toggle |
|---|---|---|---|
| 101 | Rahul Sharma | ✅ Present | Switch |
| 102 | Priya Patel | ❌ Absent | Switch |
| 103 | Amit Kumar | ✅ Present | Switch |

**Bulk Actions Bar:**
- **Mark All Present** — sets all toggles to Present
- **Mark All Absent** — sets all toggles to Absent
- **Submit Attendance** — saves the session

**Post-Submit:**
- Success toast: *"Attendance for CS301 on 2025-07-10 saved successfully."*
- Option to continue marking for another course.

### 4.6 Manage Marks (`/teacher/marks`)

#### Create Assessment (`/teacher/marks/create`)

| Field | Type | Validation |
|---|---|---|
| **Course** | Dropdown | Required — only assigned courses |
| **Assessment Name** | Text | Required — e.g., "Mid-Term Exam" |
| **Assessment Type** | Dropdown | Quiz / Assignment / Mid-Term / Final Exam / Project |
| **Max Marks** | Number | Required — positive integer |
| **Date** | Date Picker | Required — cannot be in the future |

**Flow:** Fill form → `POST /api/assessments` → redirect to marks entry page.

#### Enter Marks (`/teacher/marks/:assessmentId`)

After creating (or selecting) an assessment, the teacher enters marks for each enrolled student:

| Roll No | Student Name | Marks (out of 50) | Status |
|---|---|---|---|
| 101 | Rahul Sharma | `[35]` | ✏️ |
| 102 | Priya Patel | `[42]` | ✏️ |
| 103 | Amit Kumar | `[ ]` | Pending |

**Validation:**
- Marks must be between 0 and Max Marks.
- Empty fields are allowed (student absent/pending).
- Real-time validation highlights invalid entries in red.

**Flow:** Enter marks → click "Save Marks" → `POST /api/marks/batch` → success toast → redirect to assessment list.

### 4.7 Publish Notices (`/teacher/notices`)

#### Notice List

Displays all notices created by the teacher.

| Title | Target | Date | Status | Actions |
|---|---|---|---|---|
| Assignment 2 Deadline | CS301 Students | 2025-07-10 | Published | Edit / Delete |
| Lab Schedule Change | All Students | 2025-07-08 | Published | Edit / Delete |

#### Create Notice (`/teacher/notices/create`)

| Field | Type | Validation |
|---|---|---|
| **Title** | Text | Required, max 200 characters |
| **Content** | Textarea / Rich Text | Required |
| **Target Audience** | Dropdown | All / Specific Course |
| **Course** | Dropdown | Required if target = Specific Course |

**Flow:** Fill form → click "Publish" → `POST /api/notices` → success toast → redirect to notice list.

### 4.8 Upload Materials (`/teacher/materials`)

| Field | Type | Validation |
|---|---|---|
| **Course** | Dropdown | Required — only assigned courses |
| **File** | File picker | Required — max 10 MB, allowed types: PDF, DOCX, PPTX, XLSX, images |
| **Description** | Text | Optional — brief file description |

**Flow:** Select course → choose file → click "Upload" → `POST /api/files/upload` (multipart/form-data) → progress bar → success toast.

**Uploaded Files List:** Displays previously uploaded files with options to download or delete.

### 4.9 Logout

Same flow as Student logout (Section 3.9).

---

## 5. Administrator Flow

### 5.1 Flow Overview

```mermaid
flowchart TD
    A["Admin Login"] --> B["Admin Dashboard"]
    B --> C["Student Management"]
    B --> D["Teacher Management"]
    B --> E["Course Management"]
    B --> F["Enrollment Management"]
    B --> G["Attendance Reports"]
    B --> H["Academic Records"]
    B --> I["Notice Management"]
    B --> J["System Monitoring"]
    B --> K["Logout"]

    C --> C1["List Students"]
    C1 --> C2["Add Student"]
    C1 --> C3["Edit Student"]
    C1 --> C4["Deactivate Student"]

    D --> D1["List Teachers"]
    D1 --> D2["Add Teacher"]
    D1 --> D3["Edit Teacher"]

    E --> E1["List Courses"]
    E1 --> E2["Create Course"]
    E1 --> E3["Edit Course"]
    E3 --> E4["Assign Teacher"]
    E3 --> E5["Manage Enrollments"]

    F --> F1["Enroll Students in Course"]
    F --> F2["Remove Enrollment"]

    I --> I1["Create Notice"]
    I --> I2["Edit Notice"]
    I --> I3["Delete Notice"]

    K --> L["Redirect to /login"]
```

### 5.2 Admin Dashboard (`/admin/dashboard`)

The admin dashboard provides a system-wide overview with statistics and charts.

#### Stat Cards

| Card | Data Source | Display |
|---|---|---|
| **Total Students** | `GET /api/admin/stats` | Count of registered students |
| **Total Teachers** | `GET /api/admin/stats` | Count of registered teachers |
| **Total Courses** | `GET /api/admin/stats` | Count of courses in the system |
| **Active Enrollments** | `GET /api/admin/stats` | Total active course enrollments |

#### Charts & Visualizations

| Chart | Type | Description |
|---|---|---|
| **Students per Department** | Bar chart | Distribution of students across departments |
| **Enrollment Trends** | Line chart | Monthly enrollment count over the last 6 months |
| **Attendance Overview** | Pie/Doughnut chart | Average attendance rate system-wide (above 75% vs. below) |
| **Recent Activity** | Activity log | Last 10 system actions (new enrollments, notice posts, etc.) |

### 5.3 Student Management (`/admin/students`)

#### Student List

A data table with search, filter, and pagination.

| Column | Description |
|---|---|
| **Roll No** | Unique student identifier |
| **Name** | Full name (clickable → edit page) |
| **Email** | Student email |
| **Department** | Department name |
| **Year** | Current academic year |
| **Status** | Active / Inactive badge |
| **Actions** | Edit / Deactivate buttons |

**Search & Filter Bar:**
- Search by name, roll number, or email
- Filter by department (dropdown)
- Filter by year (dropdown)
- Filter by status (Active / Inactive / All)

**Pagination:** 15 records per page with page navigation controls.

#### Add Student (`/admin/students/add`)

| Field | Type | Validation |
|---|---|---|
| **Full Name** | Text | Required |
| **Email** | Email | Required, unique |
| **Password** | Password | Required, min 6 chars (auto-generated option) |
| **Phone** | Text | Optional, valid format |
| **Date of Birth** | Date Picker | Required |
| **Department** | Dropdown | Required |
| **Year / Semester** | Dropdown | Required |

**Flow:** Fill form → click "Create Student" → `POST /api/admin/students` → success toast *"Student created successfully"* → redirect to student list.

#### Edit Student (`/admin/students/:id/edit`)

Pre-populated form with all student fields editable by admin. Includes additional controls:
- **Reset Password** button — generates a temporary password.
- **Account Status** toggle — Active / Inactive.

**Flow:** Modify fields → click "Update" → `PUT /api/admin/students/:id` → success toast → redirect to student list.

#### Deactivate Student

- Click "Deactivate" on a student row.
- Confirmation dialog: *"Are you sure you want to deactivate Rahul Sharma? They will no longer be able to log in."*
- On confirm → `PATCH /api/admin/students/:id/status` with `{ status: "inactive" }` → student row shows Inactive badge.

> [!NOTE]
> Deactivation is a soft delete — the student record remains in the database but their login is disabled and they are excluded from active enrollments.

### 5.4 Teacher Management (`/admin/teachers`)

#### Teacher List

| Column | Description |
|---|---|
| **Teacher ID** | Unique identifier |
| **Name** | Full name |
| **Email** | Teacher email |
| **Department** | Department name |
| **Courses Assigned** | Count of assigned courses |
| **Actions** | Edit button |

#### Add Teacher (`/admin/teachers/add`)

| Field | Type | Validation |
|---|---|---|
| **Full Name** | Text | Required |
| **Email** | Email | Required, unique |
| **Password** | Password | Required, min 6 chars |
| **Phone** | Text | Optional |
| **Department** | Dropdown | Required |
| **Specialization** | Text | Optional |

**Flow:** Fill form → `POST /api/admin/teachers` → success toast → redirect to teacher list.

#### Edit Teacher (`/admin/teachers/:id/edit`)

Same as Add form, pre-populated. Includes "Reset Password" button.

### 5.5 Course Management (`/admin/courses`)

#### Course List

| Column | Description |
|---|---|
| **Course Code** | e.g., CS301 |
| **Course Name** | e.g., Database Systems |
| **Department** | Associated department |
| **Assigned Teacher** | Teacher name or "Unassigned" |
| **Enrolled Students** | Count |
| **Actions** | Edit / Manage Enrollment |

#### Create Course (`/admin/courses/create`)

| Field | Type | Validation |
|---|---|---|
| **Course Code** | Text | Required, unique, uppercase |
| **Course Name** | Text | Required |
| **Description** | Textarea | Optional |
| **Department** | Dropdown | Required |
| **Credits** | Number | Optional, positive integer |
| **Assigned Teacher** | Searchable Dropdown | Optional — list of all teachers |

**Flow:** Fill form → `POST /api/admin/courses` → success toast → redirect to course list.

#### Edit Course (`/admin/courses/:id/edit`)

Pre-populated form with two additional sections:

**Assign / Change Teacher:**
- Searchable dropdown listing all teachers.
- Selecting a teacher → `PUT /api/admin/courses/:id` with `teacherId`.

**Manage Enrollments (inline):**
- Table of currently enrolled students with "Remove" action.
- "Add Students" button opens a modal with a multi-select searchable list of unenrolled students.
- Selecting students and clicking "Enroll" → `POST /api/admin/enrollments/batch`.

### 5.6 Enrollment Management (`/admin/enrollments`)

A dedicated page for bulk enrollment operations.

#### Enroll Students in a Course

1. **Select Course** — Searchable dropdown.
2. **Select Students** — Multi-select checklist with search, filtered by department/year.
3. **Review Selection** — Summary showing count and student list.
4. **Confirm Enrollment** → `POST /api/admin/enrollments/batch` → success toast.

#### View / Remove Enrollments

| Student | Course | Enrolled On | Status | Action |
|---|---|---|---|---|
| Rahul Sharma | CS301 | 2025-06-01 | Active | Remove |
| Priya Patel | CS302 | 2025-06-01 | Active | Remove |

- Filter by course or student.
- "Remove" triggers a confirmation dialog → `DELETE /api/admin/enrollments/:id`.

### 5.7 Attendance Reports (`/admin/attendance`)

Provides administrative views of attendance data system-wide.

#### Report Filters

| Filter | Type |
|---|---|
| **Course** | Dropdown (All / Specific) |
| **Department** | Dropdown |
| **Date Range** | Start and End date pickers |

#### Report Output

| Student | Course | Total Sessions | Present | Absent | Percentage |
|---|---|---|---|---|---|
| Rahul Sharma | CS301 | 30 | 25 | 5 | 83.3% |
| Priya Patel | CS301 | 30 | 20 | 10 | 66.7% |

**Features:**
- Highlight rows where attendance < 75% in red.
- Export report as CSV.
- Summary row showing course-level average attendance.

### 5.8 Academic Records (`/admin/results`)

Admin can view marks and results across all courses and assessments.

#### Filters

| Filter | Type |
|---|---|
| **Course** | Dropdown |
| **Assessment** | Dropdown (filtered by selected course) |
| **Student** | Searchable field |

#### Results Table

| Student | Assessment | Type | Score | Max Marks | Percentage |
|---|---|---|---|---|---|
| Rahul Sharma | Mid-Term Exam | Exam | 35 | 50 | 70% |
| Priya Patel | Mid-Term Exam | Exam | 42 | 50 | 84% |

**Features:**
- Sort by score, name, or percentage.
- Export as CSV.
- View per-student academic transcript.

### 5.9 Notice Management (`/admin/notices`)

#### Notice List

| Title | Author | Target | Published On | Actions |
|---|---|---|---|---|
| Semester Exam Schedule | Admin | All | 2025-07-10 | Edit / Delete |
| Holiday Announcement | Admin | All | 2025-07-08 | Edit / Delete |

#### Create Notice (`/admin/notices/create`)

| Field | Type | Validation |
|---|---|---|
| **Title** | Text | Required |
| **Content** | Rich Text Editor | Required |
| **Target Audience** | Dropdown | All / Students Only / Teachers Only / Specific Course |
| **Course** | Dropdown | Visible if target = Specific Course |
| **Priority** | Dropdown | Normal / Important / Urgent |

**Flow:** Fill form → click "Publish" → `POST /api/notices` → success toast → redirect to notice list.

#### Edit Notice (`/admin/notices/:id/edit`)

Pre-populated form. Click "Update" → `PUT /api/notices/:id`.

#### Delete Notice

Click "Delete" → confirmation dialog: *"Are you sure you want to delete this notice? This action cannot be undone."* → `DELETE /api/notices/:id` → success toast.

### 5.10 System Monitoring (`/admin/system`)

A health dashboard for the deployed system.

| Metric | Source | Display |
|---|---|---|
| **API Server Status** | `GET /api/health` | Green/Red indicator |
| **Database Status** | Included in health check | Connected / Disconnected |
| **Uptime** | Health check response | Duration since last restart |
| **Active Users** | Session count or JWT count | Approximate number |
| **System Version** | Environment variable | e.g., v1.0.0 |

> [!TIP]
> In production on GKE, more detailed monitoring should be performed using Google Cloud Monitoring, Cloud Logging, and Kubernetes-native dashboards (e.g., `kubectl top pods`).

### 5.11 Logout

Same flow as Student logout (Section 3.9).

---

## 6. Common UI Patterns

### 6.1 Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│  Top Navigation Bar                                         │
│  ┌─────┬─────────────────────────────────────────────────┐  │
│  │     │  Breadcrumbs: Home > Courses > CS301            │  │
│  │  S  │─────────────────────────────────────────────────│  │
│  │  I  │                                                 │  │
│  │  D  │              Main Content Area                  │  │
│  │  E  │                                                 │  │
│  │  B  │                                                 │  │
│  │  A  │                                                 │  │
│  │  R  │                                                 │  │
│  │     │                                                 │  │
│  └─────┴─────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 Sidebar Navigation

The sidebar is role-specific and always visible on desktop. On mobile, it collapses into a hamburger menu.

| Role | Menu Items |
|---|---|
| **Student** | Dashboard, Profile, Courses, Attendance, Results, Notices, Documents, Logout |
| **Teacher** | Dashboard, Profile, My Courses, Attendance, Marks, Notices, Materials, Logout |
| **Admin** | Dashboard, Students, Teachers, Courses, Enrollments, Attendance, Results, Notices, System, Logout |

**Active State:** The current page's menu item is highlighted with a primary-color background and bold text.

### 6.3 Top Navigation Bar

| Element | Position | Description |
|---|---|---|
| **App Logo** | Left | Clickable — navigates to dashboard |
| **Page Title** | Center-left | Current page name |
| **Notifications Bell** | Right | Shows unread notice count badge |
| **User Avatar + Name** | Right | Dropdown with Profile and Logout options |

### 6.4 Breadcrumbs

Displayed below the top nav bar for pages deeper than the dashboard.

**Examples:**
- `Dashboard > Courses > CS301 — Database Systems`
- `Dashboard > Students > Edit Student`
- `Dashboard > Attendance > CS301`

### 6.5 Toast Notifications

Non-blocking notifications that appear in the top-right corner and auto-dismiss after 4 seconds.

| Type | Color | Icon | Example |
|---|---|---|---|
| **Success** | Green | ✅ | "Student created successfully" |
| **Error** | Red | ❌ | "Failed to save attendance. Please try again." |
| **Warning** | Yellow | ⚠️ | "Attendance below 75% for 3 courses" |
| **Info** | Blue | ℹ️ | "New notice posted: Exam Schedule" |

### 6.6 Confirmation Dialogs

Modal dialogs used before destructive or significant actions.

**Structure:**
- **Title:** e.g., "Confirm Deletion"
- **Message:** e.g., "Are you sure you want to delete this notice? This action cannot be undone."
- **Actions:** "Cancel" (secondary button) | "Confirm" / "Delete" (danger button)

**Used For:**
- Logout
- Deactivating a student
- Deleting a notice
- Removing an enrollment
- Submitting attendance (optional)

### 6.7 Loading States

| Context | Display |
|---|---|
| **Page Load** | Full-page spinner with "Loading..." text |
| **Table Data** | Skeleton rows (animated placeholder rows) |
| **Button Action** | Button shows spinner icon and is disabled during API call |
| **File Upload** | Progress bar showing upload percentage |

### 6.8 Empty States

When a data list has no items to display:

| Context | Message | Action |
|---|---|---|
| **No Courses** | "No courses found." | Admin: "Create Course" button |
| **No Students** | "No students match your search." | Clear filters link |
| **No Attendance** | "No attendance records yet." | — |
| **No Notices** | "No notices posted yet." | Teacher/Admin: "Create Notice" button |
| **No Results** | "No marks available yet." | — |

### 6.9 Error States

| Scenario | Display |
|---|---|
| **API Error (500)** | Error banner: "Something went wrong. Please try again later." with Retry button |
| **Not Found (404)** | Full page: "Page not found" with "Go to Dashboard" link |
| **Forbidden (403)** | Full page: "You don't have permission to view this page" with "Go Back" link |
| **Network Error** | Toast: "Network error. Please check your connection." |
| **Form Validation** | Inline red text below invalid fields with specific error messages |

### 6.10 Pagination

Used on all list/table views with more than 15 items.

**Controls:**
- Previous / Next buttons
- Page number buttons (1, 2, 3 ... N)
- "Showing 1–15 of 142 students" counter
- Optional: Items-per-page selector (15 / 30 / 50)

### 6.11 Search & Filter

| Component | Behavior |
|---|---|
| **Search Input** | Debounced (300ms delay), searches on name/email/ID |
| **Filter Dropdowns** | Instant filter on selection change |
| **Clear Filters** | "Clear All" link resets search and all filters |
| **Active Filters** | Shown as removable chips/tags below the filter bar |

---

## 7. Route Structure

### 7.1 Public Routes

| Path | Component | Description |
|---|---|---|
| `/` | `LandingPage` | Application entry point |
| `/login` | `LoginPage` | Authentication form |

### 7.2 Student Routes (Role: `student`)

| Path | Component | Description |
|---|---|---|
| `/student/dashboard` | `StudentDashboard` | Student overview with summary cards |
| `/student/profile` | `StudentProfile` | View personal and academic info |
| `/student/profile/edit` | `EditStudentProfile` | Edit permitted profile fields |
| `/student/courses` | `StudentCourses` | List of enrolled courses |
| `/student/courses/:courseId` | `StudentCourseDetail` | Single course detail view |
| `/student/attendance` | `StudentAttendance` | Attendance summary across all courses |
| `/student/attendance/:courseId` | `StudentCourseAttendance` | Per-course attendance log |
| `/student/results` | `StudentResults` | Marks and results summary |
| `/student/results/:courseId` | `StudentCourseResults` | Assessment-wise marks for a course |
| `/student/notices` | `StudentNotices` | List of relevant notices |
| `/student/notices/:id` | `StudentNoticeDetail` | Full notice content |
| `/student/documents` | `StudentDocuments` | Downloadable study materials |

### 7.3 Teacher Routes (Role: `teacher`)

| Path | Component | Description |
|---|---|---|
| `/teacher/dashboard` | `TeacherDashboard` | Teacher overview with summary cards |
| `/teacher/profile` | `TeacherProfile` | View personal info |
| `/teacher/profile/edit` | `EditTeacherProfile` | Edit permitted profile fields |
| `/teacher/courses` | `TeacherCourses` | List of assigned courses |
| `/teacher/courses/:courseId` | `TeacherCourseDetail` | Course detail view |
| `/teacher/courses/:courseId/students` | `CourseStudents` | Enrolled students for a course |
| `/teacher/attendance` | `MarkAttendance` | Select course and date, mark attendance |
| `/teacher/attendance/:courseId` | `CourseAttendanceHistory` | View past attendance sessions for a course |
| `/teacher/marks` | `TeacherAssessments` | List of assessments |
| `/teacher/marks/create` | `CreateAssessment` | Create new assessment |
| `/teacher/marks/:assessmentId` | `EnterMarks` | Enter/edit marks for an assessment |
| `/teacher/notices` | `TeacherNotices` | List of teacher's notices |
| `/teacher/notices/create` | `CreateNotice` | Create a new notice |
| `/teacher/notices/:id/edit` | `EditNotice` | Edit an existing notice |
| `/teacher/materials` | `TeacherMaterials` | Upload and manage study materials |

### 7.4 Administrator Routes (Role: `admin`)

| Path | Component | Description |
|---|---|---|
| `/admin/dashboard` | `AdminDashboard` | System-wide statistics and charts |
| `/admin/students` | `StudentManagement` | List, search, filter students |
| `/admin/students/add` | `AddStudent` | Create new student account |
| `/admin/students/:id/edit` | `EditStudent` | Edit student details |
| `/admin/teachers` | `TeacherManagement` | List, search teachers |
| `/admin/teachers/add` | `AddTeacher` | Create new teacher account |
| `/admin/teachers/:id/edit` | `EditTeacher` | Edit teacher details |
| `/admin/courses` | `CourseManagement` | List, search, filter courses |
| `/admin/courses/create` | `CreateCourse` | Create new course |
| `/admin/courses/:id/edit` | `EditCourse` | Edit course, assign teacher |
| `/admin/enrollments` | `EnrollmentManagement` | Manage student-course enrollments |
| `/admin/attendance` | `AttendanceReports` | System-wide attendance reports |
| `/admin/results` | `AcademicRecords` | System-wide marks and results |
| `/admin/notices` | `NoticeManagement` | Manage all system notices |
| `/admin/notices/create` | `AdminCreateNotice` | Create a system-wide notice |
| `/admin/notices/:id/edit` | `AdminEditNotice` | Edit a notice |
| `/admin/system` | `SystemMonitoring` | Health checks and system metrics |

### 7.5 Route Guard Summary

```mermaid
flowchart TD
    A["User navigates to URL"] --> B{"Has JWT token?"}
    B -->|No| C["Redirect to /login"]
    B -->|Yes| D{"Token expired?"}
    D -->|Yes| E["Clear token, redirect to /login"]
    D -->|No| F{"Route role matches user role?"}
    F -->|No| G["Show 403 Forbidden page"]
    F -->|Yes| H["Render component"]
```

| Route Prefix | Allowed Roles | Guard Behavior |
|---|---|---|
| `/` | All (public) | No guard |
| `/login` | All (public) | Redirect to dashboard if already authenticated |
| `/student/*` | `student` | Requires valid JWT with `role: student` |
| `/teacher/*` | `teacher` | Requires valid JWT with `role: teacher` |
| `/admin/*` | `admin` | Requires valid JWT with `role: admin` |

> [!IMPORTANT]
> Route-level protection is a UX convenience, not a security boundary. All actual access control is enforced server-side via Express middleware that validates the JWT and checks the user's role before processing any API request.

---

*End of Web Application Flow Document*
