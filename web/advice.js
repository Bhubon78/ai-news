// Explains a story from fixed rules: who it is for, why, what to do, the steps and a SWOT.
// It reads only the headline, summary and source. To cover a new subject, add one entry to USES.
const TOOLS = [
  {name: 'Claude', match: /\bclaude\b/i, where: 'In Claude, open Customize, then Connectors. Find the app and tap Connect.', guide: 'https://support.claude.com/en/articles/11176164', app: 'https://claude.ai'},
  {name: 'ChatGPT', match: /\b(chatgpt|openai|codex|gpt)\b/i, where: 'In ChatGPT, open Settings, then Plugins (some versions say Apps).', guide: 'https://help.openai.com/en/articles/11487775', app: 'https://chatgpt.com'},
  {name: 'Gemini', match: /\bgemini\b/i, where: 'In Gemini on the web, open Settings & help, then Connected Apps.', guide: 'https://support.google.com/gemini/answer/13695044', app: 'https://gemini.google.com'},
];
// The first match wins, so narrow subjects come before broad ones. "news" marks subjects with nothing to set up.
const USES = [
  {name: 'Phone and voice', match: /\b(phone calls?|voice|call cent(er|re)|speech|transcri\w+)\b/i, who: 'People who make many calls or prefer talking to typing', why: 'Calls and typing notes take time that a voice tool can cut.', can: ['Turn a recorded meeting into notes', 'Practise an interview out loud', 'Draft a call script before you ring'], prompt: 'Write a short, polite call script to rebook an appointment.', risk: 'Recording or calling people can need their permission.'},
  {name: 'Email and calendar', match: /\b(e?mails?|gmail|outlook|inbox|calendar|meetings?)\b/i, who: 'Anyone with a busy inbox or timetable', why: 'Sorting email is a daily job that repeats.', can: ['Summarise unread email', 'Draft replies you check first', 'Find free time for study or work'], prompt: 'List my unread emails that need a reply. Do not send anything.', risk: 'Your inbox holds private messages and password resets.'},
  {name: 'To-do and notes', match: /\b(to-?do|tasks?|notes?|notion|reminders?|project management|asana|clickup|linear)\b/i, who: 'Students and workers who juggle deadlines', why: 'Plans fail when tasks are spread over many places.', can: ['Turn messy notes into a task list', 'Break coursework into small steps', 'Plan the week around shifts'], prompt: 'Turn these notes into tasks with a deadline for each one.', risk: 'A wrong date from the AI could make you miss a deadline.'},
  {name: 'Video and images', match: /\b(videos?|images?|photos?|designers?|canva|figma|animat\w+|flux|sora|muse)\b/i, who: 'Creators, designers and small shops', why: 'Good visuals usually need time or a paid designer.', can: ['Make a first draft of a post or poster', 'Test several styles quickly', 'Prepare visuals for a portfolio'], prompt: 'Give me three layout ideas for a one-page event poster.', risk: 'Check copyright and never copy a real person or brand.'},
  {name: 'Marketing and sales', match: /\b(marketing|sales|seo|ads?|advert\w*|campaigns?|customers?|e-?commerce|shopify|social media|threads|instagram)\b/i, who: 'Freelancers, creators and small businesses', why: 'Finding customers takes steady work every week.', can: ['Draft a week of posts', 'Compare what your competitors offer', 'Write a clearer product description'], prompt: 'Write three short posts for a local tutoring service. Keep claims honest.', risk: 'Automatic posts can look like spam and harm trust.'},
  {name: 'Finance', match: /\b(financ\w*|accounting|invoices?|bank\w*|budget\w*|spreadsheets?|excel|erp)\b/i, who: 'People who handle budgets, invoices or reports', why: 'Copying numbers by hand is slow and easy to get wrong.', can: ['Explain a formula', 'Group spending into types', 'Draft a simple monthly summary'], prompt: 'Explain this spreadsheet formula in simple words, then test it with sample numbers.', risk: 'Never share bank logins, and check every number yourself.'},
  {name: 'Study', match: /\b(students?|learn(ing)? (path|course|guide)|courses?|certifications?|education|teach\w*|universit\w*|homework)\b/i, who: 'Students and people changing career', why: 'It can show which skill is worth your study time.', can: ['Compare free courses', 'Make practice questions', 'Add a finished certificate to LinkedIn'], prompt: 'Quiz me with five questions on this topic, one at a time.', risk: 'Check your university rules before using AI in coursework.'},
  {name: 'Security', match: /\b(security|vulnerab\w*|cyber\w*|hack\w*|malware|privacy|tokens?|sign in|oauth|guardrails?|safeguards?)\b/i, who: 'Anyone who connects accounts, and developers', why: 'One weak connection can expose private data.', can: ['Review which apps are connected', 'Turn on two-step sign-in', 'Remove access you do not use'], prompt: 'Give me a checklist to review the apps connected to my account.', risk: 'Fake warnings and \u201cfix\u201d links are a common trick.'},
  {name: 'Coding', match: /\b(cod(e|ing|ex)|developers?|github|copilot|sdk|api|jetbrains|vs ?code|ide|repos?|programming|deploy\w*|workers|debug\w*|open[- ]source|llm|ship)\b/i, who: 'Software students and developers', why: 'It can cut time on setup, tests and finding bugs.', can: ['Explain code you did not write', 'Write tests for a small function', 'Build a small project for your portfolio'], prompt: 'Explain what this function does, then suggest one test for it.', risk: 'AI code can contain bugs or leaks, so read it before you run it.'},
  {name: 'Data and research', match: /\b(data|analytics|database|warehouse|research\w*|search|reports?|study finds)\b/i, who: 'Students, analysts and curious readers', why: 'It can help you find and understand facts faster.', can: ['Summarise a long report', 'List questions to check', 'Turn a table into plain words'], prompt: 'Summarise this report in five points and say what it does not prove.', risk: 'AI can invent facts or sources, so open the original.'},
  {name: 'Business and law', news: true, match: /\b(trump|bill|law\w*|regulat\w*|governments?|court|sues?|funding|raises|acqui\w+|valuation|billion|founders?|startups?|ceo|export|elections?|jobs?|workers?)\b/i, who: 'People who follow AI companies, jobs and rules', why: 'Rules and money decide which tools stay available.', can: ['Follow a company you may apply to', 'Prepare a point for an interview', 'Check whether a tool you use could change'], prompt: 'Explain this story in simple words, with both sides.', risk: 'Early reports about companies and laws often change.'},
  {name: 'New AI models', match: /\b(models?(?! context)|gpt-?\d|opus|sonnet|haiku|gemini \d|llama|qwen|mistral|grok|benchmark\w*|chatbots?)\b/i, who: 'People who choose between AI apps', why: 'A newer model may do your task better or for less.', can: ['Run the same task in two apps', 'Check the free limits', 'Pick the cheapest one that works'], prompt: 'Answer this question I already know the answer to, and show your reasoning.', risk: 'Test scores from the maker may not match your real work.'},
  {name: 'Automation', match: /\b(automat\w*|workflows?|agents?|mcp|connectors?|plugins?|integrations?|zapier|n8n)\b/i, who: 'People who repeat the same computer task every week', why: 'A connected AI can do the copying between apps for you.', can: ['Move information between two apps', 'Get a weekly summary', 'Start a task from a form or message'], prompt: 'Show me the three newest items you can see in this app. Do not change anything.', risk: 'An automatic action can repeat a mistake many times.'},
];
const OTHER = {name: 'General AI', news: true, who: 'Anyone who wants to stay up to date with AI', why: 'It helps you know what is changing.', can: ['Read the main point', 'Decide whether it affects a tool you use', 'Save it for later'], prompt: 'Explain this story in simple words.', risk: 'Early reports can be wrong or change.'};
const PROBLEM = /\b(vulnerab\w*|flaws?|attacks?|breach\w*|malicious|hack\w*|fix|error|failed|cannot|not working|wrong|warns?|should never)\b/i;
// Reports and opinions about AI, which are not something to set up.
const REPORT = /\b(criticism|criticized|lured|fight|war|lawsuit|accus\w*|concerns?|faces|letters|partner\w*|partnership|teams across|safety cases|safeguards|fewer steps|santa|opinion|apocalypse|fake|scandal|scams?|death|killed|police)\b/i;
// "How GoDaddy uses..." and "OpenAI and NORAD..." are company stories.
const CUSTOMER = /^how (?!to\b)[\w.-]+ (brings?|uses?|built|builds?|puts?)\b|^(openai|google|anthropic|microsoft) and \w+/i;
const NEW = /\b(introducing|introduces|launch\w*|new|now|adds?|gets?|lets you|how to|try|brings?|releases?|update[sd]?)\b/i;
const EARLY = /\b(beta|preview|testing|early access|waitlist|coming soon)\b/i;
const FREE = /\b(free|open[- ]source)\b/i;

