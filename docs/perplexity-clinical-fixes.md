# EM Evidence | Cardiac Arrest & ROSC: clinical wording fixes

**26 December 2026.** Draft for the owner's review. Nothing has been committed, pushed or deployed.

**Inputs:** `docs/perplexity-review-astra.md` (22 findings) and `docs/perplexity-clinical-adjudication-gemini.md` (second check of C01 to C05).

**Result:** 5 findings changed (C01 to C05). 17 not changed (C06 and B01 to B16), because the second check did not cover them. I opened every source linked below on 26 December 2026.

## Please check these first

1. **Three of the fixes are more than wording.** The second check asked for these, because new words alone would not match the paper.
   - **C03:** the first rhythm is now a single choice, with a new "Later Rhythm(s)" row under it.
   - **C04:** a VBG pH no longer answers the MIRACLE² pH item. VBG is still pre-selected, so the score stays "Incomplete" until ABG is chosen or the pH item is answered by hand.
   - **C05:** the GCS lists have a new "NT" choice.
2. **MIRACLE² still gives a number for patients it should not be used for (C01, C02).** I added warnings but did not block the score. A child's note therefore says "Do not apply MIRACLE²" and can still show a risk percentage further down. The same applies to GCS 15, ongoing arrest and non-cardiac causes. **Decision needed:** should the score be hidden for these patients? I would hide it, at least for under 18s.
3. **An existing test was replaced (C03).** It expected a later VF to remove the non-shockable point, which contradicts the paper.

## Clinical findings

"Sure" means how sure I am that the new words match the source.

