// apps/mobile/app/(auth)/register.js
import { registerSchema } from '@qup-space/shared';
import { Link, router } from 'expo-router';
import { Text } from 'react-native';
import { AuthScreen } from '../../src/components/AuthScreen';
import { Button, FormError, TextField } from '../../src/components/ui';
import { useAuth } from '../../src/lib/auth';
import { useForm } from '../../src/lib/useForm';
import { colors } from '../../src/theme';

export default function Register() {
  const { register } = useAuth();
  const { field, formError, submitting, submit } = useForm(registerSchema, {
    name: '',
    email: '',
    password: '',
  });

  const onSubmit = submit(async ({ name, email, password }) => {
    await register(name, email, password);
    router.replace('/today');
  });

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Free for small teams."
      footer={
        <Text style={{ color: colors.text2, fontSize: 15 }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: colors.brandText, fontWeight: '600' }}>
            Log in
          </Link>
        </Text>
      }
    >
      <FormError>{formError}</FormError>
      <TextField
        label="Full name"
        placeholder="Kari Nordmann"
        autoComplete="name"
        {...field('name')}
      />
      <TextField
        label="Email"
        placeholder="you@company.com"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        {...field('email')}
      />
      <TextField
        label="Password"
        secureTextEntry
        autoComplete="new-password"
        hint="At least 8 characters, with a letter and a number."
        {...field('password')}
      />
      <Button title="Create account" onPress={onSubmit} loading={submitting} />
    </AuthScreen>
  );
}
