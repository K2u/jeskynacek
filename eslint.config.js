import { readFileSync, readdirSync } from 'node:fs';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { parse } from 'espree';
import globals from 'globals';

/* Soubory hry jsou obyčejné skripty a navzájem vidí svoje proměnné nejvyšší úrovně.
   Tady se z nich jejich jména posbírají, aby ESLint poznal překlep od proměnné z jiného souboru.
   Velké hry ve vlastních složkách (js/minihry/název/) jsou samostatné stránky, těch se to netýká. */
const VELKE = /^minihry[\\/][^\\/]+[\\/]/;
const spolecne = {};
for (const f of readdirSync('js', { recursive: true }).filter(f => f.endsWith('.js') && !VELKE.test(f))) {
  const { body } = parse(readFileSync(`js/${f}`, 'utf8'), { ecmaVersion: 'latest' });
  for (const p of body) {
    const zapis = p.kind === 'let' ? 'writable' : 'readonly';
    for (const d of p.declarations ?? (/^(Function|Class)Declaration$/.test(p.type) ? [p] : []))
      for (const id of d.id.type === 'ArrayPattern' ? d.id.elements : [d.id]) if (id?.name) spolecne[id.name] = zapis;
  }
}

export default [
  { ignores: ['js/minihry/*/**'] },
  js.configs.recommended,
  {
    files: ['js/**/*.js', 'testy/*.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, HRA: 'readonly', ...spolecne } },
    rules: {
      // proměnné nejvyšší úrovně používají jiné soubory, hlídají se jen ty uvnitř funkcí
      'no-unused-vars': ['error', { vars: 'local', args: 'after-used', caughtErrors: 'none' }],
      'no-redeclare': ['error', { builtinGlobals: false }],
      // prázdný catch je záměr: hra běží i bez ukládání a bez zvuku
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  { files: ['eslint.config.js'], languageOptions: { globals: globals.node } },
  prettier,
];
