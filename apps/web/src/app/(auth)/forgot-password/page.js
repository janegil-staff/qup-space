// apps/web/src/app/(auth)/forgot-password/page.js
'use client';

import { forgotPasswordSchema } from '@qup-space/shared';
import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AuthHeading, authLink, FormError, StatusIcon } from '@/components/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';
import { post } from '@/lib/api';
import { useForm } from '@/lib/useForm';

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState(null);
  const { field, errors, formError, submitting, handleSubmit } = useForm(forgotPasswordSchema, {
    email: '',
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    await post('/auth/forgot-password', { email });
    setSentTo(email);
  });

  if (sentTo) {
    return (
      <div className="text-center">
        <StatusIcon icon={MailCheck} />
        <AuthHeading
          title="Check your email"
          subtitle={`If an account exists for ${sentTo}, we've sent a link to reset your password. It's valid for 1 hour.`}
        />
        <Link href="/login" className={`text-sm ${authLink}`}>
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <>
      <AuthHeading
        title="Reset your password"
        subtitle="Enter your email and we'll send you a reset link."
      />
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError>{formError}</FormError>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input type="email" autoComplete="email" autoFocus {...field('email')} />
        </Field>
        <Button type="submit" size="lg" className="w-full justify-center" loading={submitting}>
          Send reset link
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-haze">
        <Link href="/login" className={authLink}>
          Back to log in
        </Link>
      </p>
    </>
  );
}
