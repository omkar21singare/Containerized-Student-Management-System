-- =====================================================================
-- Containerized Student Management System (SMS)
-- Development Seed Data
-- =====================================================================

USE `student_management`;

-- ---------------------------------------------------------------------
-- 1. Insert Users
-- Default Passwords:
-- admin@sms.edu    -> admin123    (hash: $2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW)
-- teacher1@sms.edu -> teacher123  (hash: $2b$10$qR6Q5Q9J1Xf7L6wZ7d0C0.4i0tV1L3y2yK8c7nF2j3q4m5n6o7p8q)
-- teacher2@sms.edu -> teacher123
-- student1@sms.edu -> student123  (hash: $2b$10$w3v6z5x4y3z2a1b0c9d8e7f6g5h4i3j2k1l0m9n8o7p6q5r4s3t2u)
-- student2@sms.edu -> student123
-- student3@sms.edu -> student123
-- ---------------------------------------------------------------------
INSERT INTO `users` (`id`, `email`, `password_hash`, `role`, `is_active`) VALUES
(1, 'admin@sms.edu', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'admin', TRUE),
(2, 'teacher1@sms.edu', '$2b$10$b5XoYq6s4Uf8l9p0e1d2c3.4i0tV1L3y2yK8c7nF2j3q4m5n6o7p8q', 'teacher', TRUE),
(3, 'teacher2@sms.edu', '$2b$10$b5XoYq6s4Uf8l9p0e1d2c3.4i0tV1L3y2yK8c7nF2j3q4m5n6o7p8q', 'teacher', TRUE),
(4, 'student1@sms.edu', '$2b$10$l8b2z9x3y4z1a0b9c8d7e6.5h4i3j2k1l0m9n8o7p6q5r4s3t2u1v', 'student', TRUE),
(5, 'student2@sms.edu', '$2b$10$l8b2z9x3y4z1a0b9c8d7e6.5h4i3j2k1l0m9n8o7p6q5r4s3t2u1v', 'student', TRUE),
(6, 'student3@sms.edu', '$2b$10$l8b2z9x3y4z1a0b9c8d7e6.5h4i3j2k1l0m9n8o7p6q5r4s3t2u1v', 'student', TRUE);

-- ---------------------------------------------------------------------
-- 2. Insert Teachers
-- ---------------------------------------------------------------------
INSERT INTO `teachers` (`id`, `user_id`, `first_name`, `last_name`, `employee_id`, `department`, `designation`, `phone`, `qualification`, `specialization`, `joining_date`) VALUES
(1, 2, 'Robert', 'Langdon', 'EMP-2021-001', 'Computer Science & Engineering', 'Associate Professor', '+1-555-0101', 'Ph.D. in Computer Science (MIT)', 'Distributed Systems & Cloud Computing', '2021-08-15'),
(2, 3, 'Sarah', 'Connor', 'EMP-2022-042', 'Computer Science & Engineering', 'Assistant Professor', '+1-555-0102', 'M.Tech in Software Engineering (Stanford)', 'Containerization & Microservices', '2022-01-10');

-- ---------------------------------------------------------------------
-- 3. Insert Students
-- ---------------------------------------------------------------------
INSERT INTO `students` (`id`, `user_id`, `first_name`, `last_name`, `enrollment_number`, `date_of_birth`, `gender`, `phone`, `address`, `department`, `semester`, `admission_date`) VALUES
(1, 4, 'Omkar', 'Deshmukh', 'ENR-2024-1001', '2004-05-12', 'male', '+91-9876543210', 'Pune, Maharashtra, India', 'Computer Engineering', 5, '2024-07-01'),
(2, 5, 'Alice', 'Johnson', 'ENR-2024-1002', '2004-09-22', 'female', '+1-555-0201', 'San Jose, CA, USA', 'Computer Engineering', 5, '2024-07-01'),
(3, 6, 'Devon', 'Smith', 'ENR-2024-1003', '2003-11-04', 'male', '+1-555-0202', 'Austin, TX, USA', 'Computer Engineering', 5, '2024-07-01');

