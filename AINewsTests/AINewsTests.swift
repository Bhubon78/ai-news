import XCTest
@testable import AINews

final class AINewsTests: XCTestCase {
    private let now = Date(timeIntervalSince1970: 1_800_000_000)

    private func article(_ title: String, _ source: String, _ trust: Trust, hoursAgo: Double = 1) -> Article {
        Article(title: title, summary: "", link: URL(string: "https://example.com/\(UUID())")!, date: now.addingTimeInterval(-hoursAgo * 3600), source: source, trust: trust)
    }

    func testReadsRSSAndAtom() throws {
        let rss = """
        <rss><channel><title>Channel</title>
        <item><title>Gmail &amp;#8217;connector&amp;#8217; - BBC</title><link>https://a.com/1</link><pubDate>Mon, 28 Dec 2026 09:00:00 GMT</pubDate><source url="https://bbc.com">BBC</source></item>
        <item><title>Bad link</title><link>javascript:alert(1)</link><pubDate>Mon, 28 Dec 2026 09:00:00 +0000</pubDate></item>
        </channel></rss>
        """
        let found = try FeedParser.parse(Data(rss.utf8), feed: Feed(name: "G", url: "", trust: .unrated, isSearch: true))
        XCTAssertEqual(found.map(\.title), ["Gmail \u{2019}connector\u{2019}"])
        XCTAssertEqual(found.first?.source, "BBC")
        XCTAssertEqual(found.first?.date, parseDate("2026-12-28T09:00:00Z"))

        let atom = #"<feed><entry><title><![CDATA[Hi <b>there</b>]]></title><link rel="alternate" href="https://b.com/1"/><published>2026-12-28T09:00:00.123+00:00</published></entry></feed>"#
        XCTAssertEqual(try FeedParser.parse(Data(atom.utf8), feed: Feed(name: "V", url: "", trust: .press)).first?.title, "Hi there")
    }

    func testTopicsMatchWholeWords() {
        XCTAssertEqual(Topic.of(article("How to earn with AI", "x", .press)), .earning)
        XCTAssertEqual(Topic.of(article("Students learn; Nvidia earnings rise", "x", .press)), .general)
        XCTAssertEqual(Topic.of(article("Gmail plug-in arrives", "x", .press)), .connectors)
    }

    func testRankingGroupsAndSorts() {
        let stories = rank([
            article("Claude launches Gmail connector for teams", "Blog", .unrated),
            article("Claude Gmail connector for teams", "Claude Blog", .official),
            article("Old connector", "OpenAI", .official, hoursAgo: 24 * 8),
            article("Robots dance", "Blog", .unrated),
        ], now: now)
        XCTAssertEqual(stories.map(\.article.source), ["Claude Blog", "Blog"])
        XCTAssertEqual(stories[0].alsoAt, ["Blog"])
        XCTAssertEqual(stories[0].score, 100)
    }

    /// Uses the internet. Runs only with TEST_RUNNER_LIVE=1.
    func testLiveFeeds() async throws {
        try XCTSkipUnless(ProcessInfo.processInfo.environment["LIVE"] == "1")
        for feed in Feed.all {
            do { print("FEED \(feed.name): \(try await feed.load().count)") } catch { print("FEED \(feed.name) FAILED: \(error)") }
        }
        let result = await Feed.loadAll()
        for s in rank(result.articles).prefix(25) { print("STORY \(s.score) [\(s.topic.rawValue)] \(s.verdict) | \(s.article.source): \(s.article.title)") }
        XCTAssertFalse(result.articles.isEmpty)
    }
}
