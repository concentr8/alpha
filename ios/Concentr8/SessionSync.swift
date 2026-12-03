// Purpose: talks to the server's shared focus session (/api/session), so a session started on the phone
//          also runs in the web and desktop app, and the other way round (ADR 0065).
// Called by: SessionController. Calls: TaskStore (server address and the phone's token), URLSession.
//
// Why start time and minutes: every device counts down by itself from the same start, so none drifts.

import Foundation

struct RemoteSession: Equatable {
    let id: String
    let title: String
    let minutes: Int
    let startedAt: Date

    var length: TimeInterval { TimeInterval(minutes * 60) }
}

enum SessionAnswer: Equatable {
    case noSession
    case session(RemoteSession)
    case unreachable
}

enum SessionSync {
    // The phone only shares sessions once it is linked to an account.
    static var isAvailable: Bool { TaskStore.readToken() != nil }

    static func fetch() async -> SessionAnswer {
        guard let request = makeRequest(method: "GET", body: nil) else { return .unreachable }
        guard let (data, response) = try? await URLSession.shared.data(for: request),
              (response as? HTTPURLResponse)?.statusCode == 200,
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return .unreachable }
        guard let raw = json["session"] as? [String: Any], let session = parse(raw) else { return .noSession }
        return .session(session)
    }

    static func start(_ session: RemoteSession) async {
        let body: [String: Any] = [
            "id": session.id,
            "title": session.title,
            "minutes": session.minutes,
            "startedAt": Int(session.startedAt.timeIntervalSince1970 * 1000),
            "source": "phone",
        ]
        guard let request = makeRequest(method: "PUT", body: body) else { return }
        _ = try? await URLSession.shared.data(for: request)
    }

    static func end() async {
        guard let request = makeRequest(method: "DELETE", body: nil) else { return }
        _ = try? await URLSession.shared.data(for: request)
    }

    static func parse(_ raw: [String: Any]) -> RemoteSession? {
        guard let id = raw["id"] as? String,
              let minutes = raw["minutes"] as? Int,
              let startedMs = raw["startedAt"] as? Double else { return nil }
        return RemoteSession(id: id, title: raw["title"] as? String ?? "", minutes: minutes, startedAt: Date(timeIntervalSince1970: startedMs / 1000))
    }

    private static func makeRequest(method: String, body: [String: Any]?) -> URLRequest? {
        guard let token = TaskStore.readToken(), let url = URL(string: TaskStore.api + "/api/session") else { return nil }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = 15
        request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        }
        return request
    }
}