-- ---------------------------------------------------------------------
-- 4. Insert Courses
-- ---------------------------------------------------------------------
INSERT INTO `courses` (`id`, `course_code`, `course_name`, `description`, `department`, `semester`, `credits`, `teacher_id`, `academic_year`, `is_active`) VALUES
(1, 'CS-501', 'Cloud Computing & DevOps', 'In-depth coverage of virtualization, containerization with Docker, Kubernetes orchestration, and GCP deployment.', 'Computer Engineering', 5, 4, 1, '2026-2027', TRUE),
(2, 'CS-502', 'Distributed Database Systems', 'Advanced topics in relational and distributed database management, indexing, ACID transactions, and replication.', 'Computer Engineering', 5, 3, 2, '2026-2027', TRUE),
(3, 'CS-503', 'Software Engineering & Agile', 'Microservices design patterns, continuous integration, 12-factor apps, and automated test pipelines.', 'Computer Engineering', 5, 3, 1, '2026-2027', TRUE),
(4, 'CS-504', 'Network Security & Cryptography', 'Symmetric/asymmetric encryption, JWT architecture, TLS handshakes, and cloud network security.', 'Computer Engineering', 5, 4, 2, '2026-2027', TRUE);

-- ---------------------------------------------------------------------
-- 5. Insert Enrollments
-- ---------------------------------------------------------------------
INSERT INTO `enrollments` (`student_id`, `course_id`, `status`) VALUES
(1, 1, 'enrolled'),
(1, 2, 'enrolled'),
(1, 3, 'enrolled'),
(2, 1, 'enrolled'),
(2, 2, 'enrolled'),
(3, 1, 'enrolled'),
(3, 3, 'enrolled');

-- ---------------------------------------------------------------------
-- 6. Insert Attendance Sessions & Records
-- ---------------------------------------------------------------------
INSERT INTO `attendance_sessions` (`id`, `course_id`, `session_date`, `created_by`) VALUES
(1, 1, '2026-11-03', 2),
(2, 1, '2026-11-10', 2),
(3, 2, '2026-11-04', 3);

INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`) VALUES
(1, 1, 'present'),
(1, 2, 'present'),
(1, 3, 'absent'),
(2, 1, 'present'),
(2, 2, 'late'),
(2, 3, 'present'),
(3, 1, 'present'),
(3, 2, 'present');

-- ---------------------------------------------------------------------
-- 7. Insert Assessments & Marks
-- ---------------------------------------------------------------------
INSERT INTO `assessments` (`id`, `course_id`, `title`, `type`, `max_marks`, `assessment_date`, `created_by`) VALUES
(1, 1, 'Midterm Exam: Docker & Kubernetes', 'midterm', 50.00, '2026-10-25', 2),
(2, 1, 'Assignment 1: GKE Ingress Architecture', 'assignment', 20.00, '2026-11-05', 2),
(3, 2, 'Quiz 1: SQL Normalization & Indexing', 'quiz', 25.00, '2026-10-30', 3);

INSERT INTO `marks` (`assessment_id`, `student_id`, `marks_obtained`, `remarks`) VALUES
(1, 1, 48.50, 'Outstanding grasp of containerization and orchestration.'),
(1, 2, 42.00, 'Good conceptual clarity on pod lifecycle.'),
(1, 3, 39.00, 'Review Kubernetes services and networking.'),
(2, 1, 20.00, 'Full marks. Flawless manifest configurations.'),
(2, 2, 18.00, 'Well-structured ingress routing rules.'),
(3, 1, 24.00, 'Excellent understanding of B-Tree indexes.');

-- ---------------------------------------------------------------------
-- 8. Insert Notices
-- ---------------------------------------------------------------------
INSERT INTO `notices` (`title`, `content`, `target_role`, `published_by`, `is_published`, `publish_date`) VALUES
('Welcome to Academic Year 2026-2027', 'Welcome all students and faculty! The Student Management System is now live on Google Kubernetes Engine. Please review your enrolled courses and schedules.', 'all', 1, TRUE, '2026-11-01'),
('Cloud Computing Lab Evaluation Schedule', 'Lab evaluation for CS-501 (Cloud Computing & DevOps) will be conducted on Friday. Students must present their containerized applications and demonstrate live Kubernetes self-healing.', 'student', 2, TRUE, '2026-11-12'),
('Faculty Meeting: End-Semester Assessment Moderation', 'All department teachers are requested to attend the assessment moderation meeting on Monday at 3:00 PM in Seminar Hall B.', 'teacher', 1, TRUE, '2026-11-15');
