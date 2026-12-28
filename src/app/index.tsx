import { Redirect } from 'expo-router';
import { usePreferences, useRecords } from '@/data/records';

export default function Index() {
  const mode = useRecords(s => s.mode);
  const { onboarded } = usePreferences();
  if (mode === 'loading') return null;
  return <Redirect href={mode === 'signed_out' ? '/welcome' : onboarded ? '/today' : '/onboarding'} />;
}
