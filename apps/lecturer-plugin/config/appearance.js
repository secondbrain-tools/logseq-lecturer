/** Editor UI only: no schema migrations or property writes.
 * Semantic token priority mirrors Logseq's current Radix/lx > classic ls >
 * shui HSL conventions. Add a theme-specific alias here, not in render code.
 */
export const DEFAULT_OUTLINE_MODE = 'auto';
export const COLOR_TOKENS = {
  bg: ['--lx-gray-01', '--ls-primary-background-color', 'hsl:--background'],
  surface: ['--lx-gray-02', '--ls-secondary-background-color', 'hsl:--card'],
  text: ['--lx-gray-12', '--ls-primary-text-color', 'hsl:--foreground'],
  muted: ['--lx-gray-11', '--ls-secondary-text-color', 'hsl:--muted-foreground'],
  border: ['--lx-gray-06', '--ls-border-color', 'hsl:--border'],
  accent: ['--lx-accent-11', '--ls-link-text-color', 'hsl:--primary'],
  hover: ['--lx-gray-04', '--ls-menu-hover-color', '--ls-a-chosen-bg', 'hsl:--muted'],
  danger: ['--rx-red-11', '--ls-error-text-color', 'hsl:--destructive'],
  focus: ['--ls-focus-ring-color', '--lx-accent-08', 'hsl:--ring'],
  popover: ['hsl:--popover', '--lx-gray-02', '--ls-secondary-background-color'],
  popoverText: ['hsl:--popover-foreground', '--lx-gray-12', '--ls-primary-text-color']
};
