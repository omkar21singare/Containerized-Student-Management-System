import { Request, Response, NextFunction } from 'express';

// ─── Generic ID Validator ────────────────────────────────────────────────────

export function validateAdminStudentId(req: Request, res: Response, next: NextFunction): void {
  const parsedId = parseInt(req.params.id, 10);
  if (isNaN(parsedId) || parsedId <= 0 || !Number.isInteger(Number(req.params.id))) {
    res.status(400).json({
      success: false,
      error: { code: 'INVALID_ID', message: 'Student ID must be a valid positive integer.' },
    });
    return;
  }
  next();
}

export function validateAdminTeacherId(req: Request, res: Response, next: NextFunction): void {
  const parsedId = parseInt(req.params.id, 10);
  if (isNaN(parsedId) || parsedId <= 0 || !Number.isInteger(Number(req.params.id))) {
    res.status(400).json({
      success: false,
      error: { code: 'INVALID_ID', message: 'Teacher ID must be a valid positive integer.' },
    });
    return;
  }
  next();
}

export function validateCourseParamId(req: Request, res: Response, next: NextFunction): void {
  const parsedId = parseInt(req.params.id, 10);
  if (isNaN(parsedId) || parsedId <= 0 || !Number.isInteger(Number(req.params.id))) {
    res.status(400).json({
      success: false,
      error: { code: 'INVALID_ID', message: 'Course ID must be a valid positive integer.' },
    });
    return;
  }
  next();
}

export function validateEnrollmentId(req: Request, res: Response, next: NextFunction): void {
  const parsedId = parseInt(req.params.id, 10);
  if (isNaN(parsedId) || parsedId <= 0 || !Number.isInteger(Number(req.params.id))) {
    res.status(400).json({
      success: false,
      error: { code: 'INVALID_ID', message: 'Enrollment ID must be a valid positive integer.' },
    });
    return;
  }
  next();
}

// ─── Student Creation ────────────────────────────────────────────────────────

export function validateCreateStudent(req: Request, res: Response, next: NextFunction): void {
  const { email, password, firstName, lastName, enrollmentNumber, department, semester, admissionDate } = req.body;

  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid email address is required.' } });
    return;
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "password" is required and must be at least 6 characters.' } });
    return;
  }
  if (!firstName || typeof firstName !== 'string' || firstName.trim().length < 1 || firstName.trim().length > 100) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "firstName" is required (1-100 characters).' } });
    return;
  }
  if (!lastName || typeof lastName !== 'string' || lastName.trim().length < 1 || lastName.trim().length > 100) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "lastName" is required (1-100 characters).' } });
    return;
  }
  if (!enrollmentNumber || typeof enrollmentNumber !== 'string' || enrollmentNumber.trim().length < 1 || enrollmentNumber.trim().length > 50) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "enrollmentNumber" is required (1-50 characters).' } });
    return;
  }
  if (!department || typeof department !== 'string' || department.trim().length < 1 || department.trim().length > 100) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "department" is required (1-100 characters).' } });
    return;
  }
  const semNum = parseInt(semester, 10);
  if (isNaN(semNum) || semNum < 1 || semNum > 12) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "semester" must be an integer between 1 and 12.' } });
    return;
  }
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!admissionDate || !dateRegex.test(admissionDate) || isNaN(Date.parse(admissionDate))) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "admissionDate" must be a valid date in YYYY-MM-DD format.' } });
    return;
  }
  next();
}

// ─── Student Update ──────────────────────────────────────────────────────────

