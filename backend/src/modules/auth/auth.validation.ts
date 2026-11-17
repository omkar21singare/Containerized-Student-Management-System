export interface LoginDTO {
  email: string;
  password: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: { field: string; message: string }[];
}

export function validateLoginInput(body: any): { isValid: boolean; errors: { field: string; message: string }[]; data?: LoginDTO } {
  const errors: { field: string; message: string }[] = [];

  if (!body) {
    return {
      isValid: false,
      errors: [{ field: 'body', message: 'Request body is required' }],
    };
  }

  const { email, password } = body;

  if (!email || typeof email !== 'string' || !email.trim()) {
    errors.push({ field: 'email', message: 'Email is required' });
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      errors.push({ field: 'email', message: 'Please enter a valid email address' });
    }
  }

  if (!password || typeof password !== 'string') {
    errors.push({ field: 'password', message: 'Password is required' });
  } else if (password.length < 6) {
    errors.push({ field: 'password', message: 'Password must be at least 6 characters long' });
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors: [],
    data: {
      email: email.trim().toLowerCase(),
      password,
    },
  };
}
