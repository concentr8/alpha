// Purpose: tests for reading the server's shared focus session in SessionSync.
// Called by: `xcodebuild test` (scheme Concentr8).
// Calls: SessionSync.parse with fixed JSON, no network.

import XCTest
@testable import Concentr8

final class SessionSyncTests: XCTestCase {
    func testReadsASessionFromTheServer() {
        let raw: [String: Any] = ["id": "abc", "title": "Read", "minutes": 25, "startedAt": 1_000_000_000.0]
        let session = SessionSync.parse(raw)
        XCTAssertEqual(session?.id, "abc")
        XCTAssertEqual(session?.length, 1500)
        XCTAssertEqual(session?.startedAt, Date(timeIntervalSince1970: 1_000_000))
    }

    func testRefusesAnAnswerWithoutAnId() {
        XCTAssertNil(SessionSync.parse(["minutes": 25, "startedAt": 5.0]))
    }
}
