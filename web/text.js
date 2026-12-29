// English is the key for every other language. A sentence with no translation stays in English.
// To add a language, copy bn.js, translate it and add it to LANGUAGES.
const LANGUAGES = {bn: () => import('./bn.js')};
export let language = 'en';
let words = {};

export async function setLanguage(next) {
  words = next in LANGUAGES ? (await LANGUAGES[next]()).default : {};
  language = next;
}
// t('Save') or t`${3} stories`, which is looked up as "{0} stories".
export function t(text, ...values) {
  const key = typeof text === 'string' ? text : text.reduce((all, part, i) => `${all}{${i - 1}}${part}`);
  const found = Object.hasOwn(words, key) ? words[key] : key;
  return typeof text === 'string' ? found : found.replace(/\{(\d)\}/g, (_, i) => typeof values[i] === 'number' ? values[i].toLocaleString(language) : values[i]);
}
