# AI News

An iPhone and Mac app that collects AI news from free feeds, ranks it, shows why it ranked there, and suggests next steps.

| Score part | Points |
|---|---|
| Source (official 40, news site 30, unrated 10) | 40 |
| Freshness | 25 |
| Topic (plugins and connectors 25, earning or productivity 20, other 5) | 25 |
| Similar story at another site | 10 |

A high score does not prove a story is true. Money claims are always marked "unproven".

## Run it

1. Install Xcode 16 or later from the Mac App Store.
2. Open `AINews.xcodeproj`.
3. Choose **My Mac** at the top and press the play button.
4. For iPhone: in Signing & Capabilities, choose your Apple ID as the Team, connect the phone, choose it at the top, and press play.

To add or remove news sources, edit the list in `AINews/Feeds.swift`.