export function validateUpdateStudent(req: Request, res: Response, next: NextFunction): void {
  const { firstName, lastName, department, semester, phone, address, gender, dateOfBirth } = req.body;

  if (firstName !== undefined) {
    if (typeof firstName !== 'string' || firstName.trim().length < 1 || firstName.trim().length > 100) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "firstName" must be 1-100 characters.' } });
      return;
    }
  }
  if (lastName !== undefined) {
    if (typeof lastName !== 'string' || lastName.trim().length < 1 || lastName.trim().length > 100) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "lastName" must be 1-100 characters.' } });
      return;
    }
  }
  if (department !== undefined) {
    if (typeof department !== 'string' || department.trim().length < 1 || department.trim().length > 100) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "department" must be 1-100 characters.' } });
      return;
    }
  }
  if (semester !== undefined) {
    const semNum = parseInt(semester, 10);
    if (isNaN(semNum) || semNum < 1 || semNum > 12) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "semester" must be an integer between 1 and 12.' } });
      return;
    }
  }
  if (phone !== undefined && phone !== null) {
    if (typeof phone !== 'string' || phone.trim().length > 20) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "phone" must be a string of at most 20 characters.' } });
      return;
    }
  }
  if (gender !== undefined && gender !== null) {
    if (!['male', 'female', 'other'].includes(gender)) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "gender" must be one of [male, female, other].' } });
      return;
    }
  }
  if (dateOfBirth !== undefined && dateOfBirth !== null) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateOfBirth) || isNaN(Date.parse(dateOfBirth))) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "dateOfBirth" must be a valid date in YYYY-MM-DD format.' } });
      return;
    }
  }
  next();
}

// ─── Teacher Creation ────────────────────────────────────────────────────────

export function validateCreateTeacher(req: Request, res: Response, next: NextFunction): void {
  const { email, password, firstName, lastName, employeeId, department, designation, joiningDate } = req.body;

  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid email address is required.' } });
    return;
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "password" is required and must be at least 6 characters.' } });
    return;
  }
  if (!firstName || typeof firstName !== 'string' || firstName.trim().length < 1 || firstName.trim().length > 100) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "firstName" is required (1-100 characters).' } });
    return;
  }
  if (!lastName || typeof lastName !== 'string' || lastName.trim().length < 1 || lastName.trim().length > 100) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "lastName" is required (1-100 characters).' } });
    return;
  }
  if (!employeeId || typeof employeeId !== 'string' || employeeId.trim().length < 1 || employeeId.trim().length > 50) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "employeeId" is required (1-50 characters).' } });
    return;
  }
  if (!department || typeof department !== 'string' || department.trim().length < 1 || department.trim().length > 100) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "department" is required (1-100 characters).' } });
    return;
  }
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!joiningDate || !dateRegex.test(joiningDate) || isNaN(Date.parse(joiningDate))) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "joiningDate" must be a valid date in YYYY-MM-DD format.' } });
    return;
  }
  if (designation !== undefined && (typeof designation !== 'string' || designation.trim().length > 100)) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "designation" must be a string of at most 100 characters.' } });
    return;
  }
  next();
}

// ─── Teacher Update ──────────────────────────────────────────────────────────

export function validateUpdateTeacher(req: Request, res: Response, next: NextFunction): void {
  const { firstName, lastName, department, designation, phone, qualification, specialization } = req.body;

  if (firstName !== undefined) {
    if (typeof firstName !== 'string' || firstName.trim().length < 1 || firstName.trim().length > 100) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "firstName" must be 1-100 characters.' } });
      return;
    }
  }
  if (lastName !== undefined) {
    if (typeof lastName !== 'string' || lastName.trim().length < 1 || lastName.trim().length > 100) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "lastName" must be 1-100 characters.' } });
      return;
    }
  }
  if (department !== undefined) {
    if (typeof department !== 'string' || department.trim().length < 1 || department.trim().length > 100) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "department" must be 1-100 characters.' } });
      return;
    }
  }
  if (designation !== undefined && designation !== null) {
    if (typeof designation !== 'string' || designation.trim().length > 100) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "designation" must be at most 100 characters.' } });
      return;
    }
  }
  if (phone !== undefined && phone !== null) {
    if (typeof phone !== 'string' || phone.trim().length > 20) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "phone" must be a string of at most 20 characters.' } });
      return;
    }
  }
  if (qualification !== undefined && qualification !== null) {
    if (typeof qualification !== 'string' || qualification.trim().length > 150) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "qualification" must be at most 150 characters.' } });
      return;
    }
  }
  if (specialization !== undefined && specialization !== null) {
    if (typeof specialization !== 'string' || specialization.trim().length > 150) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "specialization" must be at most 150 characters.' } });
      return;
    }
  }
  next();
}

