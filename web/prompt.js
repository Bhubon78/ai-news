import {language} from './text.js';

// The prompt check: five things a good prompt says. Each has a pattern (English, Bangla, or Bangla in English letters) and a line to add when it is missing.
// shortcut: it looks for words, not meaning, so it can miss or wrongly accept a point. A real reader would need an AI service.
const has = (...patterns) => text => patterns.some(p => p.test(text));
export const CHECKS = [
  {name: 'Goal', hint: 'Start with an action, such as write, list, compare or explain.', add: 'My goal: [say what you want in one sentence]',
    ok: has(/\b(write|make|create|list|compare|explain|find|plan|build|fix|check|summari[sz]e|translate|give|help|teach|design|draft|suggest|review|turn|show)\b/i, /(লিখ|লেখ|বানা|তৈরি|খুঁজ|বোঝা|বুঝি|শেখা|সাজা|তুলনা|দেখা|দাও|দিন|করো|করুন)/, /\b(likh\w*|lekh\w*|banao|banan|banai\w*|toiri|khuj\w*|bujhao|bujhiye|shikha\w*|dao|koro)\b/i)},
  {name: 'Who it is for', hint: 'Name the reader or customer.', add: 'This is for: [who will read or use it]',
    ok: has(/\bfor (my|a|an|the|our|new|small|local|people|beginners?|clients?|customers?|children|students?|\w+ (shop|cafe|business|owners?|clients?|customers?))\b/i, /\b(audience|customers?|clients?|readers?|beginners?)\b/i, /(জন্য|গ্রাহক|ক্রেতা|ক্লায়েন্ট|পাঠক)/, /\b(jonno|jonne|jonyo)\b/i)},
  {name: 'Facts', hint: 'Paste the details: names, prices, dates or the text itself.', add: 'Facts to use: [paste names, prices, dates or text here]',
    ok: has(/\d.*\D.*\d|https?:\/\/|["\u201c].{8,}["\u201d]/s, /\b(here (is|are)|below|facts?|details?|menu|price)\b.*[:\n]/is, /(নিচে|তথ্য).*[:\n]/s, /[£$€৳]\s?\d/)},
  {name: 'Shape of the answer', hint: 'Say how long it is, and whether it is a list, table or message.', add: 'Shape: short, in simple words, as a numbered list',
    ok: has(/\b(short|long|words?|lines?|sentences?|paragraphs?|bullet|numbered|list of|table|steps?|email|message|caption|tone|in (english|bangla))\b/i, /(ছোট|শব্দ|লাইন|বাক্য|তালিকা|টেবিল|ধাপ|বাংলায়|ইংরেজিতে)/, /\b(choto|chhoto|line|dhap|banglay|bangla-y)\b/i)},
  {name: 'Limits', hint: 'Say what it must not do or invent.', add: 'Limits: do not invent facts, prices or reviews. Say so if you are not sure.',
    ok: has(/\b(do not|don['\u2019]t|never|avoid|without|must not|only use|no (emojis?|jargon|slang|hashtags?|invented|made-up))\b/i, /(কোরো না|করবে না|করবেন না|দেবে না|দিও না|লিখবে না|ছাড়া|বাদ দিয়ে|শুধু)/, /\b(korbe na|likhbe na|dibe na|debe na|korba na|chara|shudhu)\b/i)},
];
// The answer is only as good as its check, so every prompt ends by asking the AI to test its own work.
const LOOP = 'Work in this order:\n1. If anything important is missing, ask me up to 3 short questions and wait.\n2. Write the answer.\n3. Check it against my goal, facts, shape and limits. Fix what does not match.\n4. End with two lines: what I must check myself, and one small next step.';
export const reply = () => language === 'bn' ? '\n\nReply to me in simple Bangla. Keep product names, buttons and commands in English.' : '';

export const check = text => CHECKS.map(c => c.ok(text));
export function improve(text) {
  const passed = check(text), missing = CHECKS.filter((_, i) => !passed[i]).map(c => c.add);
  return [text.trim(), missing.join('\n'), LOOP].filter(Boolean).join('\n\n') + reply();
}
