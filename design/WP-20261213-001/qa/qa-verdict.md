# QA verdict — WP-20261213-001 (manual, local)

Verdict: PASS_WITH_RISKS
Date: 2026-12-13
Note: this is NOT the Quality Review snapshot. design/WP-20261213-001/qa/quality-review.json is produced only by the Quality service (flagridge_quality_review), which is not packaged (QUALITY_PACKAGE_MISSING). GIT_QUALITY_SNAPSHOT_MISMATCH stays open until that review is run.

## Method (independent of Developer report)
- Source read: src/domain, src/state, src/ui, main.ts.
- tsc --noEmit, vite build, vitest (138 green) re-run; not treated as proof.
- Own probe (vite-node): all 12 zodiac boundaries both sides, 29 Feb, weekday/addDays, age (incl. 29 Feb birth), birth-date validation, streak (gaps, weekly schedule, unmarked today), LocalStorageStorage on 11 corrupt inputs and throwing getItem/setItem — all OK.
- Real browser (Chrome, built bundle, vite preview): drove profile, habits, marking, calendar, reload via DOM events.

## Matrix
| Req | Result | Evidence |
|-----|--------|----------|
| E1-FR1 AC-1..6 | PASS | 1990-03-21 -> age 36, Овен; future/30 Feb messages, nothing saved (localStorage null); interests shown; empty-profile invitation on first open |
| E1-FR2 AC-1..5 | PASS | daily + Mon-only habits; Mon habit absent on Sunday; empty title message; day before createdOn shows nothing; empty state |
| E1-FR3 AC-1..5 / E1-BR1 | PASS | today and past (12-08) marked only on own day; future day rejected with message, marks unchanged; unscheduled not listed |
| E1-FR4 AC-1..5 | PASS | none/partial/all cells; month nav; day select; streak 4 with today unmarked, 5 after past mark; empty history message |
| FEAT-PERSIST (ADR-002) | PASS | reload: profile, form values, habits, mark, streak, calendar state all restored; corrupt storage -> empty state |

## Findings / risks
1. LOW defect: stale error text in the day tile ("Будущие дни отмечать нельзя.") stays visible after switching to a past day (dayList.ts keeps `message` until a successful mark). Does not break an AC.
2. LOW: any store notification re-renders all tiles, wiping unsaved form input (e.g. typed habit title lost when clicking a calendar day).
3. MEDIUM, process: Q-1 (interest topic list unconfirmed by BA) must be closed before acceptance; Q-6 (no FR for persistence; plan.md/CR-007 not updated).
4. Not verified: deployed environment, narrow-screen layout, test-suite quality itself (tests not audited line by line).
