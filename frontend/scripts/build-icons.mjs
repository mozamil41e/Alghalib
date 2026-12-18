// يولّد src/components/icons.generated.js من Material Symbols (SVG) للأيقونات المستعملة فقط،
// بدل خط الأيقونات الكامل (4 MB). أضف الاسم هنا ثم: npm run icons -w frontend
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICONS = [
  'add', 'add_circle', 'arrow_back', 'arrow_forward', 'assignment', 'build', 'cancel', 'car_repair', 'chat',
  'check', 'check_circle', 'chevron_left', 'chevron_right', 'content_copy', 'delete', 'directions_car',
  'download', 'edit', 'engineering', 'error', 'explore_off', 'flag', 'group', 'inbox', 'info', 'keyboard_arrow_down',
  'language', 'lock', 'lock_reset', 'login', 'logout', 'menu_book', 'person', 'person_add', 'person_check',
  'person_off', 'picture_as_pdf', 'play_arrow', 'print', 'replay', 'save', 'search', 'search_off', 'settings',
  'share', 'task_alt', 'visibility', 'visibility_off', 'wifi_off',
];

const root = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(root, '..', '..', 'node_modules', '@material-symbols', 'svg-400', 'outlined');
const pathOf = file => {
  const svg = fs.readFileSync(path.join(source, file), 'utf8');
  const d = [...svg.matchAll(/ d="([^"]+)"/g)].map(m => m[1]);
  if (d.length === 0) throw new Error(`No path in ${file}`);
  return d.join(' ');
};

const entries = ICONS.map(name => {
  return `  ${name}: [${JSON.stringify(pathOf(`${name}.svg`))}, ${JSON.stringify(pathOf(`${name}-fill.svg`))}],`;
});

const out = `// مولَّد بـ scripts/build-icons.mjs من @material-symbols/svg-400 (Apache-2.0). لا تعدّله يدوياً.
// كل أيقونة: [المحددة، المملوءة]، viewBox="0 -960 960 960"
export const ICONS = {
${entries.join('\n')}
};
`;
fs.writeFileSync(path.join(root, '..', 'src', 'components', 'icons.generated.js'), out);
console.log(`icons.generated.js: ${ICONS.length} icons`);
