function createValidationError(details, formValues = {}) {
  const err = new Error('Validation failed');
  err.status = 400;
  err.code = 'ValidationError';
  err.details = details;
  err.formValues = formValues;
  return err;
}
function validate(schema) {
  return (req, res, next) => {
    const source = req.body && Object.keys(req.body).length > 0 ? req.body : {};
    const details = {};
    const values = {};
    for (const [field, rules] of Object.entries(schema)) {
      const rawValue = source[field];
      const isMissing = rawValue === undefined || rawValue === null || (typeof rawValue === 'string' && rawValue.trim() === '');
      if (rules.required && isMissing) {
        details[field] = `${field} is required`;
        values[field] = rawValue ?? '';
        continue;
      }
      if (isMissing) { values[field] = ''; continue; }
      const strVal = String(rawValue).trim();
      values[field] = strVal;
      if (rules.type === 'string') {
        if (rules.min !== undefined && strVal.length < rules.min) details[field] = `${field} must be at least ${rules.min} characters`;
        else if (rules.max !== undefined && strVal.length > rules.max) details[field] = `${field} must be at most ${rules.max} characters`;
      } else if (rules.type === 'enum') {
        if (!Array.isArray(rules.values) || !rules.values.includes(strVal)) details[field] = `${field} must be one of: ${(rules.values || []).join(', ')}`;
      } else if (rules.type === 'date') {
        if (Number.isNaN(Date.parse(strVal))) details[field] = `${field} must be a valid date`;
      } else if (rules.type === 'number' || rules.type === 'integer') {
        if (!/^-?\d+(\.\d+)?$/.test(strVal)) { details[field] = `${field} must be a valid number`; continue; }
        const num = Number(strVal);
        if (!Number.isFinite(num)) { details[field] = `${field} must be a finite number`; continue; }
        if (rules.type === 'integer' && !Number.isInteger(num)) { details[field] = `${field} must be an integer`; continue; }
        if (rules.min !== undefined && num < rules.min) details[field] = `${field} must be >= ${rules.min}`;
        else if (rules.max !== undefined && num > rules.max) details[field] = `${field} must be <= ${rules.max}`;
        values[field] = num;
      }
    }
    if (Object.keys(details).length > 0) return next(createValidationError(details, source));
    req.validatedBody = values;
    return next();
  };
}
module.exports = validate;
module.exports.createValidationError = createValidationError;
