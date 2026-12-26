# EM Evidence | Cardiac Arrest & ROSC: fixes made from the review

**26 December 2026.** Source: `docs/perplexity-review-astra.md` (22 findings). There is no `perplexity-security-*.md` file in `docs/`, so no security report was worked through.

**Result:** all 16 bug findings (B01 to B16) were real and are fixed. All 6 clinical findings (C01 to C06) describe the code correctly but need your decision; no clinical rule was changed for them. None was "not real". Nothing has been committed, pushed or deployed.

## Please check these first

These fixes change how the tool behaves for someone who already uses it.

1. **Nothing is pre-selected except VBG (B01).** Airway, breath sounds, pupils, GCS, witnessed status and "For further resuscitation?" start blank, and the note says "Not recorded" until they are answered.
2. **ROSC before arrival must now be ticked (B01).** Leaving both timeline boxes blank used to mean "ROSC before arrival". Now tick "ROSC Achieved" on its own. A line under the boxes says so.
3. **MIRACLE² shows no score until all seven items are answered (B01, B10).** Before that it reads "Incomplete: x of 7 answered". The points, cut-offs and percentages are unchanged. An old test expected a blank form to score 2 (low risk), so this reverses something that was written down as intended.
4. **"Shocks (ED/Total)" is now "Shocks (ED only)" (B06).** The note already called this number ED shocks. The note adds the total when both counts are known.

## Bug findings

"Sure" means how sure I am that the fault was real and that the fix works. All page fixes are in `index.html`; B15 and B16 are in `sw.js`. Tests are named by finding id.

| ID | Severity | Status | What changed | Test | Sure |
|---|---|---|---|---|---|
| B01 | High | Fixed | No pre-selected findings or decision; the note says "Not recorded". Bystander CPR is now No / Yes instead of a tick box, so "No" can be told from "not asked". Zero is kept apart from blank. | `note.test.mjs` (3 tests) | High |
| B02 | High | Fixed | Once the note is edited, the form no longer overwrites it. A notice appears, with a button to rebuild the note. Copying asks first if the form has changed since the edit. | `note.test.mjs` | High |
| B03 | High | Fixed | No ROSC time or downtime in the note while ROSC is not ticked, and no timeline while it is hidden. Entries stay in the form and return if re-ticked. The survey heading says when ROSC has not been achieved. | `note.test.mjs` | High |
| B04 | High | Fixed | A pre-hospital adrenaline count above 0 answers "Adrenaline Given" as Yes. Blank or 0 does not mean No, as it may have been given in the ED. If someone then answers No by hand, the note points out the mismatch. | `note.test.mjs` | High |
| B05 | High | Fixed | The oxygen setting is in the note for ABG as well as VBG, labelled "FiO2 / O2 flow". | `note.test.mjs` | High |
| B06 | High | Fixed | See point 4 above. | `note.test.mjs` | High |
| B07 | High | Fixed | MAP is worked out only from a complete reading with systolic above diastolic, and is marked "(calculated)". A bad reading shows "[check: ...]". Words such as "unrecordable" are still accepted. | `note.test.mjs` | High |
| B08 | Medium | Fixed | The field asks for "number of doses, not mg". The note says the mg amount was not recorded. A count over 20, such as 300, is flagged. | `note.test.mjs` | High |
| B09 | Medium | Fixed | Downtime clears when either time is removed, 0 minutes is shown, and an assumed next day is stated on screen and in the note. | `note.test.mjs` | High |
| B10 | Medium | Fixed | Numbers that cannot be right get a red border, show "[not valid: ...]" in the note and are not scored. | `note.test.mjs` | High |
| B11 | Medium | Fixed | Typed text is treated as text, not markup. Line breaks survive copying. | `note.test.mjs` | High for the copied content; not pasted into a real record system |
| B12 | Medium | Fixed | Drug rows stack on narrow phones and the number boxes keep their width. | `access.test.mjs` | High in Chromium at 320 px; not tried with enlarged text or on a real phone |
| B13 | Medium | Fixed | Every field has a name and every group of choices says what it is about. | `access.test.mjs` | High for the names; not tried with TalkBack |
| B14 | Medium | Fixed | A dark outline shows keyboard focus on the hidden radios and tick boxes. | `access.test.mjs` | High |
| B15 | High | Fixed | A new offline version installs only if every local file was saved. If not, the last working copy stays. Only this app's old copies are deleted. Offline version is now v3. | `offline.test.mjs` | High |
| B16 | Medium | Fixed | On a server error (500 or above) the saved copy opens. Pages that are not part of the app still show the error. | `offline.test.mjs` | High |

