import sys; sys.path.insert(0,'web')
import fetch_news as f, datetime as d
now=d.datetime.now(d.timezone.utc)
C={"mcpblog":"https://blog.modelcontextprotocol.io/index.xml","ghchangelog":"https://github.blog/changelog/feed/","zapier":"https://zapier.com/blog/feeds/latest/","n8n":"https://blog.n8n.io/rss/","devto-mcp":"https://dev.to/feed/tag/mcp","devto-side":"https://dev.to/feed/tag/sidehustle","devto-free":"https://dev.to/feed/tag/freelance","hn-mcp":"https://hnrss.org/newest?q=MCP&points=5","sidehustlenation":"https://www.sidehustlenation.com/feed/","microsoft":"https://news.microsoft.com/source/topics/ai/feed/","makeuseof":"https://www.makeuseof.com/feed/","zdnet":"https://www.zdnet.com/topic/artificial-intelligence/rss.xml","geeky":"https://www.geeky-gadgets.com/feed/","bing-conn":"https://www.bing.com/news/search?q=Claude+ChatGPT+connector+plugin&format=rss","bing-earn":"https://www.bing.com/news/search?q=AI+side+hustle&format=rss","smallbiz":"https://smallbiztrends.com/feed/","entrepreneur":"https://www.entrepreneur.com/latest.rss","testingcatalog":"https://www.testingcatalog.com/rss/","nocodemba":"https://www.starterstory.com/feed","slack":"https://slack.com/blog/feed"}
for n,u in C.items():
    _,a=f.load((n,u,5))
    if a is None: continue
    r=[x for x in a if now-x['date']<f.WEEK and f.AI_NAME.search(x['title']+x['summary'])]
    t={}
    for x in r: t[f.topic_of(x)[0]]=t.get(f.topic_of(x)[0],0)+1
    print('PROBE',n,len(a),'week-ai',len(r),t,[x['title'][:80] for x in r if f.topic_of(x)[0]!='general'][:4])
