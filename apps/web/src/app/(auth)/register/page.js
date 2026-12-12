// apps/web/src/app/(auth)/register/page.js
'use client';

import { registerSchema } from '@qup-space/shared';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AuthHeading, FormError } from '@/components/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';
import { useAuth } from '@/lib/auth';
import { safeNext, useForm } from '@/lib/useForm';

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const { register } = useAuth();
  const { field, errors, formError, submitting, handleSubmit } = useForm(registerSchema, {
    name: '',
    email: params.get('email') ?? '',
    password: '',
  });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    await register(name, email, password);
    router.replace(next);
  });

  return (
    <>
      <AuthHeading
        title="Create your account"
        subtitle="Free for small teams. No credit card needed."
      />
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError>{formError}</FormError>
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <Input autoComplete="name" placeholder="Kari Nordmann" autoFocus {...field('name')} />
        </Field>
        <Field label="Work email" htmlFor="email" error={errors.email}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            {...field('email')}
          />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
        >
          <Input type="password" autoComplete="new-password" {...field('password')} />
        </Field>
        <Button type="submit" size="lg" className="w-full justify-center" loading={submitting}>
          Create account
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link
          href={`/login${next !== '/app' ? `?next=${encodeURIComponent(next)}` : ''}`}
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          Log in
        </Link>
      </p>
    </>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