The entry limits for B08 and B10 are there to catch typing slips and are not clinical limits: age 0 to 120 in whole years, saturation 0 to 100%, pH 6 to 8, whole-number counts, amiodarone doses 0 to 20, and no negative values except base excess. Please say if any would block a genuine value.

Parts of the review's suggestions I left out:

- **B05:** FiO2 and flow still share one box.
- **B08:** there is no box for the amount in mg.
- **B16:** there is no on-screen "offline copy" message.

## Clinical findings that need your decision

I confirmed each behaviour in the code (high confidence). I did not re-check the guideline sources the review cites.

| ID | Severity | Status | Behaviour today | Decision needed |
|---|---|---|---|---|
| C01 | High | Needs owner decision | Age 5 still shows adult adrenaline 1 mg, MIRACLE² and adult blood pressure targets. | Should the tool be labelled adult only, and what should happen when a child's age is entered? From what age? |
| C02 | High | Needs owner decision; missing-data part fixed under B01 | Once all seven items are answered, a score appears even with GCS 15, ongoing arrest or a non-cardiac cause. The "do not use this score alone" warning is not in the copied note. | Which patients should get no score, and should the warning go in the note? |
| C03 | High | Needs owner decision | PEA then VF removes the non-shockable point, pre-hospital rhythms never count, and "Changing Rhythms" is always answered by hand. An existing test expects this. | Should the tool record one first rhythm, including the ambulance rhythm, and score changes separately? |
| C04 | High | Needs owner decision | A VBG or repeat pH below 7.20 scores the pH point. VBG is still pre-selected, even with no gas entered. | Should only the first arterial pH score, and should the gas type start blank? |
| C05 | High | Needs owner decision; eased by B01 | GCS no longer defaults to 15 and shows "incomplete" if a part is blank, but there is no "not testable" option for an intubated or paralysed patient. | Add NT to each part, with a reason and no total? |
| C06 | Medium | Needs owner decision | "Prevent fever (≤ 37.5 °C) for 36 to 72 h" does not say it is for patients who remain comatose. The review says the linked RCUK chart gives "at least 72 h". | Agree the wording and duration. |

## Files changed

- `index.html`: B01 to B14
- `sw.js`: B15 and B16
- `tests/note.test.mjs`, `tests/access.test.mjs`, `tests/offline.test.mjs`: new
- `tests/helpers.mjs`: a helper that answers all seven MIRACLE² items
- `tests/tool.test.mjs`: the score tests and the GCS/MAP test now answer all seven items first, and the downtime test ticks ROSC. Every expected score and sum is unchanged, except that the "score 2" test no longer uses a blank form.
- `docs/perplexity-fixes.md`: this file

This project has no database security rules, so nothing needs publishing separately.

## Final test and build results

- **Fixed code:** `npm test`, 28 of 28 passed, none skipped.
- **Original code with the new tests:** 18 of 28 failed, which are the 18 tests for B01 to B16. The other 10 passed: the 9 existing tests as updated, and a check that a normal install opens offline.
- **Before any change:** the original 9 tests passed 9 of 9.
- **Build:** the project has no build step or lock file, so there was nothing to build or install. `tailwind.bundle.css` was not regenerated.
- **By eye:** I looked at screenshots of the top of the page at 320 px and 1280 px, and of the blood gas and MIRACLE² sections at 1280 px. Remote fonts and the logo were blocked in these.
- **Not tested:** real phones, screen readers, other browsers, the live site, or pasting into a clinical record system.
