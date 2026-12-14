// apps/web/src/app/(auth)/reset-password/page.js
'use client';

import { resetPasswordSchema } from '@qup-space/shared';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AuthHeading, authLink, FormError, StatusIcon } from '@/components/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';
import { post } from '@/lib/api';
import { useForm } from '@/lib/useForm';

function ResetForm() {
  const token = useSearchParams().get('token') ?? '';
  const [done, setDone] = useState(false);
  const { field, errors, formError, submitting, handleSubmit } = useForm(resetPasswordSchema, {
    token,
    password: '',
  });

  const onSubmit = handleSubmit(async (data) => {
    await post('/auth/reset-password', data);
    setDone(true);
  });

  if (done) {
    return (
      <div className="text-center">
        <StatusIcon icon={CheckCircle2} tone="ok" />
        <AuthHeading
          title="Password updated"
          subtitle="You've been signed out everywhere. Log in with your new password."
        />
        <Link href="/login" className={`text-sm ${authLink}`}>
          Go to log in
        </Link>
      </div>
    );
  }

  return (
    <>
      <AuthHeading title="Choose a new password" />
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError>{formError || errors.token}</FormError>
        <Field
          label="New password"
          htmlFor="password"
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
        >
          <Input type="password" autoComplete="new-password" autoFocus {...field('password')} />
        </Field>
        <Button type="submit" size="lg" className="w-full justify-center" loading={submitting}>
          Update password
        </Button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
