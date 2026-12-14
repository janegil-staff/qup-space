// apps/mobile/app/(auth)/forgot-password.js
import { forgotPasswordSchema } from '@qup-space/shared';
import { Link } from 'expo-router';
import { useState } from 'react';
import { AuthScreen } from '../../src/components/AuthScreen';
import { Button, FormError, TextField } from '../../src/components/ui';
import { post } from '../../src/lib/api';
import { useForm } from '../../src/lib/useForm';
import { colors } from '../../src/theme';

export default function ForgotPassword() {
  const [sentTo, setSentTo] = useState(null);
  const { field, formError, submitting, submit } = useForm(forgotPasswordSchema, { email: '' });

  const onSubmit = submit(async ({ email }) => {
    await post('/auth/forgot-password', { email });
    setSentTo(email);
  });

  const back = (
    <Link href="/login" style={{ color: colors.brandText, fontWeight: '600', fontSize: 15 }}>
      Back to log in
    </Link>
  );

  if (sentTo) {
    return (
      <AuthScreen
        title="Check your email"
        subtitle={`If an account exists for ${sentTo}, we've sent a reset link. Open it on any device to choose a new password.`}
        footer={back}
      />
    );
  }

  return (
    <AuthScreen
      title="Reset your password"
      subtitle="We'll email you a link to choose a new one."
      footer={back}
    >
      <FormError>{formError}</FormError>
      <TextField
        label="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        {...field('email')}
      />
      <Button title="Send reset link" onPress={onSubmit} loading={submitting} />
    </AuthScreen>
  );
}
