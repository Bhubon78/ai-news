// The Learn page: three groups of short lessons that work with any AI app. Plan facts were checked on the official help pages in December 2026.
// "setup" names the list of official places to show with the lesson.
export const SETUP = {
  apps: [
    ['Claude', 'Open Plugins (older versions say Customize), find the app and tap Connect.', 'https://support.claude.com/en/articles/11176164'],
    ['ChatGPT', 'Open Settings, then Plugins (some versions say Apps).', 'https://help.openai.com/en/articles/11487775'],
    ['Gemini', 'On the web, open Settings & help, then Connected Apps.', 'https://support.google.com/gemini/answer/13695044'],
  ],
  skills: [
    ['Claude', 'Turn on code execution in Settings, then find Skills in Plugins or Customize.', 'https://support.claude.com/en/articles/12512180'],
    ['ChatGPT', 'Open Skills, choose Add, then Create with editor. Not every account has it yet.', 'https://help.openai.com/en/articles/20001066'],
    ['Gemini', 'Open the Skills page at gemini.google.com. You must be 18 or older.', 'https://support.google.com/gemini/answer/17094296'],
  ],
};
export const TRACKS = [
  {id: 'both', name: 'For everyone', about: 'Never used AI? Start here. It works with any AI app, free or paid.', lessons: [
    {id: 'first', name: 'Have your first chat', art: 'General AI', what: 'An AI app is a program you talk to by typing. It writes, explains and plans, but it does not know if it is right.', why: 'One small win shows you what it can do before you trust it with real work.',
      steps: [['Open one free AI app', 'Use Claude, ChatGPT or Gemini. Sign in on the real site only.'], ['Paste the practice prompt', 'Open the Prompt tab here, copy it and send it.'], ['Ask for a change', 'Say what you did not like. Example: shorter, and in simple words.'], ['Write down one use', 'Choose one job from your own week that it could help with.']],
      swot: ['It answers in seconds and never gets tired of questions.', 'It can sound sure and still be wrong.', 'You can learn almost any basic skill with it.', 'Private facts you type may be stored. Never share passwords.'],
      prompt: 'I have never used AI before. Ask me one question about my work or my day. Then show me one small job you can do for me in the next five minutes. Use short sentences and no technical words.'},
    {id: 'prompt', name: 'Write a prompt that works', art: 'Coding', what: 'A prompt is your message to the AI. A good one says five things: goal, who it is for, facts, shape and limits.', why: 'A clear prompt saves you from fixing a weak answer many times.',
      steps: [['Write it as you would say it', 'Do not worry about perfect words. One or two sentences are enough.'], ['Run the prompt check', 'Use the check on the Learn page. It shows which of the five points is missing.'], ['Fill in the blanks', 'Replace each [bracket] with your own facts, then copy the better prompt.'], ['Test, check, fix', 'Read the answer. Change one thing in the prompt, send it again and keep the better one.']],
      swot: ['It works in every AI app and costs nothing.', 'A good prompt still cannot promise a right answer.', 'Your best prompts can be used again for each client.', 'Copied prompts without your own facts give the same answer as everyone else.'],
      prompt: 'Teach me to write better prompts. Give me one weak prompt about a small shop. Ask me to improve it. Then score my version on goal, reader, facts, shape and limits, and show me what to add.'},
    {id: 'verify', name: 'Check every answer', art: 'Security', what: 'AI can invent facts, prices, links and quotes. Checking is part of the work.', why: 'A client pays for work that is right. One wrong fact can lose them.',
      steps: [['Mark what can be wrong', 'Names, numbers, dates, prices, laws and links come first.'], ['Open the source', 'Ask for a link, then open it yourself. A link can be invented too.'], ['Look in a second place', 'Use an official page or another known site.'], ['Read it as the client', 'Ask: is it true, is it clear, and may I use it?']],
      swot: ['It protects your name and your client.', 'It takes time, so count it in your price.', 'Careful work is a reason to choose you.', 'Money, health and law need a qualified person, not only AI.'],
      prompt: 'Check the text below. List every fact, number, name and link that could be wrong. For each one, say how I can check it and where. Do not say something is right unless you can show a source. Text: [paste text]'},
  ]},
  {id: 'free', name: 'Free AI', about: 'For a free account. No bank card needed.', lessons: [
    {id: 'limits', name: 'Get more from a free plan', art: 'To-do and notes', what: 'A free plan has a limit on how much you can use in a day or a few hours.', why: 'With a little planning, the free limit is enough to learn and to make your first samples.',
      steps: [['Choose one main app', 'Learn one well. Keep a second free app for days when you reach the limit.'], ['Put one job in one message', 'Send the goal, facts and limits together, not in ten small messages.'], ['Start a new chat for a new job', 'Long chats use more of your limit and mix things up.'], ['Save good answers yourself', 'Keep your best prompts and results in your notes app.']],
      swot: ['You can learn and test for no money.', 'You may have to wait when you reach the limit.', 'You can build samples before you spend anything.', 'Limits and features can change at any time.'],
      prompt: 'I use a free AI plan with a daily limit. My three main jobs this week are: [list them]. Put them in the best order, join what can be done in one message, and write that message for me.'},
    {id: 'connect', name: 'Connect your first app', art: 'Automation', setup: 'apps', what: 'A connector lets the AI read or use one of your apps, such as email or a calendar.', why: 'You stop copying and pasting. The AI works with your real information.',
      steps: [['Choose one app', 'Start with a calendar or notes, not your whole inbox.'], ['Connect it', 'Follow the official place for your AI in the Set-up tab.'], ['Allow as little as possible', 'Choose read only if you can. Sign in on the real site only.'], ['Test it, then keep or remove it', 'Send the practice prompt. If it does not save time this week, disconnect it.']],
      swot: ['It saves copying between apps.', 'Not every app or country has it.', 'A connected calendar and email can run a small service.', 'It can see private data, so check each permission.'],
      prompt: 'Use my connected calendar. If it is not connected, stop and tell me how to connect it. Show my next 7 days as a short list and suggest two free hours for learning. Do not create or change anything.'},
    {id: 'skill', name: 'Save a skill', art: 'New AI models', setup: 'skills', what: 'A skill is a saved set of instructions. The AI follows it each time, so you do not explain again.', why: 'The same job is done the same way for each client, in less time.',
      steps: [['Choose a job you repeat', 'Example: a caption for a cafe photo.'], ['Write the steps and one good example', 'Use the practice prompt to turn them into clear instructions.'], ['Save it as a skill', 'Follow the Set-up tab. No skills in your app? Save the text in your notes and paste it.'], ['Test it three times', 'Use three different examples. Fix the instructions, not only the answer.']],
      swot: ['It gives the same quality each time.', 'It needs a good example to copy.', 'A tested skill lets you serve more clients.', 'Skills from strangers can hide bad instructions, so read them first.'],
      prompt: 'Help me turn a job I repeat into a reusable skill. Ask me what the job is, what I give you, what a good result looks like and what must never happen. Then write a name, a one-line description, numbered steps, one example and a final check.'},
  ]},
  {id: 'paid', name: 'Paid AI', about: 'For a paid plan, or if you are thinking about paying.', lessons: [
    {id: 'worth', name: 'Decide if paying is worth it', art: 'Finance', what: 'A paid plan gives more use and often stronger models. It does not bring clients by itself.', why: 'It should save or earn more than it costs. If not, stay on the free plan.',
      steps: [['Use the free plan for two weeks', 'Write down each time a limit stopped real work.'], ['Do the sum', 'Hours saved in a month, times your hourly pay. Compare it with the price.'], ['Pay for one month only', 'Do not take a yearly plan first. Put the renewal date in your calendar.'], ['Decide on the date', 'Keep it only if the sum is still positive.']],
      swot: ['You can do longer work without waiting.', 'It is a cost every month, even with no client.', 'It can pay for itself with one regular client.', 'It is easy to pay for tools you do not use.'],
      prompt: 'Help me decide if a paid AI plan is worth it. Ask me what I use AI for, how many hours it saves in a month, what my hour is worth and what the plan costs. Show the sum. If the answer is no, say so clearly.'},
    {id: 'model', name: 'Choose the right model', art: 'Data and research', models: true, what: 'Most paid apps let you choose between a fast model and a stronger one.', why: 'The strongest model uses your limit faster. Many jobs do not need it.',
      steps: [['Start with the everyday model', 'It is enough for email, plans and captions.'], ['Move up only for hard work', 'Use the strongest one for code, research or a long document.'], ['Run the same prompt twice', 'Compare both answers. If you see no difference, use the cheaper one.'], ['Write down what worked', 'Keep a short list: which job, which model.']],
      swot: ['You get better answers for hard jobs.', 'Names and choices change often.', 'You can take on harder work, such as code or research.', 'A stronger model can still be wrong.'],
      prompt: 'I will describe a job. Tell me if a fast, everyday or strongest AI model is enough, and why in one line. Then write a small test I can run on two models to compare them. The job: [describe it]'},
    {id: 'system', name: 'Build a weekly work system', art: 'Business and law', setup: 'apps', what: 'Put one client in one project: the facts, a skill for the job and a connected app.', why: 'You spend your time on checking and clients, not on starting again.',
      steps: [['Make one project for each client', 'Add their facts, style and limits. Leave out passwords and private data.'], ['Add your skill', 'Use the skill you tested in the Free AI lessons.'], ['Connect one app', 'Example: the calendar with their post dates.'], ['Keep a person in charge', 'Let the AI draft. You check, and the client says yes before anything is published.']],
      swot: ['It saves set-up time every week.', 'It takes a few hours to build.', 'It lets one person serve several clients.', 'An automatic step can repeat one mistake many times.'],
      prompt: 'Design a simple weekly work system for one client. Ask me about the client, the job and my apps. Then give me: what goes in the project, the skill I need, the one app to connect, a weekly checklist and the points where I must check the work myself.'},
  ]},
];
export const LEVELS = [
  {name: 'Fast model', use: 'Quick, simple jobs', example: 'Explain a story, tidy a note'},
  {name: 'Everyday model', use: 'Everyday work', example: 'Email, plans, captions, connectors'},
  {name: 'Strongest model', use: 'Hard work', example: 'Code, research, checking a claim'},
];