// ─── Status Toggle ───────────────────────────────────────────────────────────

export function validateStatusUpdate(req: Request, res: Response, next: NextFunction): void {
  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "isActive" must be a boolean value.' } });
    return;
  }
  next();
}

// ─── Course Creation / Update ────────────────────────────────────────────────

export function validateCreateCourse(req: Request, res: Response, next: NextFunction): void {
  const { courseCode, courseName, department, semester, credits, academicYear } = req.body;

  if (!courseCode || typeof courseCode !== 'string' || courseCode.trim().length < 1 || courseCode.trim().length > 20) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "courseCode" is required (1-20 characters).' } });
    return;
  }
  if (!courseName || typeof courseName !== 'string' || courseName.trim().length < 1 || courseName.trim().length > 150) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "courseName" is required (1-150 characters).' } });
    return;
  }
  if (!department || typeof department !== 'string' || department.trim().length < 1 || department.trim().length > 100) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "department" is required (1-100 characters).' } });
    return;
  }
  const semNum = parseInt(semester, 10);
  if (isNaN(semNum) || semNum < 1 || semNum > 12) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "semester" must be an integer between 1 and 12.' } });
    return;
  }
  if (credits !== undefined) {
    const credNum = parseInt(credits, 10);
    if (isNaN(credNum) || credNum < 1 || credNum > 10) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "credits" must be an integer between 1 and 10.' } });
      return;
    }
  }
  if (academicYear !== undefined && (typeof academicYear !== 'string' || academicYear.trim().length > 20)) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "academicYear" must be a string of at most 20 characters.' } });
    return;
  }
  next();
}

export function validateUpdateCourse(req: Request, res: Response, next: NextFunction): void {
  const { courseName, department, semester, credits, description, teacherId, academicYear, isActive } = req.body;

  if (courseName !== undefined) {
    if (typeof courseName !== 'string' || courseName.trim().length < 1 || courseName.trim().length > 150) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "courseName" must be 1-150 characters.' } });
      return;
    }
  }
  if (department !== undefined) {
    if (typeof department !== 'string' || department.trim().length < 1 || department.trim().length > 100) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "department" must be 1-100 characters.' } });
      return;
    }
  }
  if (semester !== undefined) {
    const semNum = parseInt(semester, 10);
    if (isNaN(semNum) || semNum < 1 || semNum > 12) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "semester" must be an integer between 1 and 12.' } });
      return;
    }
  }
  if (credits !== undefined) {
    const credNum = parseInt(credits, 10);
    if (isNaN(credNum) || credNum < 1 || credNum > 10) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "credits" must be an integer between 1 and 10.' } });
      return;
    }
  }
  if (teacherId !== undefined && teacherId !== null) {
    if (!Number.isInteger(teacherId) || teacherId <= 0) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "teacherId" must be a valid positive integer.' } });
      return;
    }
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "isActive" must be a boolean.' } });
    return;
  }
  next();
}

// ─── Enrollment ──────────────────────────────────────────────────────────────

export function validateCreateEnrollment(req: Request, res: Response, next: NextFunction): void {
  const { studentId, courseId } = req.body;

  if (!studentId || !Number.isInteger(studentId) || studentId <= 0) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "studentId" must be a valid positive integer.' } });
    return;
  }
  if (!courseId || !Number.isInteger(courseId) || courseId <= 0) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Field "courseId" must be a valid positive integer.' } });
    return;
  }
  next();
}
