# Own News

Helps beginners earn with AI skills: four guides with a 7-day plan and prompts, plus checked AI news. It collects news from free feeds, checks the source, ranks it, and gives steps and an AI prompt for each story, in English and Bangla.

Open it: https://bhubon78.github.io/ai-news/

| Score part | Points |
|---|---|
| Topic (plugins and connectors 40, earning or productivity 30, other 0) | 40 |
| Source (official 30, news site 20, unrated 5) | 30 |
| Freshness | 20 |
| Similar story at another site | 10 |

A high score does not prove a story is true. Money claims are always marked "unproven".

## Web app

The `web` folder is a Home Screen web app. GitHub collects the news at about 7:00 and 19:00 London time and publishes it to GitHub Pages.

| To change | Edit |
|---|---|
| News sources | `web/sources.json` |
| Steps, SWOT and who/why/what rules | `web/advice.js` |
| Earn guides and which news leads to them | `web/earn.js` |
| Short meanings of hard AI words | `web/words.js` |
| Lessons for Everyone, Free AI and Paid AI | `web/learn.js` |
| The prompt check | `web/prompt.js` |
| Prompts for news and connected apps | `web/guide.js` |
| Bangla words, or a new language | `web/bn.js` and `web/text.js` |
| Story covers | `web/covers.js` |
| Dots over the page that form its name | `web/dots.js` |
| Colours and layout | `web/style.css` |
| Intro, About, Terms, Privacy and Contact text | `web/index.html` |
| How the app behaves | `web/app.js` |
| 3D sounds | `web/sound.js` |

## Run the iPhone and Mac app

1. Install Xcode 16 or later from the Mac App Store.
2. Open `AINews.xcodeproj`.
3. Choose **My Mac** at the top and press the play button.
4. For iPhone: in Signing & Capabilities, choose your Apple ID as the Team, connect the phone, choose it at the top, and press play.

To add or remove news sources, edit the list in `AINews/Feeds.swift`.
