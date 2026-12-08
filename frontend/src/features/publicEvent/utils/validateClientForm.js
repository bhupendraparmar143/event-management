const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

const isEmpty = (value) => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

export const validateClientDynamicForm = (fields = [], values = {}, files = {}) => {
  const errors = {};

  for (const field of fields) {
    const { key, label, type, required, options = [], validation = {} } = field;
    const raw = type === 'file' ? files[key] : values[key];

    if (required) {
      if (type === 'checkbox' && options.length === 0) {
        if (!raw) {
          errors[key] = `${label} is required`;
          continue;
        }
      } else if (isEmpty(raw)) {
        errors[key] = `${label} is required`;
        continue;
      }
    }

    if (isEmpty(raw) && !(type === 'checkbox' && options.length === 0)) {
      continue;
    }

    if (type === 'short_text' || type === 'long_text') {
      const str = String(raw).trim();
      if (validation.minLength != null && str.length < validation.minLength) {
        errors[key] = `${label} must be at least ${validation.minLength} characters`;
      } else if (validation.maxLength != null && str.length > validation.maxLength) {
        errors[key] = `${label} cannot exceed ${validation.maxLength} characters`;
      }
    } else if (type === 'email') {
      if (!EMAIL_REGEX.test(String(raw).trim())) {
        errors[key] = 'Please enter a valid email address';
      }
    } else if (type === 'phone') {
      if (!PHONE_REGEX.test(String(raw).trim())) {
        errors[key] = 'Please enter a valid phone number';
      }
    } else if (type === 'number') {
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errors[key] = `${label} must be a valid number`;
      } else if (validation.min != null && num < validation.min) {
        errors[key] = `${label} must be at least ${validation.min}`;
      } else if (validation.max != null && num > validation.max) {
        errors[key] = `${label} cannot exceed ${validation.max}`;
      }
    } else if (type === 'date') {
      if (Number.isNaN(Date.parse(String(raw)))) {
        errors[key] = `${label} must be a valid date`;
      }
    }
  }

  return errors;
};
