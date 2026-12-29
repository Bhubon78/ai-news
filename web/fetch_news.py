"""Collects AI news, ranks it and writes news.json. Usage: fetch_news.py OUTPUT | fetch_news.py --test"""
import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import quote

OFFICIAL, PRESS, UNRATED = 30, 20, 5
SEARCH = "https://news.google.com/rss/search?hl=en-GB&gl=GB&ceid=GB:en&q="
FEEDS = [
    ("OpenAI", "https://openai.com/news/rss.xml", OFFICIAL),
    ("Google DeepMind", "https://deepmind.google/blog/rss.xml", OFFICIAL),
    ("Google AI", "https://blog.google/innovation-and-ai/technology/ai/rss/", OFFICIAL),
    ("Hugging Face", "https://huggingface.co/blog/feed.xml", OFFICIAL),
    # Anthropic has no feed of its own. The Alan Turing Institute publishes this copy.
    ("Anthropic", "https://raw.githubusercontent.com/alan-turing-institute/ai-rss-feeds/main/feeds/anthropic-news.xml", OFFICIAL),
    ("TechCrunch", "https://techcrunch.com/category/artificial-intelligence/feed/", PRESS),
    ("The Verge", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", PRESS),
    ("Ars Technica", "https://arstechnica.com/ai/feed", PRESS),
    ("Search: connectors", SEARCH + quote("(Claude OR ChatGPT OR Gemini) (connector OR plugin OR MCP) when:7d"), UNRATED),
    ("Search: earning", SEARCH + quote('AI ("make money" OR "side hustle" OR freelance) when:7d'), UNRATED),
]
# Checked in this order, so every money claim gets its warning.
TOPICS = [
    ("earning", 30, "make money|making money|earn|side hustles?|passive income|extra income|freelanc(e|er|ers|ing)|moneti[sz]e"),
    ("connectors", 40, "connectors?|plugins?|plug ins?|mcp|integrations?|extensions?|works with"),
    ("productivity", 30, "productivity|productive|workflows?|automates?|automation|assistant|save time|apps?|tools?"),
]
AI_NAME = re.compile(r"\b(AI|Claude|ChatGPT|Gemini|Copilot|GPT|LLM|Codex)\b", re.I)
FILLER = set("the a an and or of to in on for with is are its it your you how now new as at by from can will s ai launches launch announces releases introduces introducing adds gets".split())
WEEK = timedelta(days=7)


def plain(text):
    # Unescaped twice: feeds often escape HTML inside XML.
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", html.unescape(text or ""))).split())


def words(text):
    return re.findall(r"[^\W_]+", text.lower())


def parse_date(text):
    try:
        date = parsedate_to_datetime(text)
    except ValueError:
        date = datetime.fromisoformat(text)
    return date if date.tzinfo else date.replace(tzinfo=timezone.utc)


def parse(data, name, trust):
    articles = []
    for item in ET.fromstring(data).iter():
        if item.tag.split("}")[-1] not in ("item", "entry"):
            continue
        field = {}
        for child in item:
            tag = child.tag.split("}")[-1]
            text = "".join(child.itertext()).strip()
            if tag == "link" and child.get("rel", "alternate") == "alternate":
                text = child.get("href") or text
            if text:
                field.setdefault(tag, text)
        title, link = plain(field.get("title")), field.get("link", "")
        try:
            date = parse_date(field.get("pubDate") or field.get("published") or field.get("updated") or "")
        except ValueError:
            continue
        if not title or not re.match(r"https?://", link):
            continue
        source, summary = name, plain(field.get("description") or field.get("summary") or field.get("content"))
        if name.startswith("Search:"):
            source, summary = plain(field.get("source")) or "Unknown site", ""
            title = title.removesuffix(f" - {source}")
            if not AI_NAME.search(title):
                continue
        articles.append({"title": title, "summary": summary[:400], "link": link, "date": date, "source": source, "trust": trust})
    return articles


def load(feed):
    name, url, trust = feed
    try:
        request = urllib.request.Request(url, headers={"User-Agent": "AINews/1.0"})
        with urllib.request.urlopen(request, timeout=30) as response:
            return name, parse(response.read(), name, trust)
    except Exception as error:  # one broken feed must not stop the others
        print(f"FAILED {name}: {error}")
        return name, None


def topic_of(article):
    text = " ".join(words(article["title"] + " " + article["summary"]))
    return next(((name, points) for name, points, pattern in TOPICS if re.search(rf"\b({pattern})\b", text)), ("general", 0))


# shortcut: compares headline words only, so differently worded reports are missed; use text embeddings if that matters.
def similar(a, b):
    shared = len(a & b)
    return shared >= 3 and shared / len(a | b) >= 0.65


def rank(articles, now):
    recent = [a for a in articles if now - WEEK < a["date"] < now + timedelta(hours=1)]
    groups = []  # the most trusted article leads each group
    for article in sorted(recent, key=lambda a: (a["trust"], a["date"]), reverse=True):
        key = set(words(article["title"])) - FILLER
        for lead_key, group in groups:
            if group[0]["link"] == article["link"] or similar(lead_key, key):
                group.append(article)
                break
        else:
            groups.append((key, [article]))
    stories = []
    for _, group in groups:
        lead = group[0]
        topic, topic_points = topic_of(lead)
        also = sorted({a["source"] for a in group} - {lead["source"]})
        fresh = round(20 * (1 - max(now - lead["date"], timedelta()) / WEEK))
        parts = [topic_points, lead["trust"], fresh, 10 if also else 0]
        stories.append({**lead, "date": lead["date"].astimezone(timezone.utc).isoformat(), "topic": topic, "also": also, "parts": parts, "score": sum(parts)})
    return sorted(stories, key=lambda s: (s["score"], s["date"]), reverse=True)


def test():
    now = datetime(2026, 12, 28, 10, tzinfo=timezone.utc)
    item = "<item><title>{}</title><link>{}</link><pubDate>Mon, 28 Dec 2026 09:00:00 GMT</pubDate><source>{}</source></item>"
    rss = "<rss><channel>" + item.format("Claude &amp;#8217;connector - BBC", "https://a.com/1", "BBC") + item.format("AI trick", "javascript:alert(1)", "X") + item.format("How Robinhood makes money", "https://a.com/2", "X") + "</channel></rss>"
    assert [(a["title"], a["source"]) for a in parse(rss, "Search: x", UNRATED)] == [("Claude \u2019connector", "BBC")]
    atom = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">Hi &lt;b&gt;there&lt;/b&gt;</title><link href="https://b.com"/><published>2026-12-28T09:00:00Z</published></entry></feed>'
    assert parse(atom, "V", PRESS)[0]["title"] == "Hi there"

    def article(title, source, trust, hours=1):
        return {"title": title, "summary": "", "link": f"https://x.com/{title}/{source}", "date": now - timedelta(hours=hours), "source": source, "trust": trust}

    assert topic_of(article("Students learn; Nvidia earnings rise", "x", PRESS))[0] == "general"
    assert topic_of(article("Earn more with this plugin", "x", PRESS))[0] == "earning"
    stories = rank([article("Claude launches Gmail connector for teams", "Blog", UNRATED), article("Claude Gmail connector for teams", "OpenAI", OFFICIAL), article("Old connector", "OpenAI", OFFICIAL, 24 * 8), article("Robots dance", "Blog", UNRATED)], now)
    assert [s["source"] for s in stories] == ["OpenAI", "Blog"] and stories[0]["also"] == ["Blog"] and stories[0]["score"] == 100
    print("tests passed")


def main(output):
    with ThreadPoolExecutor() as pool:
        results = list(pool.map(load, FEEDS))
    now = datetime.now(timezone.utc)
    stories = rank([a for _, articles in results for a in articles or []], now)
    if not stories:
        sys.exit("No stories loaded, so the published page is left as it is.")
    with open(output, "w") as file:
        json.dump({"updated": now.isoformat(), "failed": [n for n, a in results if a is None], "stories": stories[:200]}, file)
    print({n: a and len(a) for n, a in results})
    for story in stories[:40]:
        print("STORY", json.dumps(story))


if __name__ == "__main__":
    test() if sys.argv[1] == "--test" else main(sys.argv[1])
