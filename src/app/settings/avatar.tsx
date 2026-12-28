import { useRouter } from 'expo-router';
import { useState } from 'react';
import { setPreferences, usePreferences } from '@/data/records';
import { readAvatar } from '@/domain/avatar';
import { AvatarStudio } from '@/features/AvatarStudio';
import { Button, Screen, useToast } from '@/ui';

export default function AvatarSettings() {
  const router = useRouter();
  const toast = useToast();
  const p = usePreferences();
  const [avatar, setAvatar] = useState(() => readAvatar(p.avatar));
  return <Screen back title="Avatar" footer={<Button title="Save avatar" onPress={() => { setPreferences({ avatar }); toast('Avatar saved'); router.back(); }} />}><AvatarStudio value={avatar} onChange={setAvatar} /></Screen>;
}
