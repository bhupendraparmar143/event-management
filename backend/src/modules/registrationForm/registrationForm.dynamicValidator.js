const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

const isEmpty = (value) => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

/**
 * Validates and sanitizes participant responses strictly against configured form fields.
 * Rejects unexpected field keys to prevent payload pollution.
 */
export const validateDynamicSubmission = (fields = [], rawResponses = {}, uploadedFilesByKey = {}) => {
  const errors = [];
  const sanitized = {};

  if (!rawResponses || typeof rawResponses !== 'object' || Array.isArray(rawResponses)) {
    return {
      valid: false,
      errors: [{ field: 'responses', message: 'Invalid responses payload' }],
      sanitized: {}
    };
  }

  const allowedKeys = new Set(fields.map((f) => f.key));
  for (const submittedKey of Object.keys(rawResponses)) {
    if (!allowedKeys.has(submittedKey)) {
      errors.push({
        field: submittedKey,
        message: `Unexpected field "${submittedKey}" is not allowed`
      });
    }
  }

  for (const field of fields) {
    const { key, label, type, required, options = [], validation = {} } = field;
    const rawValue = type === 'file' ? uploadedFilesByKey[key] ?? rawResponses[key] : rawResponses[key];

    if (required) {
      if (type === 'checkbox' && options.length === 0) {
        if (rawValue !== true && rawValue !== 'true') {
          errors.push({ field: key, message: `${label} is required` });
          continue;
        }
      } else if (isEmpty(rawValue)) {
        errors.push({ field: key, message: `${label} is required` });
        continue;
      }
    }

    if (isEmpty(rawValue) && !(type === 'checkbox' && options.length === 0)) {
      continue;
    }

    switch (type) {
      case 'short_text':
      case 'long_text': {
        const str = String(rawValue).trim();
        if (validation.minLength != null && str.length < validation.minLength) {
          errors.push({
            field: key,
            message: `${label} must be at least ${validation.minLength} characters`
          });
        }
        if (validation.maxLength != null && str.length > validation.maxLength) {
          errors.push({
            field: key,
            message: `${label} cannot exceed ${validation.maxLength} characters`
          });
        }
        sanitized[key] = str;
        break;
      }

      case 'email': {
        const str = String(rawValue).trim().toLowerCase();
        if (!EMAIL_REGEX.test(str)) {
          errors.push({ field: key, message: `${label} must be a valid email address` });
        }
        sanitized[key] = str;
        break;
      }

      case 'phone': {
        const str = String(rawValue).trim();
        if (!PHONE_REGEX.test(str)) {
          errors.push({ field: key, message: `${label} must be a valid phone number` });
        }
        sanitized[key] = str;
        break;
      }

      case 'number': {
        const num = Number(rawValue);
        if (Number.isNaN(num) || !Number.isFinite(num)) {
          errors.push({ field: key, message: `${label} must be a valid number` });
        } else {
          if (validation.min != null && num < validation.min) {
            errors.push({ field: key, message: `${label} must be at least ${validation.min}` });
          }
          if (validation.max != null && num > validation.max) {
            errors.push({ field: key, message: `${label} cannot exceed ${validation.max}` });
          }
        }
        sanitized[key] = num;
        break;
      }

      case 'dropdown':
      case 'radio': {
        const str = String(rawValue).trim();
        if (!options.includes(str)) {
          errors.push({ field: key, message: `${label} contains an invalid selection` });
        }
        sanitized[key] = str;
        break;
      }

      case 'checkbox': {
        if (options.length === 0) {
          sanitized[key] = rawValue === true || rawValue === 'true';
        } else {
          const arr = Array.isArray(rawValue)
            ? rawValue.map((v) => String(v).trim())
            : [String(rawValue).trim()];
          const invalidOption = arr.find((v) => !options.includes(v));
          if (invalidOption) {
            errors.push({ field: key, message: `${label} contains an invalid option` });
          }
          if (required && arr.length === 0) {
            errors.push({ field: key, message: `${label} requires at least one selection` });
          }
          sanitized[key] = arr;
        }
        break;
      }

      case 'date': {
        const str = String(rawValue).trim();
        if (Number.isNaN(Date.parse(str))) {
          errors.push({ field: key, message: `${label} must be a valid date` });
        }
        sanitized[key] = str;
        break;
      }

      case 'file': {
        sanitized[key] = rawValue;
        break;
      }

      default:
        break;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized
  };
};
