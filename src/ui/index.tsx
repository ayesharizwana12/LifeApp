import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, Text, TextInput, View,
  type AccessibilityRole, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import Animated, { FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreferences, useRecords } from '@/data/records';
import { radius, space, type, useTheme } from '@/theme';
import { Icon } from './Icon';

export { Icon } from './Icon';

type Variant = keyof typeof type;
export function T({ v = 'body', color, center, style, ...p }: TextProps & { v?: Variant; color?: string; center?: boolean }) {
  const { c } = useTheme();
  const heading = v === 'hero' || v === 'title' || v === 'heading';
  return <Text role={heading ? 'heading' : undefined} {...p} style={[type[v], { color: color ?? c.ink }, center && { textAlign: 'center' }, style]} />;
}

export function useHaptic() {
  const on = usePreferences().haptics;
  return useCallback((kind: 'tap' | 'done' = 'tap') => {
    if (!on || Platform.OS === 'web') return;
    void (kind === 'done' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.selectionAsync()).catch(() => {});
  }, [on]);
}

interface PressProps { onPress?: () => void; label?: string; hint?: string; role?: AccessibilityRole; selected?: boolean; checked?: boolean | 'mixed'; disabled?: boolean; expanded?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode; testID?: string }
/** Every tappable thing goes through here: same pressed state, visible keyboard focus, and at least 44 points tall. */
export function Press({ onPress, label, hint, role = 'button', selected, checked, disabled, expanded, style, children, testID }: PressProps) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <Pressable testID={testID} onPress={onPress} disabled={disabled} accessibilityRole={role} accessibilityLabel={label} accessibilityHint={hint}
      accessibilityState={{ selected, checked, disabled, expanded }} aria-checked={checked} aria-selected={selected} aria-expanded={expanded}
      onFocus={e => setFocus(Platform.OS !== 'web' || (e.target as unknown as Element).matches(':focus-visible'))} onBlur={() => setFocus(false)}
      style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', opacity: disabled ? 0.45 : pressed ? 0.65 : 1 }, style, Platform.OS === 'web' && ({ outlineStyle: 'solid', outlineColor: c.accent, outlineOffset: 2, outlineWidth: focus ? 2 : 0 } as object)]}>
      {children}
    </Pressable>
  );
}

export function Button({ title, onPress, kind = 'primary', icon, busy, disabled, style }: { title: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger' | 'plain'; icon?: string; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const bg = kind === 'primary' ? c.accent : kind === 'quiet' ? c.tint : 'transparent';
  const fg = kind === 'primary' ? c.onAccent : kind === 'danger' ? c.danger : c.accent;
  return (
    <Press onPress={onPress} disabled={disabled || busy} label={title}
      style={[{ minHeight: 50, borderRadius: radius.control, backgroundColor: bg, paddingHorizontal: space.l, paddingVertical: space.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s }, kind === 'danger' && { borderWidth: 1, borderColor: c.danger }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <T v="strong" color={fg} center style={{ flexShrink: 1 }}>{title}</T>
    </Press>
  );
}
export function IconButton({ icon, label, onPress, color, selected }: { icon: string; label: string; onPress: () => void; color?: string; selected?: boolean }) {
  const { c } = useTheme();
  return <Press onPress={onPress} label={label} selected={selected} style={{ width: 44, height: 44, alignItems: 'center' }}><Icon name={icon} color={color ?? c.ink} /></Press>;
}

export function Field({ label, help, error, style, ...p }: TextInputProps & { label: string; help?: string; error?: string }) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T v="label">{label}</T>
      <TextInput accessibilityLabel={label} aria-invalid={!!error} placeholderTextColor={c.soft} {...p}
        onFocus={e => { setFocus(true); p.onFocus?.(e); }} onBlur={e => { setFocus(false); p.onBlur?.(e); }}
        style={[type.body as TextStyle, { minHeight: 50, borderRadius: radius.control, borderWidth: focus || error ? 2 : 1, borderColor: error ? c.danger : focus ? c.accent : c.line, backgroundColor: c.surface, color: c.ink, paddingHorizontal: focus || error ? 13 : 14, paddingVertical: 12 }, p.multiline && { minHeight: 110, textAlignVertical: 'top' }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object), style]} />
      {error ? <T v="small" color={c.danger} role="alert">{error}</T> : help ? <T v="small" color={c.soft}>{help}</T> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress, icon, color, role = 'radio' }: { label: string; selected: boolean; onPress: () => void; icon?: string; color?: string; role?: 'radio' | 'checkbox' }) {
  const { c } = useTheme();
  return (
    <Press onPress={onPress} role={role} checked={selected} label={label} style={{ borderRadius: radius.round, paddingHorizontal: 14, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1.5, borderColor: selected ? c.accent : c.line, backgroundColor: selected ? c.tint : 'transparent' }}>
      {icon ? <Icon name={icon} size={18} color={color ?? c.soft} /> : null}
      <T v="label" color={selected ? c.accent : c.ink}>{label}</T>
    </Press>
  );
}
export const Wrap = ({ children, gap = space.s }: { children: ReactNode; gap?: number }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
export function Choices<V extends string>({ label, value, options, onChange }: { label?: string; value: V; options: readonly { value: V; label: string; icon?: string }[]; onChange: (v: V) => void }) {
  return (
    <View style={{ gap: space.s }} role="radiogroup" aria-label={label}>
      {label ? <T v="label">{label}</T> : null}
      <Wrap>{options.map(o => <Chip key={o.value} label={o.label} icon={o.icon} selected={o.value === value} onPress={() => onChange(o.value)} />)}</Wrap>
    </View>
  );
}
export function Tabs<V extends string>({ value, options, onChange }: { value: V; options: readonly { value: V; label: string }[]; onChange: (v: V) => void }) {
  const { c } = useTheme();
  return (
    <View role="tablist" style={{ flexDirection: 'row', gap: space.l, borderBottomWidth: 1, borderColor: c.line }}>
      {options.map(o => (
        <Press key={o.value} role="tab" selected={o.value === value} label={o.label} onPress={() => onChange(o.value)} style={{ borderBottomWidth: 2, borderColor: o.value === value ? c.accent : 'transparent', marginBottom: -1 }}>
          <T v="label" color={o.value === value ? c.accent : c.soft}>{o.label}</T>
        </Press>
      ))}
    </View>
  );
}

export function Toggle({ label, help, value, onChange }: { label: string; help?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  return (
    <Press role="switch" checked={value} label={label} hint={help} onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.l, paddingVertical: space.m }}>
      <View style={{ flex: 1 }}><T>{label}</T>{help ? <T v="small" color={c.soft}>{help}</T> : null}</View>
      <View style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: value ? c.accent : c.sunken, borderWidth: 1, borderColor: value ? c.accent : c.soft, alignItems: value ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: value ? c.onAccent : c.soft }} />
      </View>
    </Press>
  );
}

