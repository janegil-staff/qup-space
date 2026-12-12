// apps/web/src/app/(auth)/login/page.js
'use client';

import { loginSchema } from '@qup-space/shared';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { AuthHeading, FormError } from '@/components/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';
import { useAuth } from '@/lib/auth';
import { safeNext, useForm } from '@/lib/useForm';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const { login, status } = useAuth();
  const { field, errors, formError, submitting, handleSubmit } = useForm(loginSchema, {
    email: params.get('email') ?? '',
    password: '',
  });

  useEffect(() => {
    if (status === 'authenticated') router.replace(next);
  }, [status, next, router]);

  const onSubmit = handleSubmit(async ({ email, password }) => {
    await login(email, password);
    router.replace(next);
  });

  return (
    <>
      <AuthHeading title="Welcome back" subtitle="Log in to continue to Qup Space." />
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError>{formError}</FormError>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            autoFocus
            {...field('email')}
          />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={errors.password}
          action={
            <Link
              href="/forgot-password"
              className="text-[13px] font-medium text-brand-600 hover:text-brand-700"
            >
              Forgot password?
            </Link>
          }
        >
          <Input type="password" autoComplete="current-password" {...field('password')} />
        </Field>
        <Button type="submit" size="lg" className="w-full justify-center" loading={submitting}>
          Log in
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-slate-500">
        New to Qup Space?{' '}
        <Link
          href={`/register${next !== '/app' ? `?next=${encodeURIComponent(next)}` : ''}`}
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
