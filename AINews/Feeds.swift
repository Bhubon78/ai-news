import Foundation

enum Trust: Int, Comparable {
    case unrated = 10, press = 30, official = 40
    static func < (a: Trust, b: Trust) -> Bool { a.rawValue < b.rawValue }

    var label: String {
        switch self {
        case .official: "Official company source"
        case .press: "Known tech news site"
        case .unrated: "Source not rated, check it yourself"
        }
    }
}

struct Feed {
    let name: String
    let url: String
    let trust: Trust
    /// Google News results: the real publisher is named inside each item.
    var isSearch = false

    static let all = [
        Feed(name: "OpenAI", url: "https://openai.com/news/rss.xml", trust: .official),
        Feed(name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", trust: .official),
        Feed(name: "Google AI", url: "https://blog.google/innovation-and-ai/technology/ai/rss/", trust: .official),
        Feed(name: "Hugging Face", url: "https://huggingface.co/blog/feed.xml", trust: .official),
        // Anthropic has no feed of its own. The Alan Turing Institute publishes this copy.
        Feed(name: "Anthropic", url: "https://raw.githubusercontent.com/alan-turing-institute/ai-rss-feeds/main/feeds/anthropic-news.xml", trust: .official),
        Feed(name: "TechCrunch", url: "https://techcrunch.com/category/artificial-intelligence/feed/", trust: .press),
        Feed(name: "The Verge", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", trust: .press),
        Feed(name: "Ars Technica", url: "https://arstechnica.com/ai/feed", trust: .press),
        Feed(name: "Google News: connectors", url: "https://news.google.com/rss/search?q=(Claude%20OR%20ChatGPT%20OR%20Gemini)%20(connector%20OR%20plugin%20OR%20MCP)%20when:7d&hl=en-GB&gl=GB&ceid=GB:en", trust: .unrated, isSearch: true),
        Feed(name: "Google News: earning", url: "https://news.google.com/rss/search?q=AI%20(%22make%20money%22%20OR%20%22side%20hustle%22%20OR%20freelance)%20when:7d&hl=en-GB&gl=GB&ceid=GB:en", trust: .unrated, isSearch: true),
    ]

    func load() async throws -> [Article] {
        var request = URLRequest(url: URL(string: url)!, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        request.setValue("AINews/1.0", forHTTPHeaderField: "User-Agent")
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return try FeedParser.parse(data, feed: self)
    }

    /// Loads every feed at once. One broken feed never stops the others.
    static func loadAll() async -> (articles: [Article], failed: [String]) {
        await withTaskGroup(of: (String, [Article]?).self) { group in
            for feed in all {
                group.addTask { (feed.name, try? await feed.load()) }
            }
            var articles: [Article] = [], failed: [String] = []
            for await (name, result) in group {
                if let result { articles += result } else { failed.append(name) }
            }
            return (articles, failed.sorted())
        }
    }
}

struct Article {
    let title: String
    let summary: String
    let link: URL
    let date: Date
    let source: String
    let trust: Trust
}

/// Reads both RSS (<item>) and Atom (<entry>) feeds.
final class FeedParser: NSObject, XMLParserDelegate {
    private let feed: Feed
    private var articles: [Article] = []
    private var fields: [String: String]?
    private var text = ""

    private init(feed: Feed) { self.feed = feed }

    static func parse(_ data: Data, feed: Feed) throws -> [Article] {
        let reader = FeedParser(feed: feed)
        let xml = XMLParser(data: data)
        xml.delegate = reader
        guard xml.parse() else { throw xml.parserError ?? URLError(.cannotParseResponse) }
        return reader.articles
    }

    func parser(_ parser: XMLParser, didStartElement name: String, namespaceURI: String?, qualifiedName: String?, attributes: [String: String] = [:]) {
        text = ""
        if name == "item" || name == "entry" { fields = [:] }
        if name == "link", let href = attributes["href"], attributes["rel"] ?? "alternate" == "alternate" {
            fields?["link"] = href
        }
    }

    func parser(_ parser: XMLParser, foundCharacters string: String) { text += string }

    func parser(_ parser: XMLParser, foundCDATA block: Data) { text += String(decoding: block, as: UTF8.self) }

    func parser(_ parser: XMLParser, didEndElement name: String, namespaceURI: String?, qualifiedName: String?) {
        if name == "item" || name == "entry" {
            if let article = makeArticle() { articles.append(article) }
            fields = nil
        } else if fields?[name] == nil {
            let value = text.trimmingCharacters(in: .whitespacesAndNewlines)
            if !value.isEmpty { fields?[name] = value }
        }
        text = ""
    }

    private func makeArticle() -> Article? {
        guard let fields,
              var title = fields["title"].map(plainText), !title.isEmpty,
              let link = fields["link"].flatMap(URL.init(string:)), ["https", "http"].contains(link.scheme),
              let date = (fields["pubDate"] ?? fields["published"] ?? fields["updated"] ?? fields["dc:date"]).flatMap(parseDate)
        else { return nil }

        var source = feed.name
        if feed.isSearch {
            source = fields["source"].map(plainText) ?? "Unknown site"
            if title.hasSuffix(" - \(source)") { title.removeLast(source.count + 3) }
        }
        let summary = feed.isSearch ? "" : plainText(fields["description"] ?? fields["summary"] ?? fields["content"] ?? "")
        return Article(title: title, summary: String(summary.prefix(400)), link: link, date: date, source: source, trust: feed.trust)
    }
}

func plainText(_ html: String) -> String {
    var s = html.replacingOccurrences(of: "<[^>]+>", with: " ", options: .regularExpression)
    while let match = s.range(of: "&#(x[0-9a-fA-F]+|[0-9]+);", options: .regularExpression) {
        let code = s[match].dropFirst(2).dropLast()
        let number = code.hasPrefix("x") ? UInt32(code.dropFirst(), radix: 16) : UInt32(code)
        s.replaceSubrange(match, with: number.flatMap(Unicode.Scalar.init).map { String(Character($0)) } ?? " ")
    }
    for (entity, character) in [("&nbsp;", " "), ("&quot;", "\""), ("&apos;", "'"), ("&lt;", "<"), ("&gt;", ">"), ("&amp;", "&")] {
        s = s.replacingOccurrences(of: entity, with: character)
    }
    return s.split(whereSeparator: \.isWhitespace).joined(separator: " ")
}

func parseDate(_ string: String) -> Date? {
    let iso = ISO8601DateFormatter()
    if let date = iso.date(from: string) { return date }
    iso.formatOptions.insert(.withFractionalSeconds)
    if let date = iso.date(from: string) { return date }
    let rss = DateFormatter()
    rss.locale = Locale(identifier: "en_US_POSIX")
    for format in ["EEE, d MMM yyyy HH:mm:ss Z", "EEE, d MMM yyyy HH:mm:ss zzz"] {
        rss.dateFormat = format
        if let date = rss.date(from: string) { return date }
    }
    return nil
}
