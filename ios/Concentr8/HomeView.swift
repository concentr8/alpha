// Purpose: the home screen: choose apps to block, start and stop a focus session, next tasks.
// Called by: Concentr8App.
// Calls: SessionController (also asks the server for the shared session), TaskStore, Tokens (colours and corners), FamilyActivityPicker.
//
// AI-GENERATED: there is no wireframe from Jack for the phone yet. This screen is built only from
// the tokens in docs/design.md so Jack can redraw it. Students see no "AI generated" note (ADR 0054).

import FamilyControls
import SwiftUI

struct HomeView: View {
    @StateObject private var session = SessionController()
    @StateObject private var store = TaskStore()
    @State private var showPicker = false
    @State private var code = ""

    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { context in
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    Text("Concentr8")
                        .font(.largeTitle.bold())
                        .foregroundStyle(Tokens.ink.color)
                    sessionPanel(now: context.date)
                    tasksPanel
                }
                .padding(20)
            }
        }
        .background(Tokens.paper.color.ignoresSafeArea())
        .task { await session.askPermission() }
        .task { await store.load() }
        .task {
            // Why polling: the same simple rule on every device (ADR 0065).
            while !Task.isCancelled {
                await session.syncRemote()
                try? await Task.sleep(nanoseconds: 5_000_000_000)
            }
        }
        .refreshable { await store.load() }
        .familyActivityPicker(isPresented: $showPicker, selection: $session.selection)
    }

    private func sessionPanel(now: Date) -> some View {
        let running = session.isRunning(at: now)
        return VStack(alignment: .leading, spacing: 12) {
            Text(running ? timeText(session.remaining(at: now)) : "No focus session running")
                .font(.title2.weight(.semibold))
                .foregroundStyle(Tokens.ink.color)
            Button("Choose apps to block") { showPicker = true }
                .buttonStyle(QuietButtonStyle())
            Button(running ? "Stop focus session" : "Start focus session") {
                if running { session.stop() } else { session.start() }
            }
            .buttonStyle(MainButtonStyle())
            Text(store.isLinked ? "Shared with your other devices" : "Link this phone to share sessions with the web app")
                .font(.footnote)
                .foregroundStyle(Tokens.muted.color)
            if let message = session.message {
                Text(message)
                    .font(.footnote)
                    .foregroundStyle(Tokens.danger.color)
            }
        }
        .panel()
    }

    private var tasksPanel: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Next tasks")
                .font(.headline)
                .foregroundStyle(Tokens.ink.color)
            if store.isLinked {
                linkedTasks
            } else {
                linkForm
            }
            if let message = store.message {
                Text(message)
                    .font(.footnote)
                    .foregroundStyle(Tokens.danger.color)
            }
        }
        .panel()
    }

    @ViewBuilder
    private var linkedTasks: some View {
        if store.tasks.isEmpty {
            Text("No open tasks. Add some in the web app.")
                .font(.subheadline)
                .foregroundStyle(Tokens.muted.color)
        }
        ForEach(store.tasks) { task in
            VStack(alignment: .leading, spacing: 2) {
                HStack {
                    Text(task.title).foregroundStyle(Tokens.ink.color)
                    Spacer()
                    if let due = task.dueAt {
                        Text(due.formatted(.dateTime.month(.abbreviated).day()))
                            .foregroundStyle(Tokens.muted.color)
                    }
                }
                if !task.course.isEmpty {
                    Text(task.course).font(.caption).foregroundStyle(Tokens.muted.color)
                }
            }
            .font(.subheadline)
            Divider().overlay(Tokens.line.color)
        }
        Button("Unlink this phone") { store.unlink() }
            .buttonStyle(QuietButtonStyle())
    }

    private var linkForm: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("In the web app open Profile, then \"Link iPhone app\", and type the code here.")
                .font(.subheadline)
                .foregroundStyle(Tokens.muted.color)
            TextField("Code", text: $code)
                .keyboardType(.numberPad)
                .autocorrectionDisabled()
                .padding(12)
                .overlay(
                    RoundedRectangle(cornerRadius: Tokens.radiusControl)
                        .stroke(Tokens.line.color, lineWidth: 1.5)
                )
            Button("Link with code") {
                Task { await store.link(code: code) }
            }
            .buttonStyle(MainButtonStyle())
            .disabled(code.count < 4)
        }
    }

    private func timeText(_ seconds: TimeInterval) -> String {
        let total = Int(seconds)
        return String(format: "%02d:%02d left", total / 60, total % 60)
    }
}

private struct MainButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .frame(maxWidth: .infinity, minHeight: 48)
            .foregroundStyle(Tokens.actionInk.color)
            .background(
                (configuration.isPressed ? Tokens.actionPressed : Tokens.action).color,
                in: RoundedRectangle(cornerRadius: Tokens.radiusControl)
            )
    }
}

private struct QuietButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .frame(maxWidth: .infinity, minHeight: 48)
            .foregroundStyle(Tokens.ink.color)
            .background(
                configuration.isPressed ? Tokens.selected.color : Color.clear,
                in: RoundedRectangle(cornerRadius: Tokens.radiusControl)
            )
            .overlay(
                RoundedRectangle(cornerRadius: Tokens.radiusControl)
                    .stroke(Tokens.line.color, lineWidth: 1.5)
            )
    }
}

private extension View {
    func panel() -> some View {
        padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Tokens.surface.color, in: RoundedRectangle(cornerRadius: Tokens.radiusPanel))
            .overlay(
                RoundedRectangle(cornerRadius: Tokens.radiusPanel)
                    .stroke(Tokens.line.color, lineWidth: 1)
            )
    }
}