/** A group of related rows on one surface. Rows are divided by a line, never boxed one by one. */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[{ backgroundColor: c.surface, borderRadius: radius.panel, paddingHorizontal: space.l, borderWidth: 1, borderColor: c.line }, style]}>{children}</View>;
}
export function Row({ title, detail, icon, iconColor, right, onPress, last, label }: { title: string; detail?: string | null; icon?: string; iconColor?: string; right?: ReactNode; onPress?: () => void; last?: boolean; label?: string }) {
  const { c } = useTheme();
  const body = (
    <>
      {icon ? <Icon name={icon} color={iconColor ?? c.soft} /> : null}
      <View style={{ flex: 1 }}><T>{title}</T>{detail ? <T v="small" color={c.soft}>{detail}</T> : null}</View>
      {right ?? (onPress ? <Icon name="next" size={18} color={c.soft} /> : null)}
    </>
  );
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 56, paddingVertical: space.m, borderBottomWidth: last ? 0 : 1, borderColor: c.line };
  return onPress ? <Press onPress={onPress} label={label ?? (detail ? `${title}, ${detail}` : title)} style={style}>{body}</Press> : <View style={style}>{body}</View>;
}
export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: space.s }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <T v="heading" style={{ flexShrink: 1 }}>{title}</T>
        {action && onAction ? <Press onPress={onAction} label={action} style={{ paddingLeft: space.l }}><T v="label" color={c.accent}>{action}</T></Press> : null}
      </View>
      {children}
    </View>
  );
}
export function Bar({ percent, label }: { percent: number; label: string }) {
  const { c } = useTheme();
  return (
    <View role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: 4, backgroundColor: c.sunken, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, percent))}%`, height: 8, borderRadius: 4, backgroundColor: c.lamp }} />
    </View>
  );
}

export function Empty({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingVertical: space.xl, gap: space.m, alignItems: 'flex-start' }}>
      <T v="heading">{title}</T><T color={c.soft}>{body}</T>
      {action && onAction ? <Button title={action} kind="quiet" onPress={onAction} /> : null}
    </View>
  );
}
export function Failure({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { c } = useTheme();
  return (
    <View role="alert" style={{ borderLeftWidth: 3, borderColor: c.danger, paddingLeft: space.m, paddingVertical: space.s, gap: space.s }}>
      <T>{message}</T>{onRetry ? <Press onPress={onRetry} label="Try again"><T v="label" color={c.accent}>Try again</T></Press> : null}
    </View>
  );
}
export function Skeleton({ lines = 3 }: { lines?: number }) {
  const { c, reduced } = useTheme();
  const o = useSharedValue(1);
  useEffect(() => { if (!reduced) o.value = withRepeat(withTiming(0.45, { duration: 900 }), -1, true); }, [o, reduced]);
  const s = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View style={[{ gap: space.m, paddingVertical: space.l }, s]} accessibilityLabel="Loading" role="status">
      {Array.from({ length: lines }, (_, i) => <View key={i} style={{ height: 18, borderRadius: 9, width: `${92 - (i % 3) * 18}%`, backgroundColor: c.sunken }} />)}
    </Animated.View>
  );
}

/** Says where the person's changes are, in words. Quiet when all is well. */
export function SyncNote() {
  const { c } = useTheme();
  const { sync, syncMessage, waiting, storageError } = useRecords();
  if (storageError) return <Failure message={storageError} />;
  const text = sync === 'offline' ? `Offline. ${waiting === 1 ? '1 change' : `${waiting} changes`} saved on this phone.` : sync === 'failed' || sync === 'sign_in_needed' ? syncMessage : null;
  if (!text) return null;
  return <View role="status" style={{ flexDirection: 'row', gap: space.s, alignItems: 'center', backgroundColor: c.sunken, borderRadius: radius.control, padding: space.m }}><Icon name="cloud" size={20} color={c.soft} /><T v="small" style={{ flex: 1 }}>{text}</T></View>;
}

/** Stays until the person has a way back in. */
export function KeyNote() {
  const { c } = useTheme();
  const router = useRouter();
  const account = useRecords(s => s.mode === 'account'), { keySaved } = usePreferences();
  if (!account || keySaved) return null;
  return <Press label="Save your key" onPress={() => router.push('/settings/profile')}><View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center', backgroundColor: c.sunken, borderRadius: radius.control, padding: space.m }}><Icon name="lock" size={20} color={c.soft} /><T v="small" style={{ flex: 1 }}>You have no key yet. Without one, losing this phone means losing your account. Make one now.</T></View></Press>;
}

export function Screen({ title, back, right, children, header, refresh, footer, wide }: { title?: string; back?: boolean; right?: ReactNode; children: ReactNode; header?: ReactNode; refresh?: { busy: boolean; run: () => void }; footer?: ReactNode; wide?: boolean }) {
  const { c } = useTheme();
  const inset = useSafeAreaInsets();
  const router = useRouter();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      {back ? (
        <View style={{ paddingTop: inset.top, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.s, minHeight: 52 + inset.top, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <IconButton icon="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />
          <View style={{ flex: 1 }} />{right}
        </View>
      ) : null}
      <ScrollView keyboardShouldPersistTaps="handled" refreshControl={refresh ? <RefreshControl refreshing={refresh.busy} onRefresh={refresh.run} tintColor={c.accent} /> : undefined}
        contentContainerStyle={{ paddingTop: header || back ? 0 : inset.top + space.l, paddingBottom: inset.bottom + space.xxl, width: '100%', maxWidth: wide ? 760 : 640, alignSelf: 'center' }}>
        {header}
        <View style={{ paddingHorizontal: 20, gap: space.xl, paddingTop: header ? space.l : 0 }}>
          {title ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m }}><T v="hero" style={{ flexShrink: 1 }}>{title}</T>{back ? null : right}</View> : null}
          {children}
        </View>
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: 20, paddingTop: space.m, paddingBottom: inset.bottom + space.m, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.bg, width: '100%', maxWidth: 640, alignSelf: 'center' }}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

interface Notice { text: string; undo?: () => void; key: number }
const ToastCtx = createContext<(text: string, undo?: () => void) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastHost({ children }: { children: ReactNode }) {
  const { c, reduced } = useTheme();
  const inset = useSafeAreaInsets();
  const [n, setN] = useState<Notice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((text: string, undo?: () => void) => {
    if (timer.current) clearTimeout(timer.current);
    setN({ text, undo, key: Date.now() });
    timer.current = setTimeout(() => setN(null), undo ? 6000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {n ? (
        <Animated.View key={n.key} entering={reduced ? undefined : FadeInDown.duration(180)} exiting={reduced ? undefined : FadeOut.duration(120)} role="status" accessibilityLiveRegion="polite"
          style={{ position: 'absolute', left: 16, right: 16, bottom: inset.bottom + 84, maxWidth: 480, marginHorizontal: 'auto', backgroundColor: c.ink, borderRadius: radius.control, paddingLeft: space.l, paddingRight: space.s, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <T color={c.bg} style={{ flex: 1, paddingVertical: space.m }}>{n.text}</T>
          {n.undo ? <Press label="Undo" onPress={() => { n.undo!(); setN(null); }} style={{ paddingHorizontal: space.m }}><T v="strong" color={c.bg} style={{ textDecorationLine: 'underline' }}>Undo</T></Press> : null}
        </Animated.View>
      ) : null}
    </ToastCtx.Provider>
  );
}

/** For steps that can't be undone. Asks in place, so the person keeps sight of what they are acting on. */
export function Confirm({ title, body, action, onConfirm, busy }: { title: string; body: string; action: string; onConfirm: () => void; busy?: boolean }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  if (!open) return <Button title={title} kind="danger" onPress={() => setOpen(true)} />;
  return (
    <View style={{ borderWidth: 1, borderColor: c.danger, borderRadius: radius.panel, padding: space.l, gap: space.m }} role="alert">
      <T>{body}</T>
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <Button title="Keep" kind="quiet" onPress={() => setOpen(false)} style={{ flex: 1 }} />
        <Button title={action} kind="danger" onPress={onConfirm} busy={busy} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
