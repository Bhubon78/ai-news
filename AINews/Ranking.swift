import Foundation

enum Topic: String, CaseIterable, Identifiable {
    case connectors = "Plugins & connectors"
    case earning = "Earning"
    case productivity = "Productivity"
    case general = "Other AI news"
    var id: Self { self }

    var points: Int {
        switch self {
        case .connectors: 25
        case .earning, .productivity: 20
        case .general: 5
        }
    }

    var icon: String {
        switch self {
        case .connectors: "powerplug"
        case .earning: "sterlingsign.circle"
        case .productivity: "bolt"
        case .general: "newspaper"
        }
    }

    // Whole words only, so "earn" does not match "learn" or "earnings".
    private var keywords: [String] {
        switch self {
        case .earning: ["make money", "making money", "earn", "side hustle", "side hustles", "passive income", "extra income", "freelance", "freelancer", "freelancers", "freelancing", "monetise", "monetize"]
        case .connectors: ["connector", "connectors", "plugin", "plugins", "plug in", "plug ins", "mcp", "integration", "integrations", "extension", "extensions"]
        case .productivity: ["productivity", "productive", "workflow", "workflows", "automate", "automates", "automation", "assistant", "agent", "agents", "save time", "app", "apps", "tool", "tools"]
        case .general: []
        }
    }

    /// Earning is checked first so that every money claim gets its warning.
    static func of(_ article: Article) -> Topic {
        let text = " " + words(article.title + " " + article.summary).joined(separator: " ") + " "
        return [.earning, .connectors, .productivity].first { topic in
            topic.keywords.contains { text.contains(" \($0) ") }
        } ?? .general
    }

    var steps: [String] {
        switch self {
        case .connectors: [
            "Open the story. Check that it is available now, in your country and on your plan.",
            "Look for Connectors, Plugins or Integrations in that AI app's settings.",
            "Connect one account only, with the least access it offers.",
            "Try one small task. Example: \"Summarise today's unread emails.\"",
            "Keep it if it saved you time. If not, disconnect it.",
        ]
        case .earning: [
            "Open the story. Find out who pays, and what proof is shown.",
            "Write down every cost: tools, fees and your time.",
            "Do not pay upfront for a course or a \"guaranteed\" income.",
            "Test it small. Example: offer one simple service to one customer.",
            "Continue only if money earned is more than money and time spent.",
        ]
        case .productivity: [
            "Open the story. Note the one task it could make faster for you.",
            "Check the price and whether there is a free version.",
            "Time yourself doing that task the normal way.",
            "Do it again with the tool, using nothing private.",
            "Keep the tool only if it was faster and the result was right.",
        ]
        case .general: [
            "Open the story and read the main point.",
            "Ask: does this change a tool I already use?",
            "If yes, try the change once. If no, move on.",
        ]
        }
    }
}

struct Story: Identifiable {
    let article: Article
    let topic: Topic
    /// Other publishers with a similar headline.
    let alsoAt: [String]
    let freshness: Int

    var id: URL { article.link }
    var confirmation: Int { alsoAt.isEmpty ? 0 : 10 }
    var score: Int { article.trust.rawValue + freshness + topic.points + confirmation }

    var verdict: String {
        if topic == .earning { return "Money claim: unproven" }
        if article.trust == .official { return "Official" }
        return alsoAt.isEmpty ? "One source only" : "Similar story at \(alsoAt.count + 1) sites"
    }
}

let week: TimeInterval = 7 * 24 * 3600

func rank(_ articles: [Article], now: Date = .now) -> [Story] {
    let recent = articles
        .filter { now.timeIntervalSince($0.date) < week && $0.date.timeIntervalSince(now) < 3600 }
        .sorted { ($0.trust, $0.date) > ($1.trust, $1.date) }

    // The most trusted article leads each group, so a copy never replaces the original.
    var groups: [(key: Set<String>, articles: [Article])] = []
    for article in recent {
        let key = headlineKey(article.title)
        if let i = groups.firstIndex(where: { $0.articles[0].link == article.link || isSimilar($0.key, key) }) {
            groups[i].articles.append(article)
        } else {
            groups.append((key, [article]))
        }
    }

    return groups.map { group in
        let lead = group.articles[0]
        let others = Set(group.articles.map(\.source)).subtracting([lead.source])
        let age = max(0, now.timeIntervalSince(lead.date))
        return Story(article: lead, topic: .of(lead), alsoAt: others.sorted(), freshness: Int((25 * (1 - age / week)).rounded()))
    }
    .sorted { ($0.score, $0.article.date) > ($1.score, $1.article.date) }
}

private func words(_ text: String) -> [String] {
    text.lowercased().split { !$0.isLetter && !$0.isNumber }.map(String.init)
}

private let fillerWords: Set<String> = ["the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "is", "are", "its", "it", "your", "you", "how", "now", "new", "as", "at", "by", "from", "can", "will", "s", "ai", "launches", "launch", "announces", "releases", "introduces", "introducing", "adds", "gets"]

private func headlineKey(_ title: String) -> Set<String> { Set(words(title)).subtracting(fillerWords) }

// shortcut: compares headline words only, so differently worded reports are missed; use text embeddings if that matters.
private func isSimilar(_ a: Set<String>, _ b: Set<String>) -> Bool {
    let shared = a.intersection(b).count
    return shared >= 3 && Double(shared) / Double(a.union(b).count) >= 0.65
}
