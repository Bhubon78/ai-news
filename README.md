# Own News

An iPhone and Mac app that collects AI news from free feeds, ranks it, shows why it ranked there, and suggests next steps.

| Score part | Points |
|---|---|
| Topic (plugins and connectors 40, earning or productivity 30, other 0) | 40 |
| Source (official 30, news site 20, unrated 5) | 30 |
| Freshness | 20 |
| Similar story at another site | 10 |

A high score does not prove a story is true. Money claims are always marked "unproven".

## Web app

The `web` folder is a Home Screen web app. GitHub collects the news every hour and publishes it to GitHub Pages.

| To change | Edit |
|---|---|
| News sources | `web/sources.json` |
| Steps, SWOT and who/why/what rules | `web/advice.js` |
| Claude models, apps and prompts | `web/claude.js` |
| Background name animation | `web/dots.js` |
| Colours and layout | `web/style.css` |
| How the app behaves | `web/app.js` |
| 3D sounds | `web/sound.js` |

## Run the iPhone and Mac app

1. Install Xcode 16 or later from the Mac App Store.
2. Open `AINews.xcodeproj`.
3. Choose **My Mac** at the top and press the play button.
4. For iPhone: in Signing & Capabilities, choose your Apple ID as the Team, connect the phone, choose it at the top, and press play.

To add or remove news sources, edit the list in `AINews/Feeds.swift`.
