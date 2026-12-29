"""Collects AI news, ranks it and writes news.json. Usage: fetch_news.py OUTPUT | fetch_news.py --test"""
import gzip
import html
import json
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

TRUST = {"official": 30, "press": 20, "unrated": 5}
SOURCES = json.loads(Path(__file__).with_name("sources.json").read_text())
PUBLISHED = "https://bhubon78.github.io/ai-news/news.json"
# Checked in this order, so every money claim gets its warning.
TOPICS = [
    ("earning", 30, "make money|making money|earn|side hustles?|passive income|extra income|freelanc(e|er|ers|ing)|moneti[sz]e"),
    ("connectors", 40, "connectors?|plugins?|plug ins?|mcp|integrations?|extensions?|works with"),
    ("productivity", 30, "productivity|productive|workflows?|automates?|automation|assistant|save time|apps?|tools?"),
]
AI_NAME = re.compile(r"\b(AI|Claude|ChatGPT|Gemini|Copilot|GPT|LLM|Codex)\b", re.I)
# "How Acme built..." is a company story, not something to try.
CASE_STUDY = re.compile(r"^how (?!to\b).*\b(built|builds?|uses?|puts?)\b", re.I)
FILLER = set("the a an and or of to in on for with is are its it your you how now new as at by from can will s ai launches launch announces releases introduces introducing adds gets".split())
WEEK, MONTH = timedelta(days=7), timedelta(days=30)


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


def photo(item):
    """The picture a feed offers with a story, if there is one."""
    best, width = "", 0
    for node in item.iter():
        tag, url, size = node.tag.split("}")[-1], node.get("url", ""), node.get("width") or "0"
        kind = node.get("medium") or node.get("type", "").split("/")[0]
        is_image = tag == "thumbnail" or kind == "image" or tag == "content" and not kind
        if is_image and url.startswith("https://") and (not best or size.isdigit() and int(size) > width):
            best, width = url, int(size) if size.isdigit() else 0
    if best:
        return best
    for tag in re.findall(r"<img\b[^>]*>", html.unescape(" ".join(item.itertext()))):
        source = re.search(r"\bsrc=[\"'](https://[^\"']+)", tag)
        if source and not re.search(r"(width|height)=[\"']?1\b|\.svg|\.gif|emoji|avatar|badge", tag):  # skip tracking dots and icons
            return html.unescape(source[1])
    return ""


def parse(data, name, trust, broad=False):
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
        summary = plain(field.get("description") or field.get("summary") or field.get("content"))[:400]
        if broad and not AI_NAME.search(f"{title} {summary}"):
            continue
        articles.append({"title": title, "summary": summary, "link": link, "date": date, "source": name, "trust": trust, "image": photo(item)})
    return articles


