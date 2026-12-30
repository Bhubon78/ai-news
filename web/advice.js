import {t} from './text.js';
import {pathFor} from './earn.js';

// Explains a story from fixed rules: who it is for, why, what to do, the steps and a SWOT.
// Words between t`...` are translated in bn.js.
// It reads only the headline, summary and source. To cover a new subject, add one entry to USES.
const TOOLS = [
  {name: 'Claude', match: /\bclaude\b/i, where: 'In Claude, open Plugins (older versions say Customize). Find the app and tap Connect.', guide: 'https://support.claude.com/en/articles/11176164', app: 'https://claude.ai'},
  {name: 'ChatGPT', match: /\b(chatgpt|openai|codex|gpt)\b/i, where: 'In ChatGPT, open Settings, then Plugins (some versions say Apps).', guide: 'https://help.openai.com/en/articles/11487775', app: 'https://chatgpt.com'},
  {name: 'Gemini', match: /\bgemini\b/i, where: 'In Gemini on the web, open Settings & help, then Connected Apps.', guide: 'https://support.google.com/gemini/answer/13695044', app: 'https://gemini.google.com'},
];
// The first match wins, so narrow subjects come before broad ones. "news" marks subjects with nothing to set up.
const USES = [
  {name: 'Phone and voice', match: /\b(phone calls?|voice|call cent(er|re)|speech|dictat\w*|full-duplex|transcri\w+)\b/i, who: 'People who make many calls or prefer talking to typing', why: 'Calls and typing notes take time that a voice tool can cut.', can: ['Turn a client call into notes', 'Practise a sales call out loud', 'Draft a call script before you ring'], prompt: 'Write a short, polite call script to rebook a client meeting.', risk: 'Recording or calling people can need their permission.'},
  {name: 'Email and calendar', match: /\b(e?mails?|gmail|outlook|inbox|calendar|meetings?)\b/i, who: 'Anyone with a busy inbox or timetable', why: 'Sorting email is a daily job that repeats.', can: ['Summarise unread email', 'Draft replies you check first', 'Find a free time for a client meeting'], prompt: 'List my unread emails that need a reply. Do not send anything.', risk: 'Your inbox holds private messages and password resets.'},
  {name: 'To-do and notes', match: /\b(to-?do|tasks?|notes?|notion|reminders?|project management|asana|clickup|linear)\b/i, who: 'Freelancers and small teams with many deadlines', why: 'Plans fail when tasks are spread over many places.', can: ['Turn messy notes into a task list', 'Break a client project into small steps', 'Plan the week around deadlines'], prompt: 'Turn these notes into tasks with a deadline for each one.', risk: 'A wrong date from the AI could make you miss a deadline.'},
  {name: 'Video and images', match: /\b(videos?|images?|photos?|designers?|canva|figma|animat\w+|flux|sora|muse)\b/i, who: 'Creators, designers and small shops', why: 'Good visuals usually need time or a paid designer.', can: ['Make a first draft of a post or poster', 'Show a client several styles quickly', 'Prepare visuals for your portfolio'], prompt: 'Give me three layout ideas for a one-page poster for a small shop.', risk: 'Check copyright and never copy a real person or brand.'},
  {name: 'Marketing and sales', match: /\b(marketing|sales|seo|ads?|advert\w*|campaigns?|customers?|e-?commerce|shopify|social media|threads|instagram)\b/i, who: 'Freelancers, creators and small businesses', why: 'Finding customers takes steady work every week.', can: ['Draft a week of posts', 'Compare what your competitors offer', 'Write a clearer product description'], prompt: 'Write three short posts for a small local business. Keep claims honest.', risk: 'Automatic posts can look like spam and harm trust.'},
  {name: 'Finance', match: /\b(accounting|bookkeeping|invoices?|expenses|budget(s|ing)|spreadsheets?|excel|google sheets)\b/i, who: 'People who handle budgets, invoices or reports', why: 'Copying numbers by hand is slow and easy to get wrong.', can: ['Chase a late invoice politely', 'Group spending into types', 'Draft a simple monthly summary'], prompt: 'Explain this spreadsheet formula in simple words, then test it with sample numbers.', risk: 'Never share bank logins, and check every number yourself.'},
  {name: 'Study', match: /\b(students?|learn(ing)? (path|course|guide)|courses?|certifications?|education|teach\w*|universit\w*|homework)\b/i, who: 'People learning a skill they can sell', why: 'It can show which skill is worth your study time.', can: ['Compare free courses', 'Make practice questions', 'Add a finished certificate to your profile'], prompt: 'Quiz me with five questions on this topic, one at a time.', risk: 'A certificate alone does not bring clients.'},
  {name: 'Security', match: /\b(security|vulnerab\w*|cyber\w*|hack\w*|malware|privacy|tokens?|sign in|oauth|guardrails?|safeguards?)\b/i, who: 'Anyone who connects accounts, and developers', why: 'One weak connection can expose private data.', can: ['Review which apps are connected', 'Turn on two-step sign-in', 'Remove access you do not use'], prompt: 'Give me a checklist to review the apps connected to my account.', risk: 'Fake warnings and \u201cfix\u201d links are a common trick.'},
  {name: 'Coding', match: /\b(cod(e|ing|ex)|developers?|github|copilot|sdk|api|jetbrains|vs ?code|ide|repos?|programming|deploy\w*|workers|debug\w*|open[- ]source|llm|ship)\b/i, who: 'Developers and freelancers who build websites or apps', why: 'It can cut time on setup, tests and finding bugs.', can: ['Explain code you did not write', 'Write tests for a small function', 'Build a small demo for a client'], prompt: 'Explain what this function does, then suggest one test for it.', risk: 'AI code can contain bugs or leaks, so read it before you run it.'},
  {name: 'Data and research', match: /\b(data (analysis|search|tools?)|analytics|database|warehouse|research\w*|search|reports?|study finds)\b/i, who: 'Freelancers and owners who need facts before a decision', why: 'It can help you find and understand facts faster.', can: ['Summarise a long report', 'List questions to check', 'Turn a table into plain words'], prompt: 'Summarise this report in five points and say what it does not prove.', risk: 'AI can invent facts or sources, so open the original.'},
  {name: 'Business and law', news: true, match: /\b(trump|bill|law\w*|regulat\w*|governments?|court|sues?|funding|raises|acqui\w+|valuation|billion|founders?|startups?|ceo|export|elections?|jobs?|workers?)\b/i, who: 'People who follow AI companies, jobs and rules', why: 'Rules and money decide which tools stay available to you.', can: ['Check whether a tool you use could change', 'See if a new rule affects your business', 'Have a backup for a tool you depend on'], prompt: 'Explain this story in simple words, with both sides.', risk: 'Early reports about companies and laws often change.'},
  {name: 'Automation', match: /\b(automat\w*|workflows?|agents?|mcp|connectors?|plugins?|integrations?|zapier|n8n)\b/i, who: 'Small businesses that repeat the same task every week', why: 'A connected AI can do the copying between apps for you.', can: ['Move information between two apps', 'Get a weekly summary', 'Start a task from a form or message'], prompt: 'Show me the three newest items you can see in this app. Do not change anything.', risk: 'An automatic action can repeat a mistake many times.'},
  {name: 'New AI models', match: /\b(models?(?! context)|gpt-?\d|opus|sonnet|haiku|gemini \d|llama|qwen|mistral|grok|benchmark\w*|chatbots?)\b/i, who: 'People who choose between AI apps', why: 'A newer model may do your task better or for less.', can: ['Run the same task in two apps', 'Check the free limits', 'Pick the cheapest one that works'], prompt: 'Answer this question I already know the answer to, and show your reasoning.', risk: 'Test scores from the maker may not match your real work.'},
];
// For a new feature that fits no subject above, so nothing is claimed that the headline does not say.
const FEATURE = {name: 'General AI', who: 'People who already use this app, or want to try it', why: 'A new feature may save you time, but only a small test will show it.', can: ['Try it on one small task', 'Compare it with how you work now', 'Stop using it if it does not help'], prompt: 'Explain this feature in simple words, then help me try it on one small, harmless example.', risk: 'A new feature can have faults, so do not use private data in the first test.'};
const OTHER = {name: 'General AI', news: true, who: 'Anyone who wants to stay up to date with AI', why: 'It helps you know what is changing.', can: ['Read the main point', 'Decide whether it affects a tool you use', 'Save it for later'], prompt: 'Explain this story in simple words.', risk: 'Early reports can be wrong or change.'};
const PROBLEM = /\b(vulnerab\w*|flaws?|attacks?|breach\w*|malicious|hack\w*|fix|error|failed|cannot|not working|wrong|warns?|should never)\b/i;
// Reports and opinions about AI, which are not something to set up.
const REPORT = /\b(criticism|criticized|lured|fight|war|lawsuit|accus\w*|concerns?|faces|letters|partner\w*|partnership|teams across|safety cases|safeguards|fewer steps|santa|opinion|apocalypse|fake|scandal|scams?|death|killed|police)\b/i;
// "How GoDaddy uses..." and "OpenAI and NORAD..." are company stories.
const CUSTOMER = /^how (?!to\b)[\w.-]+ (brings?|uses?|built|builds?|puts?)\b|^(openai|google|anthropic|microsoft) and \w+/i;
// Explainers, developer parts and products for big companies are good to know, but a beginner cannot try them today.
const NOT_FOR_BEGINNERS = /\b(vs\.?|difference|risks?|sdk|tier \d|private preview|enterprise version|financial services|cyber\w*|developer explains)\b|^is .*\?/i;
const NEW = /\b(introducing|introduces|launch\w*|new|now|adds?|gets?|lets you|how to|try|brings?|releases?|update[sd]?)\b/i;
const EARLY = /\b(beta|preview|testing|early access|waitlist|coming soon)\b/i;
const FREE = /\b(free|open[- ]source)\b/i;

