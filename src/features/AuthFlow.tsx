import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import { brand } from '@/config/brand';
import { server } from '@/config/env';
import { confirmEmail, continueOnDevice, eraseDevice, requestReset, resetPassword, signIn, signUp } from '@/data/session';
import { Scene } from '@/scene/Scene';
import { space, useTheme } from '@/theme';
import { Button, Confirm, Failure, Field, Press, Screen, T } from '@/ui';

type Mode = 'start' | 'up' | 'in' | 'confirm' | 'forgot' | 'reset';
const email = z.email('Enter an email address, like name@example.com');
const password = z.string().min(10, 'Use at least 10 characters');
const code = z.string().trim().regex(/^\d{6,8}$/, 'Enter the numbers from the email');
const name = z.string().trim().min(1, 'Enter a name your circle will know').max(40, 'Use 40 characters or fewer');
const schemas = {
  start: z.object({}), up: z.object({ name, email, password }), in: z.object({ email, password: z.string().min(1, 'Enter your password') }),
  confirm: z.object({ code }), forgot: z.object({ email }), reset: z.object({ code, password }),
} as const;
type Values = { name: string; email: string; password: string; code: string };
const copy: Record<Mode, { title: string; body: string; action: string }> = {
  start: { title: brand.name, body: brand.line, action: '' },
  up: { title: 'Create your account', body: 'An account keeps your devices in step and lets you join circles.', action: 'Create account' },
  in: { title: 'Welcome back', body: 'Sign in to pick up where you left off.', action: 'Sign in' },
  confirm: { title: 'Check your email', body: 'We sent you a code. Enter it here to finish.', action: 'Confirm email' },
  forgot: { title: 'Reset your password', body: 'We will send a code to your email.', action: 'Send code' },
  reset: { title: 'Choose a new password', body: 'Enter the code from the email and a new password.', action: 'Save password' },
};

/** Sign-up, sign-in and password reset. `guest` is set when someone already uses the app on this device. */
export function AuthFlow({ guest }: { guest?: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('start');
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit, getValues, formState: { isSubmitting } } = useForm<Values>({
    defaultValues: { name: '', email: '', password: '', code: '' },
    resolver: ((v: Values, x: unknown, o: never) => zodResolver(schemas[mode] as unknown as z.ZodType<Values, Values>)(v, x, o)) as never,
  });
  const go = (m: Mode) => { setError(null); setMode(m); };
  const done = () => router.replace('/');
  const submit = handleSubmit(async () => {
    setError(null);
    const v = getValues(), mail = v.email.trim().toLowerCase();
    try {
      if (mode === 'up') { if ((await signUp(v.name.trim(), mail, v.password)) === 'confirm') go('confirm'); else done(); }
      else if (mode === 'in') { await signIn(mail, v.password); done(); }
      else if (mode === 'confirm') { await confirmEmail(mail, v.code.trim()); done(); }
      else if (mode === 'forgot') { await requestReset(mail); go('reset'); }
      else if (mode === 'reset') { await resetPassword(mail, v.code.trim(), v.password); done(); }
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  });
  const field = (key: keyof Values, label: string, props: object = {}) => (
    <Controller control={control} name={key} render={({ field: f, fieldState }) => <Field label={label} value={f.value} onChangeText={f.onChange} onBlur={f.onBlur} error={fieldState.error?.message} onSubmitEditing={() => void submit()} {...props} />} />
  );
  const t = copy[mode];
  return (
    <Screen back={guest} header={guest ? undefined : <Scene height={mode === 'start' ? 400 : 200} lit={mode === 'start' ? 5 : 2}><View style={{ height: inset.top }} /></Scene>}>
      <View style={{ gap: space.s }}><T v="hero">{guest && mode === 'start' ? 'Your account' : t.title}</T><T color={c.soft}>{guest && mode === 'start' ? 'You are using the app on this device only.' : t.body}</T></View>
      {mode === 'start' ? (
        <View style={{ gap: space.m }}>
          {server ? <><Button title="Create account" onPress={() => go('up')} /><Button title="Sign in" kind="quiet" onPress={() => go('in')} /></> : null}
          {guest ? <><T v="small" color={c.soft}>{server ? 'Everything you tracked here moves into a new account. Signing in to an account you already have opens that account instead.' : 'This copy is not connected to a server, so accounts and circles are switched off.'}</T>
            <Confirm title="Erase this device" body="Every goal, entry and setting on this device is deleted. There is no other copy." action="Erase" onConfirm={() => void eraseDevice().then(done)} /></> : <>
          <Button title={server ? 'Try it on this phone only' : 'Start on this device'} kind={server ? 'plain' : 'primary'} onPress={() => void continueOnDevice().then(done)} />
          <T v="small" color={c.soft} center>{server ? 'You can create an account later and keep what you tracked.' : 'This copy is not connected to a server, so accounts and circles are switched off. What you track stays on this device.'}</T></>}
        </View>
      ) : (
        <View style={{ gap: space.l }}>
          {mode === 'up' ? field('name', 'Name', { autoComplete: 'name', help: 'People in your circles see this name.' }) : null}
          {mode === 'up' || mode === 'in' || mode === 'forgot' ? field('email', 'Email', { keyboardType: 'email-address', autoCapitalize: 'none', autoComplete: 'email' }) : null}
          {mode === 'confirm' || mode === 'reset' ? field('code', 'Code from the email', { keyboardType: 'number-pad', autoComplete: 'one-time-code' }) : null}
          {mode === 'up' || mode === 'in' || mode === 'reset' ? field('password', mode === 'reset' ? 'New password' : 'Password', { secureTextEntry: true, autoCapitalize: 'none', autoComplete: mode === 'in' ? 'current-password' : 'new-password', help: mode === 'in' ? undefined : 'At least 10 characters.' }) : null}
          {error ? <Failure message={error} /> : null}
          <Button title={t.action} onPress={() => void submit()} busy={isSubmitting} />
          {mode === 'in' ? <Press onPress={() => go('forgot')} label="Forgot password"><T v="label" color={c.accent} center>Forgot password</T></Press> : null}
          <Press onPress={() => go('start')} label="Back"><T v="label" color={c.soft} center>Back</T></Press>
        </View>
      )}
    </Screen>
  );
}
