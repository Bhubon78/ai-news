// The Earn guides: four kinds of work people already pay for. Every number needs a source, and no guide may promise an income.
// Demand figures come from this Upwork release, checked in December 2026.
export const SOURCE = 'https://investors.upwork.com/node/12681/pdf';

// "match" links a news story to a path by its headline. It is strict on purpose: a story about using an app is not a story about building one.
// The first match wins.
export const PATHS = [
  {id: 'shop', name: 'Sell online', match: /\b(shopify|e-?commerce|etsy|amazon sellers?|online (shops?|stores?)|sellers?|product descriptions?)\b/i,
    offer: 'Digital products such as templates, or help for shops that sell online', buyers: 'People who need a ready template, and small online sellers',
    demand: 'Upwork says work in online shop management grew 130% in its 2026 report.',
    cost: 'Marketplaces charge fees. Do not buy stock before someone has ordered.', risk: 'Do not copy brands or other sellers. You must handle refunds, and tax may apply.',
    plan: ['Example: small gift shops. Read 20 of their reviews and note what buyers ask for.', 'Make one useful template, or rewrite three product descriptions as a sample.', 'Check every fact, size and price. Make sure nothing is copied.'],
    prompts: ['I am a beginner. Help me choose one small digital product or service for online sellers. Compare three ideas by effort, cost and risk, and tell me how to check that people really want it.',
      'Help me make one simple template that solves a real problem for [type of customer]. Start with an outline, then fill it in with me.',
      'Check my product page for unclear words, missing facts, copied text and claims I cannot prove. Here it is: [paste text]']},
  {id: 'video', name: 'Make videos', match: /\b(videos|(video|image|photo) (edit\w*|generat\w*|maker|creat\w+|tools?|models?)|(edit|make|create|generate)s? (\w+ ){0,2}(videos?|images?|photos?)|canva|sora|animat\w+|subtitles?)\b/i,
    offer: 'Short videos and edits for shops, creators and small businesses', buyers: 'Local shops, restaurants, coaches and video creators',
    demand: 'Upwork says AI video work grew 329% in its 2026 report.',
    cost: 'A phone and a free video editor are enough to start. Paid AI video tools are optional.', risk: 'Music, faces and clips need permission. Many people offer this, so choose one type of client.',
    plan: ['Example: cafes near you. Watch 10 of their videos and note what is missing.', 'Make two 20-second videos for an imaginary cafe. Write the script with Claude and film on your phone.', 'Check the sound, the spelling on screen and the first three seconds. Check that you may use the music.'],
    prompts: ['I am a beginner. Teach me to make short videos for small businesses with a phone and free tools. Give me a 7-day practice plan with one small task a day.',
      'Write a 20-second video script for an imaginary cafe. Include a shot list I can film on my phone, the text on screen and a caption. Suggest one free editing app and tell me its limits.',
      'Review my video plan before I publish it. Check the first three seconds, the message, music rights and permission from people in it. Here is the plan: [paste text]']},
  {id: 'social', name: 'Run social media', match: /\b(social media|instagram|tiktok|threads|linkedin|youtube|marketing|seo|ads?|adverts?|campaigns?|posts?|content creat\w+)\b/i,
    offer: 'A month of posts, captions and replies for a small business', buyers: 'Shops, salons, gyms and trades with no time to post',
    demand: 'Upwork says social media strategy work grew 36% in its 2026 report.',
    cost: 'Free accounts and a free design app are enough to start. Scheduling tools may cost money.', risk: 'Never ask a client for a password. Use the page\u2019s own team access. Never buy followers or write fake reviews.',
    plan: ['Example: hair salons. Look at five pages and note how often they post.', 'Plan one week of posts for an imaginary salon, with captions and simple pictures.', 'Remove any claim you cannot prove. Read each caption out loud.'],
    prompts: ['I am a beginner. Teach me to run social media for one small local business. Give me a 7-day practice plan with one small task a day.',
      'Plan one week of social media posts for an imaginary hair salon. For each post give the idea, a short caption and a picture I can take on a phone. Do not invent reviews, prices or results.',
      'Check these captions for spelling, unclear words and claims I cannot prove. Rewrite only what needs it. Here they are: [paste text]']},
  {id: 'web', name: 'Build websites and apps', match: /\b(cod(e|ing|ex)|websites?|web apps?|(iphone|ipad|mobile|android) apps|app builders?|github|copilot|apis?|sdks?|cli|chatbots?)\b/i,
    offer: 'A simple website, booking page or small app', buyers: 'Small businesses with an old website, or none',
    demand: 'Upwork lists web design and mobile app development among its 10 most wanted coding skills for 2026.',
    cost: 'A first demo can be free. A real client needs a domain and hosting, which cost money.', risk: 'AI code can have security holes. Start with a page that stores no personal data and takes no payments.',
    plan: ['Example: plumbers. Find five with no website, or one that is hard to read on a phone.', 'Build one page for an imaginary plumber: services, area, opening hours and a contact button.', 'Test it on two phones. Ask Claude to look for security and accessibility problems.'],
    prompts: ['I am a beginner. Teach me to build a one-page website for a small business with free tools. Explain each new word, and give me a 7-day plan with one small task a day.',
      'Help me build a one-page website for an imaginary plumber: services, area, opening hours and a contact button. Store no personal data. Show me how to open it on my phone.',
      'Check my website code for security, accessibility and phone problems. List the worst first, explain each in simple words and show me the fix. Here is the code: [paste code]']},
];
export const PROMPT_NAMES = ['Learn the basics', 'Make a sample', 'Check your work', 'Offer it to a client'];
export const OFFER_PROMPT = 'Help me write a short, honest message that offers [my service] to [type of client]. Say what they get, how many changes are included, the price and the date. Help me choose a fair price from my hours and costs. Do not invent experience, reviews or results.';
export const PLAN = [['Choose one type of client', 'Day 1'], ['Make samples', 'Days 2 and 3'], ['Check your work', 'Day 4'], ['Write your offer', 'Day 5'], ['Ask five real people', 'Days 6 and 7']];
export const PLAN_END = ['Write what they get, how many changes are included, the price and the date.', 'Show your best sample to five possible clients, one by one. Write a personal message, not spam.'];

export const pathFor = title => PATHS.find(path => path.match.test(title));
