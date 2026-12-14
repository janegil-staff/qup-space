// apps/mobile/app/(auth)/login.js
import { loginSchema } from '@qup-space/shared';
import { Link, router } from 'expo-router';
import { Text } from 'react-native';
import { AuthScreen } from '../../src/components/AuthScreen';
import { Button, FormError, TextField } from '../../src/components/ui';
import { useAuth } from '../../src/lib/auth';
import { useForm } from '../../src/lib/useForm';
import { colors } from '../../src/theme';

export default function Login() {
  const { login } = useAuth();
  const { field, formError, submitting, submit } = useForm(loginSchema, {
    email: '',
    password: '',
  });

  const onSubmit = submit(async ({ email, password }) => {
    await login(email, password);
    router.replace('/today');
  });

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Log in to continue to Qup Space."
      footer={
        <Text style={{ color: colors.text2, fontSize: 15 }}>
          New here?{' '}
          <Link href="/register" style={{ color: colors.brandText, fontWeight: '600' }}>
            Create an account
          </Link>
        </Text>
      }
    >
      <FormError>{formError}</FormError>
      <TextField
        label="Email"
        placeholder="you@company.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        {...field('email')}
      />
      <TextField
        label="Password"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        {...field('password')}
      />
      <Link
        href="/forgot-password"
        style={{ color: colors.brandText, fontWeight: '600', alignSelf: 'flex-end' }}
      >
        Forgot password?
      </Link>
      <Button title="Log in" onPress={onSubmit} loading={submitting} />
    </AuthScreen>
  );
}