export function advise(story) {
  const text = `${story.title} ${story.summary}`;
  // The tool named first in the headline wins.
  const tool = TOOLS.map(t => ({t, at: text.search(t.match)})).filter(x => x.at >= 0).sort((a, b) => a.at - b.at)[0]?.t;
  const [, trust] = story.parts, sites = story.also.length + 1;
  const byTitle = USES.find(u => u.match.test(story.title));
  const usable = !REPORT.test(story.title) && !CUSTOMER.test(story.title) && !byTitle?.news && (story.topic === 'connectors' || NEW.test(story.title) && Boolean(tool && tool.match.test(story.title)) || story.topic === 'productivity' && NEW.test(story.title));
  const kind = story.topic === 'earning' ? 'earning' : PROBLEM.test(story.title) ? 'problem' : usable ? (story.topic === 'connectors' ? 'connectors' : 'productivity') : 'general';
  // A story is shown only if a known source wrote it or another site reports the same thing.
  const verified = trust >= 20 || sites > 1;
  // Summaries mention many subjects in passing, so they are used only when there is something to try.
  const use = byTitle ?? (usable ? USES.find(u => !u.news && u.match.test(story.summary)) : null) ?? OTHER;
  const ai = tool?.name ?? 'your AI app';

  const verdict = {
    earning: ['Be careful', 'Money claims are unproven. Test small and pay nothing upfront.'],
    problem: ['Check first', 'This looks like a problem or a risk. See whether it affects you.'],
    general: ['Good to know', 'Background news. There may be nothing to set up.'],
  }[kind] ?? (story.page?.us_only ? ['Check country', 'The page suggests it may work only in the US. The prompt checks this for your country first.'] : verified ? ['Worth trying', 'It passed the source check and gives you something to try. The prompt checks price and country.'] : ['Check first', 'It is on a topic you follow, but the source is not rated.']);

  const overview = kind === 'earning'
    ? {who: 'People looking for extra income who can afford to test slowly', why: 'It may give you an idea, but only proof and real customers make it worth your time.', can: ['Learn what people really pay for', 'Offer one small, honest service', 'Build a sample you can show']}
    : {who: use.who, why: use.why, can: use.can};

  const open = tool && [`Open ${tool.name}`, tool.app], guide = tool && [`${tool.name} setup guide`, tool.guide];
  const read = {title: 'Read the story', text: 'Find out what is new, who made it and what it costs.', why: 'Headlines leave out limits and prices.', link: [`Open ${story.source}`, story.link]};
  const steps = {
    connectors: [read,
      {title: `Find it in ${ai}`, text: tool?.where ?? 'Open its settings and look for Connectors, Plugins or Apps.', why: 'If it is not listed there, it may not be available to you yet.', link: guide},
      {title: 'Connect one account', text: 'Sign in only on the real site. Choose read-only access if it is offered.', why: use.risk},
      {title: 'Try one small task', text: `Copy this: \u201c${use.prompt}\u201d`, why: 'A small test shows whether it works before you rely on it.', link: open},
      {title: 'Keep it or remove it', text: 'Keep it if it saved you time this week. If not, disconnect it on the same settings page.', why: 'Every unused connection is an extra risk.'}],
    productivity: [read,
      {title: 'Pick one real task', text: `Example: ${use.can[0].toLowerCase()}.`, why: 'You can only judge a tool on work you really do.'},
      {title: 'Time the normal way', text: 'Do it once as usual and write down the minutes.', why: 'Without this, you cannot tell whether the tool is faster.'},
      {title: `Do it again with ${ai}`, text: `Start with this: \u201c${use.prompt}\u201d`, why: use.risk, link: open},
      {title: 'Compare and decide', text: 'Count the time you spent checking too. Keep it only if it was faster.', why: 'Fixing bad results can cost more time than you save.'}],
    earning: [{...read, text: 'Find out who pays you, how much, and what proof is shown.', why: 'If nobody clearly pays, there is no income.'},
      {title: 'Write down every cost', text: 'Include tools, fees, tax and your own hours.', why: 'Many ideas earn money but still lose it overall.'},
      {title: 'Look for warning signs', text: 'Stop if it asks for money upfront, promises an income or rushes you.', why: 'These are common signs of a scam.'},
      {title: 'Offer one small service', text: 'Example: tidy one spreadsheet for one person at a fixed price.', why: 'One paying customer proves more than any article.'},
      {title: 'Work out your hourly pay', text: 'Money received, minus costs, divided by hours.', why: 'It lets you compare the idea with a normal job.'}],
    problem: [{...read, text: 'Find out which product and version it is about.', why: 'Many problems affect only some users.'},
      {title: 'Check whether you use it', text: 'If you do not, you can stop here.', why: 'It saves you time and worry.'},
      {title: 'Protect your account', text: `Update the app. If the story is about a connection, disconnect it in ${ai} until it is fixed.`, why: use.risk, link: guide},
      {title: 'Test again', text: 'When the maker says it is fixed, reconnect and try one small task.', why: 'It confirms the fix works for you.'}],
    general: [read,
      {title: 'Ask one question', text: 'Does this change a tool I use, or a skill I want?', why: 'Most news needs no action.'},
      {title: 'Act or move on', text: `If yes, one idea is: ${use.can[0].toLowerCase()}. If no, you are done.`, why: 'It keeps your time for real work.'}],
  }[kind].map(({link, ...step}) => link ? {...step, link} : step);

  const swot = {
    strengths: [
      trust === 30 ? `Comes straight from ${story.source}.` : trust === 20 && `${story.source} is a known tech news site.`,
      sites > 1 && `${sites} sites have a similar story.`,
      FREE.test(text) && 'The story mentions something free or open source. Check the details.',
      kind === 'earning' ? 'Could give you an idea to test cheaply.' : kind === 'problem' ? 'Knowing early gives you time to act.' : overview.why,
    ],
    weaknesses: [
      trust === 5 && 'The source is not rated, so check who wrote it.',
      trust === 30 && 'A company is describing its own product, so expect the positive side.',
      sites === 1 && 'No other site in the app has a similar story yet.',
      EARLY.test(text) && 'It may be an early version, so it could be unfinished or change.',
      {connectors: 'It may need a paid plan, or not be available in your country.', productivity: 'Learning and checking it also takes time.', earning: 'The app cannot see any proof of real income.', problem: 'The headline may not show who is affected.', general: 'There may be nothing to use today.'}[kind],
    ],
    opportunities: kind === 'problem' ? ['Remove connections you no longer use.', 'Learn a safety check you can use again.'] : overview.can.slice(1).map(idea => idea + '.'),
    threats: [
      kind === 'earning' ? 'It could be a scam, or an advert for a course.' : use.risk,
      {connectors: 'The maker can change the price or remove the feature.', productivity: 'AI can make mistakes that sound right.', earning: 'You could lose money and time, and income may be taxed.', problem: 'Your data could be at risk if you ignore it.', general: 'Following every story takes time from doing the work.'}[kind],
    ],
  };
  for (const key in swot) swot[key] = swot[key].filter(Boolean);
  const checks = [
    trust === 30 ? `${story.source} is an official source.` : trust === 20 ? `${story.source} is an established publisher.` : `${story.source} is not a rated source.`,
    sites > 1 ? `Also reported by ${story.also.join(', ')}.` : 'No other site in the app reports it yet, so the prompt asks Claude to find a second source.',
    ...(story.page?.opened ? ['The page opened when the app checked it.'] : []),
  ];
  return {kind, verified, checks, task: use.prompt, use: use.name, verdict, overview, steps, swot};
}
