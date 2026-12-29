import SwiftUI

struct ContentView: View {
    @State private var stories: [Story] = []
    @State private var failed: [String] = []
    @State private var loading = false
    @State private var updated: Date?
    @State private var todayOnly = true
    @State private var topic: Topic?
    @State private var selection: Story.ID?

    private var visible: [Story] {
        stories.filter {
            (topic == nil || $0.topic == topic) &&
            (!todayOnly || $0.article.date > Date.now.addingTimeInterval(-24 * 3600))
        }
    }

    var body: some View {
        NavigationSplitView {
            List(selection: $selection) {
                Section {
                    Picker("Period", selection: $todayOnly) {
                        Text("Last 24 hours").tag(true)
                        Text("Last 7 days").tag(false)
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()
                    Picker("Topic", selection: $topic) {
                        Text("All topics").tag(Topic?.none)
                        ForEach(Topic.allCases) { Text($0.rawValue).tag(Topic?.some($0)) }
                    }
                }
                Section {
                    ForEach(visible) { StoryRow(story: $0).tag($0.id) }
                    if visible.isEmpty && !loading {
                        Text(stories.isEmpty ? "No stories loaded. Check your internet, then refresh." : "Nothing here yet. Try Last 7 days or All topics.")
                            .foregroundStyle(.secondary)
                    }
                } footer: {
                    VStack(alignment: .leading) {
                        if let updated { Text("Updated \(updated.formatted(date: .omitted, time: .shortened))") }
                        if !failed.isEmpty { Text("Could not load: \(failed.joined(separator: ", "))") }
                    }
                }
            }
            .navigationTitle("AI News")
            .navigationSplitViewColumnWidth(min: 300, ideal: 380)
            .refreshable { await refresh() }
            .toolbar {
                if loading {
                    ProgressView().controlSize(.small)
                } else {
                    Button("Refresh", systemImage: "arrow.clockwise") { Task { await refresh() } }
                        .keyboardShortcut("r")
                }
            }
        } detail: {
            if let story = stories.first(where: { $0.id == selection }) {
                StoryDetail(story: story).id(story.id)
            } else {
                ContentUnavailableView("Pick a story", systemImage: "newspaper")
            }
        }
        .task { await refresh() }
    }

    private func refresh() async {
        guard !loading else { return }
        loading = true
        // Own task: letting go of pull-to-refresh must not cancel the downloads.
        let result = await Task { await Feed.loadAll() }.value
        failed = result.failed
        // Offline: keep the stories already on screen.
        if !result.articles.isEmpty {
            stories = rank(result.articles)
            updated = .now
        }
        loading = false
    }
}

struct StoryRow: View {
    let story: Story

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Gauge(value: Double(story.score), in: 0...100) { EmptyView() } currentValueLabel: { Text("\(story.score)") }
                .gaugeStyle(.accessoryCircularCapacity)
                .tint(story.score >= 70 ? .green : story.score >= 45 ? .orange : .gray)
                .scaleEffect(0.8)
                .accessibilityLabel("Score \(story.score) out of 100")
            VStack(alignment: .leading, spacing: 4) {
                Text(story.article.title).font(.headline)
                Text("\(story.article.source) · \(story.article.date.formatted(.relative(presentation: .named)))")
                    .font(.subheadline).foregroundStyle(.secondary)
                Label(story.verdict, systemImage: story.topic.icon)
                    .font(.caption).foregroundStyle(story.topic == .earning ? .orange : .secondary)
            }
        }
        .padding(.vertical, 4)
    }
}

struct StoryDetail: View {
    let story: Story

    var body: some View {
        Form {
            Section {
                Text(story.article.title).font(.title2.bold())
                if !story.article.summary.isEmpty { Text(story.article.summary) }
                Link(destination: story.article.link) { Label("Read at \(story.article.source)", systemImage: "safari") }
            }
            if story.topic == .earning {
                Section {
                    Label("Money claim: unproven. This app cannot check whether you would earn anything.", systemImage: "exclamationmark.triangle")
                        .foregroundStyle(.orange)
                }
            }
            Section("Why it scored \(story.score) out of 100") {
                ScoreBar(name: "Source", detail: story.article.trust.label, points: story.article.trust.rawValue, max: 40)
                ScoreBar(name: "Freshness", detail: story.article.date.formatted(date: .abbreviated, time: .shortened), points: story.freshness, max: 25)
                ScoreBar(name: "Topic", detail: story.topic.rawValue, points: story.topic.points, max: 25)
                ScoreBar(name: "Other reports", detail: story.alsoAt.isEmpty ? "No similar story found" : "Similar story at " + story.alsoAt.joined(separator: ", "), points: story.confirmation, max: 10)
            }
            Section("What to do next") {
                ForEach(Array(story.topic.steps.enumerated()), id: \.offset) { index, step in
                    Label(step, systemImage: "\(index + 1).circle.fill")
                }
            }
        }
        .formStyle(.grouped)
        #if os(iOS)
        .navigationBarTitleDisplayMode(.inline)
        #endif
    }
}

struct ScoreBar: View {
    let name: String, detail: String
    let points: Int, max: Int

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            LabeledContent(name, value: "\(points) / \(max)")
            ProgressView(value: Double(points), total: Double(max))
            Text(detail).font(.caption).foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .combine)
    }
}
