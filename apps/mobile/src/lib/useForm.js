// apps/mobile/src/lib/useForm.js
import { fieldErrors } from '@qup-space/shared';
import { useState } from 'react';
import { ApiError } from './api';

/** Validate with a shared zod schema; show field errors from the schema or the API. */
export function useForm(schema, initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const field = (name) => ({
    value: values[name] ?? '',
    error: errors[name],
    onChangeText: (v) => {
      setValues((s) => ({ ...s, [name]: v }));
      if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
    },
  });

  const submit = (onValid) => async () => {
    setFormError(null);
    const parsed = schema.safeParse(values);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setSubmitting(true);
    try {
      await onValid(parsed.data);
    } catch (err) {
      if (err instanceof ApiError && err.details && typeof err.details === 'object')
        setErrors(err.details);
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValues, errors, formError, submitting, field, submit };
}
