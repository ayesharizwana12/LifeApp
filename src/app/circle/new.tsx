import { useRouter } from 'expo-router';
import { useState } from 'react';
import { errorText, useSocial } from '@/data/social';
import { Button, Failure, Field, Screen, Toggle } from '@/ui';

export default function NewCircle() {
  const router = useRouter();
  const create = useSocial('createCircle');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [approval, setApproval] = useState(false);
  return (
    <Screen back title="New circle">
      <Field label="Name" value={name} onChangeText={setName} maxLength={50} placeholder="The siblings" autoFocus />
      <Field label="What is it for? (optional)" value={description} onChangeText={setDescription} maxLength={300} multiline />
      <Toggle label="Approve people before they join" help="Someone with a code waits until you let them in." value={approval} onChange={setApproval} />
      {create.error ? <Failure message={errorText(create.error)} /> : null}
      <Button title="Create circle" disabled={!name.trim()} busy={create.isPending} onPress={() => create.mutate({ name: name.trim(), description: description.trim(), approval }, { onSuccess: id => router.replace({ pathname: '/circle/manage', params: { id } }) })} />
    </Screen>
  );
}
