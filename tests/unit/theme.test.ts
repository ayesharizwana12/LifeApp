import { colorsFor, contrast, swatches, themeList } from '@/theme/tokens';
test.each(themeList.flatMap(t => [[t.name, 'light', t, false], [t.name, 'dark', t, true]] as const))('%s %s text is readable (WCAG AA), with every accent', (_n, _m, theme, dark) => {
  for (const accent of [null, ...Object.keys(swatches)]) {
    const c = colorsFor(theme, dark, accent);
    for (const bg of [c.bg, c.surface, c.sunken]) for (const fg of ['ink', 'soft', 'accent', 'good', 'danger'] as const)
      expect([accent, fg, bg, contrast(c[fg], bg) >= 4.5]).toEqual([accent, fg, bg, true]);
    expect(contrast(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.accent, c.tint)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.ink, c.tint)).toBeGreaterThanOrEqual(4.5);
  }
});