def download(url):
    request = urllib.request.Request(url, headers={"User-Agent": "AINews/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        data = response.read()
    return gzip.decompress(data) if data[:2] == b"\x1f\x8b" else data  # some sites compress without being asked


def load(source):
    try:
        return parse(download(source["url"]), source["name"], TRUST[source["trust"]], source.get("ai_only", False))
    except Exception as error:  # one broken feed must not stop the others
        print(f"FAILED {source['name']}: {error}")
        return None


# Only commands that add a web address are kept. Ones that run a program on your computer are ignored.
MCP_COMMAND = re.compile(r"claude mcp add(?: (?:--transport|-t|--scope|-s) \w+)* [\w-]+(?: (?:--transport|-t|--scope|-s) \w+)* https://[\w./-]+")

US_ONLY = re.compile(r"\b(?:US|U\.S\.)[- ]only\b|\b[Oo]nly (?:[\w-]+ ){0,5}(?:in |to |for )?(?:the )?(?:US|U\.S\.|United States|American)\b|\b(?:limited|restricted) to (?:[\w-]+ ){0,3}(?:US|U\.S\.|United States)\b")


def read_page(story):
    """Opens the story to check that it still exists, and looks for a connect command in it."""
    try:
        page = plain(re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", download(story["link"]).decode("utf-8", "replace")))
    except urllib.error.HTTPError as error:
        return {"gone": True} if error.code in (404, 410) else {}
    except Exception:
        return {}
    command = MCP_COMMAND.search(page)
    return {"opened": True, **({"command": command[0]} if command else {}), **({"us_only": True} if US_ONLY.search(page) else {})}


def load_history():
    """Most feeds list only recent posts, so the monthly view is built from what was already published."""
    try:
        stories = json.loads(download(PUBLISHED))["stories"]
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return []
        raise  # any other failure stops the run, so the history is never overwritten with less
    return [{**s, "date": parse_date(s["date"])} for s in stories]


def topic_of(article):
    title, summary = (" ".join(words(article[key])) for key in ("title", "summary"))
    for name, points, pattern in TOPICS:
        # Words like "app" and "tool" are in most summaries, so only money claims are looked for there.
        if name != "earning" and CASE_STUDY.search(title):
            continue
        if re.search(rf"\b({pattern})\b", f"{title} {summary}" if name == "earning" else title):
            return name, points
    return "general", 0


# shortcut: compares headline words only, so differently worded reports are missed; use text embeddings if that matters.
def similar(a, b):
    shared = len(a & b)
    return shared >= 3 and shared / len(a | b) >= 0.65


def rank(articles, now):
    recent = [a for a in articles if now - MONTH < a["date"] < now + timedelta(hours=1)]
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
        also = sorted({name for a in group for name in [a["source"], *a.get("also", [])]} - {lead["source"]})
        fresh = round(20 * max(0, 1 - max(now - lead["date"], timedelta()) / WEEK))
        parts = [topic_points, lead["trust"], fresh, 10 if also else 0]
        page = next(({"page": a["page"]} for a in group if a["link"] == lead["link"] and "page" in a), {})
        stories.append({**lead, **page, "date": lead["date"].astimezone(timezone.utc).isoformat(), "topic": topic, "also": also, "parts": parts, "score": sum(parts)})
    return sorted(stories, key=lambda s: (s["score"], s["date"]), reverse=True)


def test():
    now = datetime(2026, 12, 28, 10, tzinfo=timezone.utc)
    item = "<item><title>{}</title><link>{}</link><pubDate>Mon, 28 Dec 2026 09:00:00 GMT</pubDate></item>"
    rss = "<rss><channel>" + item.format("Claude &amp;#8217;connector", "https://a.com/1") + item.format("AI trick", "javascript:alert(1)") + item.format("How Robinhood makes money", "https://a.com/2") + "</channel></rss>"
    assert [a["title"] for a in parse(rss, "x", 5, broad=True)] == ["Claude \u2019connector"]
    atom = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">Hi &lt;b&gt;there&lt;/b&gt;</title><link href="https://b.com"/><published>2026-12-28T09:00:00Z</published></entry></feed>'
    assert parse(atom, "V", 20)[0]["title"] == "Hi there"

    pictures = '<rss xmlns:media="http://search.yahoo.com/mrss/"><item><title>A</title><link>https://a.com/1</link><pubDate>Mon, 28 Dec 2026 09:00:00 GMT</pubDate>{}</item></rss>'
    for markup, expected in [('<media:content url="https://i.com/s.jpg" medium="image" width="100"/><media:content url="https://i.com/l.jpg" medium="image" width="900"/>', "https://i.com/l.jpg"),
                             ('<description>&lt;img width="1" src="https://i.com/dot"&gt;&lt;img src="https://i.com/a.jpg?x=1&amp;amp;y=2"&gt;</description>', "https://i.com/a.jpg?x=1&y=2"),
                             ('<media:content url="https://i.com/g.jpg" width="140"/>', "https://i.com/g.jpg"),
                             ('<enclosure url="http://i.com/a.jpg" type="image/jpeg"/>', "")]:
        assert parse(pictures.format(markup), "x", 5)[0]["image"] == expected, markup

    def article(title, source, trust, hours=1):
        return {"title": title, "summary": "", "link": f"https://x.com/{title}/{source}", "date": now - timedelta(hours=hours), "source": source, "trust": trust}

    assert topic_of(article("Students learn; Nvidia earnings rise", "x", 20))[0] == "general"
    assert topic_of(article("Earn more with this plugin", "x", 20))[0] == "earning"
    assert topic_of({**article("War report", "x", 20), "summary": "It used AI tools"})[0] == "general"
    assert topic_of(article("How WEX built an MCP gateway", "x", 30))[0] == "general"
    assert topic_of(article("How to use the Gmail connector", "x", 30))[0] == "connectors"
    stories = rank([article("Claude launches Gmail connector for teams", "Blog", 5), article("Claude Gmail connector for teams", "OpenAI", 30), article("Old connector", "OpenAI", 30, 24 * 31), article("Robots dance", "Blog", 5)], now)
    assert [s["source"] for s in stories] == ["OpenAI", "Blog"] and stories[0]["also"] == ["Blog"] and stories[0]["score"] == 100
    again = rank([{**s, "date": parse_date(s["date"])} for s in stories], now)
    assert again == stories, "history must survive being published and loaded again"
    assert rank([article("Old news", "x", 30, 24 * 20)], now)[0]["parts"][2] == 0
    assert MCP_COMMAND.search("Run claude mcp add --transport http placecall https://api.x.com/mcp now")[0].endswith("https://api.x.com/mcp")
    assert not MCP_COMMAND.search("claude mcp add bad -- npx -y bad-package")
    assert all(US_ONLY.search(t) for t in ("It only calls US numbers", "a US-only launch", "available only in the United States"))
    assert not US_ONLY.search("Only a few of us know this. The US launch is next.")
    fresh = article("Gmail connector", "OpenAI", 30)
    assert rank([fresh, {**fresh, "page": {"opened": True}}], now)[0]["page"] == {"opened": True}, "a page is read only once"
    print("tests passed")


def main(output):
    with ThreadPoolExecutor() as pool:
        results = list(pool.map(load, SOURCES))
    fresh = [a for articles in results for a in articles or []]
    if not fresh:
        sys.exit("No stories loaded, so the published page is left as it is.")
    history, now = load_history(), datetime.now(timezone.utc)
    stories = rank(fresh + history, now)
    # Known sources only, and at most 60 new pages in one run.
    unread = [s for s in stories if "page" not in s and s["parts"][1] >= 20][:60]
    with ThreadPoolExecutor(8) as pool:
        for story, page in zip(unread, pool.map(read_page, unread)):
            story["page"] = page
    stories = [s for s in stories if not s.get("page", {}).get("gone")]
    failed = [s["name"] for s, articles in zip(SOURCES, results) if articles is None]
    with open(output, "w") as file:
        json.dump({"updated": now.isoformat(), "failed": failed, "feeds": len(SOURCES), "stories": stories}, file)
    print({s["name"]: len(a or []) for s, a in zip(SOURCES, results)})
    print({s["name"]: f"{sum(bool(x['image']) for x in a or [])}/{len(a or [])}" for s, a in zip(SOURCES, results)})
    print("PAGES", len(unread), "read,", sum("opened" in s["page"] for s in unread), "opened,", sum("command" in s["page"] for s in unread), "with a command,", [s["title"][:50] for s in unread if "us_only" in s["page"]])
    print(f"TOTAL {len(stories)} stories, {len(history)} from history, {Path(output).stat().st_size} bytes")
    for story in stories:
        print("STORY", json.dumps(story))


if __name__ == "__main__":
    test() if sys.argv[1] == "--test" else main(sys.argv[1])