| ID | Second check | Status | Old on-screen words | New on-screen words | Source and section | Sure |
|---|---|---|---|---|---|---|
| C01 | Real but overstated | **Changed** | 1. Heading: "Cardiac Arrest & ROSC"<br>2. "Adrenaline (1mg)"<br>3. "RCUK 2025 Bundle"<br>4. No message for a child's age | 1. "Adult Cardiac Arrest & ROSC (18+ years)"<br>2. "Adrenaline (adult 1 mg doses)"<br>3. "RCUK 2025 Adult Bundle"<br>4. Under 18, on screen and in the note: "Adult tool only: follow RCUK 2025 Paediatric Life Support (adrenaline 10 micrograms/kg IV/IO, max 1 mg; post-ROSC systolic BP and MAP above the 10th centile for age). Do not apply MIRACLE²." | [RCUK 2025 Paediatric Life Support](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/paediatric-basic-life-support-guidelines): advanced life support (adrenaline dose) and post-resuscitation care ("above the 10th percentile for the child's age").<br>[Pareek et al. 2020](https://academic.oup.com/eurheartj/article/41/47/4508/5878044), Methods, development cohort: "all patients over the age of 18 years". | High for the dose, blood pressure and study age. Moderate for 18 as the cut-off (see below). |
| C02 | Real but overstated | **Changed** | 1. MIRACLE² panel: began "Risk of poor neurological outcome…"<br>2. Note: "…at 6 months; not part of RCUK 2025)" | 1. Now begins: "Only for adults over 18 with an out-of-hospital arrest of presumed cardiac cause, ROSC before arrival and GCS below 15 on arrival. The study excluded obvious non-cardiac causes (e.g. trauma, drowning, overdose)." The rest is unchanged.<br>2. "…not part of RCUK 2025; do not use alone to limit treatment; RCUK neuroprognostication is multimodal and not before 72 h after ROSC)" | [Pareek et al. 2020](https://academic.oup.com/eurheartj/article/41/47/4508/5878044), Methods, development cohort (who was included and excluded).<br>[RCUK 2025 Post-resuscitation care](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/post-resuscitation-care-guidelines), Predicting neurological outcome: "No single predictor is 100% accurate." The 72 h limit is under Multimodal prognostication.<br>[BCIS focus group 2026](https://www.icrjournal.com/articles/five-practical-considerations-management-out-hospital-cardiac-arrest-reflections-british), section 2: not a "stand-alone determinant of care limitation". | High |
| C03 | Confirmed | **Changed** | 1. "Initial Rhythm(s)" (tick any number)<br>2. "Non-shockable Rhythm"<br>3. "Changing Rhythms (≥2)"<br>4. Note: "Initial Rhythms:" | 1. "First Documented Rhythm (include pre-hospital)" (choose one), then "Later Rhythm(s)" (tick any number)<br>2. "Initial Non-shockable Rhythm"<br>3. "Changing Rhythms (≥2 of VF/PEA/asystole in one ROSC cycle)"<br>4. Note: "First Documented Rhythm: … \| Later Rhythms: …"<br>Scoring: only the first rhythm sets the point, so PEA then VF keeps it. | [Pareek et al. 2020](https://academic.oup.com/eurheartj/article/41/47/4508/5878044): Table 3 and Predictors of outcome. The initial rhythm and changing rhythms are separate items; changing means two of the three rhythms "in a single ROSC cycle". | High |
| C04 | Real but overstated | **Changed** | 1. "pH < 7.20"<br>2. No text by the blood gas pH | 1. "Admission ABG pH < 7.20 (within 30 min of arrival)"<br>2. "MIRACLE² uses the admission ABG pH (within 30 min of arrival). A VBG pH is not scored. If this is a later ABG, correct the MIRACLE² pH answer by hand."<br>Scoring: only an ABG pH fills in this item. | [Pareek et al. 2020](https://academic.oup.com/eurheartj/article/41/47/4508/5878044): Data collection (first arterial gas, within 30 min of arrival) and Discussion (later samples may make the score perform worse). | High that the study used early arterial gases. The paper does not test venous pH, so how much a VBG would change the score is unknown. |
| C05 | Real but overstated | **Changed** | 1. GCS lists: "--" and numbers only<br>2. No help text<br>3. Note: a total, or "incomplete" | 1. "NT" added to Eyes, Verbal and Motor<br>2. "If a response cannot be tested (e.g. intubation, sedation, paralysis), choose NT (not testable), not 1. No total is given when any part is NT."<br>3. Note: for example "GCS not summed (E2 V NT M4)" | [Glasgow Coma Scale FAQ](https://www.glasgowcomascale.org/faq/), questions 1 and 7: "Do not use number '1' to record missing component".<br>[GCS assessment aid](https://www.glasgowcomascale.org/downloads/GCS-Assessment-Aid-English.pdf): NT is listed for all three parts. | High |
| C06 | Not covered | **Not changed:** the second check left it out of scope, so it has no verdict | "Prevent fever (≤ 37.5 °C) for 36 to 72 h" | None | The [RCUK 2025 page](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/post-resuscitation-care-guidelines), Temperature control, supports 36 to 72 h, but only for patients who remain comatose. | High that the comatose limit is missing. I did not open the linked RCUK chart, which the first review says gives a different duration. |

## Bug findings

| ID | Status |
|---|---|
| B01, B02, B03, B04, B05, B06, B07, B08, B09, B10, B11, B12, B13, B14, B15, B16 | **Not changed:** these are bugs, not clinical wording, and the second check did not cover them. `docs/perplexity-fixes.md` records all 16 as already fixed. Their tests still pass. |

## Owner's settled decision

| Decision | Status |
|---|---|
| No atropine after heart transplant | **Not changed: owner's settled decision.** Neither review raised it. This tool does not advise atropine for bradycardia anywhere, so there is no place where the warning belongs. The only mention is the example text in the pre-hospital "Other drugs (e.g. Calcium, Atropine)..." box, which records what was already given. |

## Points for your judgement

- **C01, the age of 18:** the notice shows for ages 0 to 17. RCUK describes paediatric patients as 0 to 18 years and says to use the adult algorithm if the rescuer thinks the person is an adult. The MIRACLE² study says "over" 18. An 18-year-old is a grey area.
- **C01, the adult checklist:** the adult blood pressure target can still be ticked for a child. The note will carry the adult-only notice.
- **C03, pulseless VT:** the paper names only VF, PEA and asystole for changing rhythms, so the label does too. It does not say how to count pVT.
- **C03, pre-hospital rhythms:** ticking one in the pre-hospital card still does not score, because those boxes do not say which came first. The label asks for the first rhythm to include pre-hospital.
- **C03, changing rhythms:** still answered by hand, because the tool cannot tell whether rhythms fell in the same ROSC cycle.
- **C04, repeat gases:** the tool cannot tell a first ABG from a later one. It relies on the user reading the new line.

## Tests

- **Project tests:** `npm test`, 32 of 32 passed, none skipped (28 of 28 before the changes).
- **New tests in `tests/tool.test.mjs`:** one each for C01 to C05. The C03 test replaces the old rhythm test. All five fail on the original page, as they should.
- **`tests/helpers.mjs`:** the helper that fills in all seven MIRACLE² items now chooses ABG first.
- **Build:** the project has no build step or lock file, so there was nothing to build or install.
- **By eye:** I looked at the changed cards at 320 px and 1280 px wide in Chromium. None of the new text is cut off and the page does not scroll sideways.
- **Not tested:** real phones, screen readers, other browsers or the live site.

## Files changed

- `index.html`
- `tests/tool.test.mjs`
- `tests/helpers.mjs`
- `docs/perplexity-clinical-fixes.md` (this file)

## Source check by Claude (26 Dec 2026)

Every cited source was read before publishing, and every change matches: RCUK 2025 Paediatric Life Support (adrenaline 10 mcg/kg, BP above the 10th percentile), Pareek et al. 2020 (adults over 18, OHCA with ROSC, obvious non-cardiac causes and GCS 15 excluded; changing rhythm = 2 of VF/PEA/asystole in one ROSC cycle; index arterial gas within 30 min), RCUK 2025 post-resuscitation care (multimodal prognostication at 72 h or later) and the GCS FAQ (use NT, not 1, and give no total). Nothing dropped.
