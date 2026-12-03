// Purpose: links the phone to the student's Concentr8 account with a short code and loads their real tasks.
// Called by: HomeView.
// Calls: the Concentr8 server (/api/link-code/redeem, /api/tasks) and the Keychain (the phone's own token).
//
// AI-GENERATED: no wireframe from Jack; the screen uses only existing tokens.

import Foundation
import Security

struct RemoteTask: Identifiable, Equatable {
    let id: String
    let title: String
    let course: String
    let dueAt: Date?
}

@MainActor
final class TaskStore: ObservableObject {
    @Published private(set) var tasks: [RemoteTask] = []
    @Published private(set) var isLinked: Bool
    @Published var message: String?

    // Why a constant: the app talks to one server, the same one as the web and desktop app.
    nonisolated static let api = "https://api.concentr8.me"
    nonisolated private static let keychainKey = "app.concentr8.ios.token"

    init() {
        isLinked = Self.readToken() != nil
    }

    func link(code: String) async {
        // Why: a double tap sends the one-use code twice; the second answer must not hide the success of the first.
        guard !isLinked else { return }
        message = nil
        guard let url = URL(string: Self.api + "/api/link-code/redeem") else { return }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try? JSONSerialization.data(withJSONObject: ["code": code])
        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
            guard (response as? HTTPURLResponse)?.statusCode == 200, let token = json?["token"] as? String else {
                message = (json?["error"] as? String) ?? "The code did not work."
                return
            }
            Self.saveToken(token)
            isLinked = true
            message = nil
            await load()
        } catch {
            message = "The Concentr8 server is not reachable. Check your internet and try again."
        }
    }

    func unlink() {
        Self.deleteToken()
        isLinked = false
        tasks = []
    }

    func load() async {
        guard let token = Self.readToken(), let url = URL(string: Self.api + "/api/tasks") else { return }
        var request = URLRequest(url: url)
        request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard (response as? HTTPURLResponse)?.statusCode == 200 else {
                // A 401 means the phone was unlinked on the server; the student links again.
                if (response as? HTTPURLResponse)?.statusCode == 401 { unlink() }
                return
            }
            let list = (try JSONSerialization.jsonObject(with: data) as? [String: Any])?["tasks"] as? [[String: Any]] ?? []
            tasks = Self.next(from: list)
        } catch {
            message = "Could not load your tasks."
        }
    }

    // The soonest deadlines first, tasks without a date last, at most eight.
    static func next(from list: [[String: Any]]) -> [RemoteTask] {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let plain = ISO8601DateFormatter()
        let parsed = list.compactMap { item -> RemoteTask? in
            guard let title = item["title"] as? String, !title.isEmpty else { return nil }
            let stamp = item["dueAt"] as? String
            let due = stamp.flatMap { formatter.date(from: $0) ?? plain.date(from: $0) }
            return RemoteTask(id: (item["id"] as? String) ?? title, title: title, course: (item["course"] as? String) ?? "", dueAt: due)
        }
        let sorted = parsed.sorted { ($0.dueAt ?? .distantFuture) < ($1.dueAt ?? .distantFuture) }
        return Array(sorted.prefix(8))
    }

    // MARK: Keychain (the token never goes into UserDefaults or logs)

    nonisolated private static func query() -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrAccount as String: keychainKey]
    }

    nonisolated static func readToken() -> String? {
        var q = query()
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &item) == errSecSuccess, let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    private static func saveToken(_ token: String) {
        deleteToken()
        var q = query()
        q[kSecValueData as String] = Data(token.utf8)
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(q as CFDictionary, nil)
    }

    private static func deleteToken() {
        SecItemDelete(query() as CFDictionary)
    }
}
