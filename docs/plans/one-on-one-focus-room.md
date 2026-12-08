# Plan: one-on-one Focus room with a rotating partner

Status: go given by Jonas 2026-12-07 ("Kannst du das implementieren?", all permissions).

- Feedback: clicking a Focus room with one person and then seeing five people is confusing. The room becomes one-on-one.
- Body Doubling card: one face, "Study quietly with <name>, one on one", the same "Start focus" button.
- Course page: the "Classmates studying" list (Alex, Sam) becomes one "Focus room" row with one person and "Join room".
- Room: only the partner and "You", two large tiles (side by side on wide screens, stacked on phones).
- Rotation through the people we have: next hour, another course, or a new visit to a Focus room button brings a different person.
- No new dependency, no server change. ADR 0071.
- Update (go 2026-12-07): course pages list all classmates, one Online with "Join room", the rest Offline; who is online
  differs per course and changes hourly. The demo room countdown drops from 75 to 20 seconds.
