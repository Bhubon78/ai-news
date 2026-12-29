// Builds the verdict, steps and SWOT for a story from fixed rules. It reads only the headline and summary.
const TOOLS = [
  {name: 'Claude', match: /\bclaude\b/i, where: 'In Claude, open Customize, then Connectors, and tap +.', guide: 'https://support.claude.com/en/articles/11176164', app: 'https://claude.ai'},
  {name: 'ChatGPT', match: /\b(chatgpt|openai|codex|gpt)\b/i, where: 'In ChatGPT, open Settings, then Plugins (some versions say Apps).', guide: 'https://help.openai.com/en/articles/11487775', app: 'https://chatgpt.com'},
  {name: 'Gemini', match: /\bgemini\b/i, where: 'In Gemini on the web, open Settings & help, then Connected Apps.', guide: 'https://support.google.com/gemini/answer/13695044', app: 'https://gemini.google.com'},
];
const PROBLEM = /\b(vulnerab\w*|security|flaws?|attacks?|breach\w*|risks?|malicious|hack\w*|fix|error|failed|cannot|not working|wrong|warns?|should never)\b/i;
const EARLY = /\b(beta|preview|testing|early access|waitlist|coming soon)\b/i;
const FREE = /\b(free|open[- ]source)\b/i;

export function advise(story) {
  const text = `${story.title} ${story.summary}`;
  // The tool named first in the headline wins.
  const tool = TOOLS.map(t => ({t, at: text.search(t.match)})).filter(x => x.at >= 0).sort((a, b) => a.at - b.at)[0]?.t;
  const [, trust] = story.parts, sites = story.also.length + 1;
  const kind = story.topic === 'earning' ? 'earning' : PROBLEM.test(story.title) ? 'problem' : story.topic;
  const ai = tool?.name ?? 'your AI app';

  const verdict = {
    earning: ['Be careful', 'Money claims are unproven. Test small and pay nothing upfront.'],
    problem: ['Check first', 'This looks like a problem or a risk. See whether it affects you.'],
    general: ['Good to know', 'Background news. There may be nothing to set up.'],
  }[kind] ?? (trust >= 20 ? ['Worth trying', 'It is on a topic you follow, from a source that is known.'] : ['Check first', 'It is on a topic you follow, but the source is not rated.']);

  const read = {title: 'Read the story', text: 'Find out what is new, who made it and what it costs.', link: [`Open ${story.source}`, story.link]};
  const steps = {
    connectors: [read,
      {title: `Find it in ${ai}`, text: tool?.where ?? 'Open its settings and look for Connectors, Plugins or Apps.', link: tool && [`${tool.name} setup guide`, tool.guide]},
      {title: 'Connect one account', text: 'Sign in only on the real site. Choose read-only access if it is offered.'},
      {title: 'Try one small task', text: 'Copy this: \u201cShow me the three most recent items you can see in this app. Do not change anything.\u201d', link: tool && [`Open ${tool.name}`, tool.app]},
      {title: 'Keep it or remove it', text: 'Keep it if it saved you time this week. If not, disconnect it in the same settings page.'}],
    productivity: [read,
      {title: 'Pick one real task', text: 'Choose something you do every week. Example: turning lecture notes into a revision list.'},
      {title: 'Time the normal way', text: 'Do it once as usual and write down the minutes.'},
      {title: `Do it again with ${ai}`, text: 'Use a sample with nothing private in it, and check the result for mistakes.', link: tool && [`Open ${tool.name}`, tool.app]},
      {title: 'Compare and decide', text: 'Keep it only if it was faster, including the time you spent checking.'}],
    earning: [{...read, text: 'Find out who pays you, how much, and what proof is shown.'},
      {title: 'Write down every cost', text: 'Include tools, fees, tax and your own hours.'},
      {title: 'Look for warning signs', text: 'Stop if it asks for money upfront, promises an income or rushes you.'},
      {title: 'Offer one small service', text: 'Example: tidy one spreadsheet for one person at a fixed price.'},
      {title: 'Work out your hourly pay', text: 'Money received, minus costs, divided by hours. Continue only if you are happy with it.'}],
    problem: [{...read, text: 'Find out which product and version it is about.'},
      {title: 'Check whether you use it', text: 'If you do not, you can stop here.'},
      {title: 'Protect your account', text: `Update the app. If the story is about a connection, disconnect it in ${ai} until it is fixed.`, link: tool && [`${tool.name} setup guide`, tool.guide]},
      {title: 'Test again', text: 'When the maker says it is fixed, reconnect and try one small task.'}],
    general: [read,
      {title: 'Ask one question', text: 'Does this change a tool I already use, or one I want to use?'},
      {title: 'Act or move on', text: 'If yes, try the change once. If no, you are done.'}],
  }[kind].map(({link, ...step}) => link ? {...step, link} : step);

  const swot = {
    strengths: [
      trust === 30 ? `Comes straight from ${story.source}.` : trust === 20 && `${story.source} is a known tech news site.`,
      sites > 1 && `${sites} sites have a similar story.`,
      FREE.test(text) && 'The story mentions something free or open source. Check the details.',
      {connectors: `Could let ${ai} work with your other apps, so you copy and paste less.`, productivity: 'Could make a regular task faster.', earning: 'Could give you an idea to test cheaply.', problem: 'Knowing early gives you time to act.', general: 'Keeps you up to date in a few minutes.'}[kind],
    ],
    weaknesses: [
      trust === 5 && 'The source is not rated, so check who wrote it.',
      trust === 30 && 'A company is describing its own product, so expect the positive side.',
      sites === 1 && 'No other site in the app has a similar story yet.',
      EARLY.test(text) && 'It may be an early version, so it could be unfinished or change.',
      {connectors: 'It may need a paid plan, or not be available in your country.', productivity: 'Learning and checking it also takes time.', earning: 'The app cannot see any proof of real income.', problem: 'The headline may not show who is affected.', general: 'There may be nothing to use today.'}[kind],
    ],
    opportunities: {
      connectors: ['Automate one weekly job, such as finding files or summarising email.', 'Show a working setup in your portfolio.'],
      productivity: ['Use the time you save for study or paid work.', 'Turn a good result into a workflow you can repeat.'],
      earning: ['Learn what people pay for by helping one customer.', 'Build a sample of work you can show.'],
      problem: ['Remove connections you no longer use.', 'Learn a safety check you can use again.'],
      general: ['Spot a tool or skill to learn next.', 'Use it as a talking point in an interview.'],
    }[kind],
    threats: {
      connectors: ['A connected app can see private data, so give it the least access.', 'The maker can change the price or remove the feature.'],
      productivity: ['AI can make mistakes that sound right.', 'Private or work data could be shared by accident.'],
      earning: ['It could be a scam, or an advert for a course.', 'You could lose money and time, and income may be taxed.'],
      problem: ['Your data could be at risk if you ignore it.', 'A fake \u201cfix\u201d link could steal your password.'],
      general: ['Early reports can be wrong or change.', 'Following every story takes time from doing the work.'],
    }[kind],
  };
  for (const key in swot) swot[key] = swot[key].filter(Boolean);
  return {verdict, steps, swot};
}