export function advise(story) {
  const text = `${story.title} ${story.summary}`;
  // The tool named first in the headline wins.
  const tool = TOOLS.map(t => ({t, at: text.search(t.match)})).filter(x => x.at >= 0).sort((a, b) => a.at - b.at)[0]?.t;
  const [, trust] = story.parts, sites = story.also.length + 1;
  const byTitle = USES.find(u => u.match.test(story.title));
  const usable = !REPORT.test(story.title) && !CUSTOMER.test(story.title) && !NOT_FOR_BEGINNERS.test(story.title) && !byTitle?.news && (story.topic === 'connectors' || NEW.test(story.title) && Boolean(tool && tool.match.test(story.title)) || story.topic === 'productivity' && NEW.test(story.title));
  const kind = story.topic === 'earning' ? 'earning' : PROBLEM.test(story.title) ? 'problem' : usable ? (story.topic === 'connectors' ? 'connectors' : 'productivity') : 'general';
  // A story is shown only if a known source wrote it or another site reports the same thing.
  const verified = trust >= 20 || sites > 1;
  const found = byTitle ?? (usable ? FEATURE : OTHER);
  const use = {...found, who: t(found.who), why: t(found.why), can: found.can.map(line => t(line)), risk: t(found.risk)};
  const ai = tool?.name ?? t`your AI app`;

  const verdict = {
    earning: [t`Be careful`, t`Money claims are unproven. Test small and pay nothing upfront.`],
    problem: [t`Check first`, t`This looks like a problem or a risk. See whether it affects you.`],
    general: [t`Good to know`, t`Background news. There may be nothing to set up.`],
  }[kind] ?? (story.page?.us_only ? [t`Check country`, t`The page suggests it may work only in the US. The prompt checks this for your country first.`] : verified ? [t`Worth trying`, t`It passed the source check and gives you something to try. The prompt checks price and country.`] : [t`Check first`, t`It is on a topic you follow, but the source is not rated.`]);

  const overview = kind === 'earning'
    ? {who: t`People looking for extra income who can afford to test slowly`, why: t`It may give you an idea, but only proof and real customers make it worth your time.`, can: [t`Learn what people really pay for`, t`Offer one small, honest service`, t`Build a sample you can show`]}
    : {who: use.who, why: use.why, can: use.can};

  const open = tool && [t`Open ${tool.name}`, tool.app], guide = tool && [t`${tool.name} setup guide`, tool.guide];
  const read = {title: t`Read the story`, text: t`Find out what is new, who made it and what it costs.`, why: t`Headlines leave out limits and prices.`, link: [t`Open ${story.source}`, story.link]};
  const steps = {
    connectors: [read,
      {title: t`Find it in ${ai}`, text: (tool && t(tool.where)) ?? t`Open its settings and look for Connectors, Plugins or Apps.`, why: t`If it is not listed there, it may not be available to you yet.`, link: guide},
      {title: t`Connect one account`, text: t`Sign in only on the real site. Choose read-only access if it is offered.`, why: use.risk},
      {title: t`Try one small task`, text: t`Copy this: \u201c${use.prompt}\u201d`, why: t`A small test shows whether it works before you rely on it.`, link: open},
      {title: t`Keep it or remove it`, text: t`Keep it if it saved you time this week. If not, disconnect it on the same settings page.`, why: t`Every unused connection is an extra risk.`}],
    productivity: [read,
      {title: t`Pick one real task`, text: t`Example: ${use.can[0].toLowerCase()}.`, why: t`You can only judge a tool on work you really do.`},
      {title: t`Time the normal way`, text: t`Do it once as usual and write down the minutes.`, why: t`Without this, you cannot tell whether the tool is faster.`},
      {title: t`Do it again with ${ai}`, text: t`Start with this: \u201c${use.prompt}\u201d`, why: use.risk, link: open},
      {title: t`Compare and decide`, text: t`Count the time you spent checking too. Keep it only if it was faster.`, why: t`Fixing bad results can cost more time than you save.`}],
    earning: [{...read, text: t`Find out who pays you, how much, and what proof is shown.`, why: t`If nobody clearly pays, there is no income.`},
      {title: t`Write down every cost`, text: t`Include tools, fees, tax and your own hours.`, why: t`Many ideas earn money but still lose it overall.`},
      {title: t`Look for warning signs`, text: t`Stop if it asks for money upfront, promises an income or rushes you.`, why: t`These are common signs of a scam.`},
      {title: t`Offer one small service`, text: t`Example: tidy one spreadsheet for one person at a fixed price.`, why: t`One paying customer proves more than any article.`},
      {title: t`Work out your hourly pay`, text: t`Money received, minus costs, divided by hours.`, why: t`It lets you compare the idea with a normal job.`}],
    problem: [{...read, text: t`Find out which product and version it is about.`, why: t`Many problems affect only some users.`},
      {title: t`Check whether you use it`, text: t`If you do not, you can stop here.`, why: t`It saves you time and worry.`},
      {title: t`Protect your account`, text: t`Update the app. If the story is about a connection, disconnect it in ${ai} until it is fixed.`, why: use.risk, link: guide},
      {title: t`Test again`, text: t`When the maker says it is fixed, reconnect and try one small task.`, why: t`It confirms the fix works for you.`}],
    general: [read,
      {title: t`Ask one question`, text: t`Does this change a tool I use, or a skill I want?`, why: t`Most news needs no action.`},
      {title: t`Act or move on`, text: t`If yes, one idea is: ${use.can[0].toLowerCase()}. If no, you are done.`, why: t`It keeps your time for real work.`}],
  }[kind].map(({link, ...step}) => link ? {...step, link} : step);

  const swot = {
    strengths: [
      trust === 30 ? t`Comes straight from ${story.source}.` : trust === 20 && t`${story.source} is a known tech news site.`,
      sites > 1 && t`${sites} sites have a similar story.`,
      FREE.test(text) && t`The story mentions something free or open source. Check the details.`,
      kind === 'earning' ? t`Could give you an idea to test cheaply.` : kind === 'problem' ? t`Knowing early gives you time to act.` : overview.why,
    ],
    weaknesses: [
      trust === 5 && t`The source is not rated, so check who wrote it.`,
      trust === 30 && t`A company is describing its own product, so expect the positive side.`,
      sites === 1 && t`No other site in the app has a similar story yet.`,
      EARLY.test(text) && t`It may be an early version, so it could be unfinished or change.`,
      {connectors: t`It may need a paid plan, or not be available in your country.`, productivity: t`Learning and checking it also takes time.`, earning: t`The app cannot see any proof of real income.`, problem: t`The headline may not show who is affected.`, general: t`There may be nothing to use today.`}[kind],
    ],
    opportunities: kind === 'problem' ? [t`Remove connections you no longer use.`, t`Learn a safety check you can use again.`] : overview.can.slice(1).map(idea => idea + t`.`),
    threats: [
      kind === 'earning' ? t`It could be a scam, or an advert for a course.` : use.risk,
      {connectors: t`The maker can change the price or remove the feature.`, productivity: t`AI can make mistakes that sound right.`, earning: t`You could lose money and time, and income may be taxed.`, problem: t`Your data could be at risk if you ignore it.`, general: t`Following every story takes time from doing the work.`}[kind],
    ],
  };
  for (const key in swot) swot[key] = swot[key].filter(Boolean);
  const checks = [
    trust === 30 ? t`${story.source} is an official source.` : trust === 20 ? t`${story.source} is an established publisher.` : t`${story.source} is not a rated source.`,
    sites > 1 ? t`Also reported by ${story.also.join(', ')}.` : t`No other site in the app reports it yet, so the prompt asks the AI to find a second source.`,
    ...(story.page?.opened ? [t`The page opened when the app checked it.`] : []),
  ];
  return {kind, verified, checks, path: usable ? pathFor(story.title) : undefined, task: use.prompt, use: use.name, verdict, overview, steps, swot};
}
