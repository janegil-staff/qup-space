// apps/web/src/lib/useForm.js
'use client';

import { fieldErrors } from '@qup-space/shared';
import { useState } from 'react';
import { ApiError } from './api';

/**
 * Small form helper: validates with a shared zod schema, shows field errors
 * from the schema or from the API, and tracks submitting state.
 */
export function useForm(schema, initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const field = (name) => ({
    id: name,
    name,
    value: values[name] ?? '',
    invalid: Boolean(errors[name]),
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    },
  });

  const handleSubmit = (onValid) => async (e) => {
    e.preventDefault();
    setFormError(null);
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await onValid(parsed.data);
    } catch (err) {
      if (err instanceof ApiError && err.details && typeof err.details === 'object') {
        setErrors(err.details);
      }
      setFormError(err.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValues, errors, formError, setFormError, submitting, field, handleSubmit };
}

/** Only allow internal redirect targets. */
export function safeNext(next, fallback = '/app') {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
    ? next
    : fallback;
}
