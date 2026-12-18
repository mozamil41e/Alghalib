import { ICONS } from './icons.generated.js';

/**
 * أيقونة Material Symbols (SVG مضمّن، بلا خط 4 MB). زخرفية دائماً:
 * الاسم الوصفي يكون على الزر لا على الأيقونة. اللون من currentColor.
 */
export default function Icon({ name, filled = false, size = 20, className = '' }) {
  const paths = ICONS[name];
  if (!paths) {
    if (import.meta.env.DEV) console.warn(`Icon "${name}" is not generated: add it to scripts/build-icons.mjs`);
    return null;
  }
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 -960 960 960"
      width={size}
      height={size}
      fill="currentColor"
      className={`inline-block shrink-0 ${className}`}
    >
      <path d={paths[filled ? 1 : 0]} />
    </svg>
  );
}
