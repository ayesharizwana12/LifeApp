import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { errorText, useSocial } from '@/data/social';
import { useTheme } from '@/theme';
import { Button, Empty, Failure, Field, Screen, T, useToast } from '@/ui';

const problems = { invalid: 'That code does not work. It may have expired, been used up or been closed. Ask for a new one.', rate_limited: 'Too many tries. Wait a little, then try again.' };
export default function JoinCircle() {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const join = useSocial('join');
  const { code: given } = useLocalSearchParams<{ code?: string }>();
  const [code, setCode] = useState(given ?? '');
  const status = join.data?.status;
  if (status === 'pending') return <Screen back><Empty title={`Waiting to join ${join.data?.name ?? 'the circle'}`} body="An admin has to let you in first. The circle appears under Circles once they do." action="Back to circles" onAction={() => router.dismissTo('/circles')} /></Screen>;
  return (
    <Screen back title="Join a circle">
      <T color={c.soft}>Type the code you were given. Capitals and dashes do not matter.</T>
      <Field label="Invitation code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} autoFocus maxLength={40} error={status === 'invalid' || status === 'rate_limited' ? problems[status] : undefined} />
      {join.error ? <Failure message={errorText(join.error)} /> : null}
      <Button title="Join" disabled={!code.trim()} busy={join.isPending} onPress={() => join.mutate(code.trim(), { onSuccess: r => {
        if ((r.status === 'joined' || r.status === 'already_member') && r.circle_id) { toast(r.status === 'joined' ? `You joined ${r.name}` : `You are already in ${r.name ?? 'this circle'}`); router.replace({ pathname: '/circle/[id]', params: { id: r.circle_id } }); }
      } })} />
    </Screen>
  );
}
