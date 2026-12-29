// Hard AI words with a short meaning, shown when a headline or summary uses one.
const WORDS = [
  ['MCP', /\bmcp\b/i, 'A standard way to connect an AI to other apps.'],
  ['Connector', /\bconnectors?\b/i, 'A link that lets an AI use one of your apps, such as email.'],
  ['Plugin', /\bplug-?ins?\b/i, 'A small add-on that gives an app a new ability.'],
  ['AI agent', /\bagents?\b|\bagentic\b/i, 'An AI that does several steps by itself, not only answers.'],
  ['Integration', /\bintegrations?\b/i, 'Two apps that are joined so they can share information.'],
  ['API', /\bapis?\b/i, 'A way for one program to talk to another.'],
  ['SDK', /\bsdks?\b/i, 'A set of tools for developers who build apps.'],
  ['CLI', /\bcli\b/i, 'Using a computer by typing commands.'],
  ['AI model', /\b(models?|llms?|gpt|opus|sonnet|haiku|gemini)\b/i, 'The brain behind an AI app. Newer or bigger ones often do harder work.'],
  ['Prompt', /\bprompts?\b/i, 'The message you type to an AI.'],
  ['Automation', /\bautomat\w+|\bworkflows?\b/i, 'Steps that run by themselves after you set them up.'],
  ['Open source', /\bopen[- ]source\b/i, 'Code that anyone can read, use and change under its licence.'],
  ['Beta or preview', /\b(beta|preview)\b/i, 'An early version that may have faults or change.'],
  ['Token', /\btokens?\b/i, 'A small piece of text. AI use is often counted or billed in tokens.'],
];
export default WORDS;
export const wordsIn = text => WORDS.filter(([, match]) => match.test(text)).slice(0, 4);
