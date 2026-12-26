# EM Evidence | Cardiac Arrest & ROSC review

| ID | Finding | Type | Severity | Confidence |
|---|---|---|---|---|
| B01 | Untouched form records an assessment and a resuscitation decision | Bug | High | High |
| B02 | A correction to the editable note can disappear without warning | Bug | High | High |
| B03 | A recorded ROSC time survives “ROSC has not yet been achieved” | Bug | High | High |
| C01 | Adult drug and blood pressure prompts remain active for a child | Clinical | High | High |
| C02 | MIRACLE² reports risk before the case or inputs are eligible | Clinical | High | High |
| C03 | A later rhythm cancels the initial rhythm point | Clinical | High | High |
| B04 | A recorded adrenaline dose still leaves “Adrenaline Given” at No | Bug | High | High |
| C04 | A venous or repeat pH can set the admission arterial pH point | Clinical | High | High |
| C05 | GCS forces a numeric result for untestable responses | Clinical | High | High |
| B05 | Selecting ABG removes the oxygen setting from the note | Bug | High | High |
| B06 | A total shock count is relabelled as ED shocks | Bug | High | High |
| B07 | Malformed blood pressure produces a plausible numeric MAP | Bug | High | High |
| B08 | Amiodarone dose and count are indistinguishable on entry | Bug | Medium | High |
| B09 | Clearing a time leaves the old downtime; zero disappears | Bug | Medium | High |
| B10 | Invalid numbers reach the note and score | Bug | Medium | High |
| B11 | Text disappears or lines run together in the copied note | Bug | Medium | High |
| B12 | The amiodarone field cannot show one digit at 320 px | Bug | Medium | High |
| B13 | Drug, timeline and score controls lack meaningful accessible names | Bug | Medium | High |
| B14 | Keyboard focus disappears on clinical toggles | Bug | Medium | High |
| B15 | A failed precache activates and removes the working offline copy | Bug | High | High |
| B16 | An HTTP 503 bypasses the working offline copy | Bug | Medium | High |
| C06 | Fever prevention loses its coma qualifier and conflicts with the linked chart | Clinical | Medium | High for discrepancy; moderate for impact |

**26 December 2026 · Revision `0d08e5e` · 22 findings: 13 high, 9 medium.** The main risk is a credible-looking note containing observations or decisions that were not entered, or a risk group calculated from different data than the handover. Severity reflects potential consequences if copied or learnt from, not observed patient harm. Confidence refers to the reproduced behaviour or source comparison. Each entry gives the source file and line numbers at the reviewed revision.

## Verification

- **Existing suite:** `node --test tests/*.test.mjs` passed 9/9 with no skips. The helper opens a file with HTTP(S) blocked and service workers disabled (`tests/helpers.mjs:16–25`). This tests local page operation, not an installed app. Two passing expectations preserve unsafe behaviour: the initial score and the mixed-rhythm rule (`tests/tool.test.mjs:16–21,61–67`).
- **Additional checks:** Used synthetic cases in local Chromium 159 with the project helpers. Checked the displayed and exported score and band for all 64 manual binary combinations at each of three age bands (192/192 correct), and all 120 numeric GCS combinations (120/120 correct). Checked keyboard focus, Chromium's accessibility tree, layouts at 320, 360, 375 and 412 CSS pixels, and a 320 × 568 mobile touch context. External assets were blocked.
- **Offline and copy:** Used an isolated loopback server, synthetic caches and controlled HTTP failures with the actual worker. A complete install reopened offline with HTTP 200 and working local styles. Inspected both clipboard representations in memory, not the system clipboard or a clinical record system. No production app was contacted.

## Clinical record and event sequence

### B01. Untouched form records an assessment and a resuscitation decision

**Bug · High · High confidence · `index.html:445–446,483–508,532–540,546–556,572–596,613,691–692`.** On first load, with neither timeline box ticked, the note says ROSC occurred before arrival. It also records unwitnessed arrest, no bystander CPR, zero shocks and drugs, a patent airway, clear chest, GCS 15, equal non-reactive pupils and “Further Resus: YES”. None needed an assessment or affirmative choice. An unrecorded decision is not the same as a documented decision.

**Fix:** Start unknowns as unset, distinguish “no” and zero from missing, and require explicit arrival status and resuscitation-plan confirmation. Omit or mark unassessed findings and review unresolved items before copy. Do not default to “No” instead.

### B02. A correction to the editable note can disappear without warning

**Bug · High · High confidence · `index.html:472,523–527,613–617,795–797,879–888`.** After selecting No, I changed “Further Resus: NO” in Generated Note to “PENDING REVIEW”, then entered a heart rate. The note reverted to NO. The next copy uses that regenerated text. This affects any manual amendment, not just that line.

**Fix:** Make the preview read-only with corrections in the source fields, or keep an explicit edited draft and require reconciliation before regenerating or copying.

### B03. A recorded ROSC time survives “ROSC has not yet been achieved”

**Bug · High · High confidence · `index.html:548–569,571–576,702–717,810–815`.** With both timeline boxes selected, enter 10:00 collapse and 10:30 ROSC. Untick ROSC: the note denies ROSC but still records ROSC at 10:30 and 30 minutes of downtime. Unticking arrest on arrival hides the timeline but still exports its times, rhythms and ED shock count. Only the re-arrest flag is reset.

**Fix:** Represent the arrest episode and ROSC status explicitly. On a status change, reconcile incompatible data before output, keeping a recoverable draft rather than silently deleting work. Do not render a completed post-ROSC assessment for an ongoing arrest.

## Clinical scope and scoring

### C01. Adult drug and blood pressure prompts remain active for a child

**Clinical · High · High confidence · `index.html:135,169–170,218–219,401–411,431,732–740,865–873`.** Entering age 5 leaves “Adrenaline (1mg)”, an active MIRACLE² estimate and a selectable adult SBP >100 mmHg / MAP >60–65 mmHg plan. There is no adult-only gate. The drug field records previous doses rather than prescribing one, but its fixed unit is inappropriate here. [RCUK paediatric life support, cardiac arrest and post-resuscitation care](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/paediatric-basic-life-support-guidelines) uses 10 micrograms/kg IV/IO adrenaline (maximum 1 mg) and targets both systolic and mean pressures above the tenth centile for age. The [original MIRACLE² population](https://academic.oup.com/eurheartj/article/41/47/4508/5878044) was over 18.

**Fix:** Label the tool adult-only before data entry. For children, suppress adult-specific prompts, score and plan export and direct users to paediatric guidance. Apply the score's own eligibility criteria independently.

### C02. MIRACLE² reports risk before the case or inputs are eligible

**Clinical · High · High confidence · `index.html:401–412,497,502–507,611–613,635–640,676–677,733–754`; `tests/tool.test.mjs:16–21,103`.** A blank form gives 2 points and 5.6% despite missing age, pH and initial rhythm. It assumes unwitnessed arrest and absent pupil responses, while other unknowns contribute zero. The estimate also remains with GCS 15 or ongoing CPR. [Pareek et al., Methods and risk groups](https://academic.oup.com/eurheartj/article/41/47/4508/5878044) studied selected adult OHCA patients with community ROSC and excluded GCS 15 on arrival and obvious non-cardiac causes such as trauma or overdose. The percentages are development-cohort group rates, not a validated individual prediction in these cases. The on-screen warning against using the score alone is absent from the note immediately beside the further-resuscitation decision.

**Fix:** Require confirmation of applicability and all seven variables, including explicit negative answers. Show “incomplete” or “outside studied population” instead of a number when appropriate. Preserve the cohort description and the [RCUK multimodal prognostication safeguard](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/post-resuscitation-care-guidelines) in any export. Keep early risk stratification separate from treatment limitation, as the [British Cardiovascular Intervention Society discussion](https://www.icrjournal.com/articles/five-practical-considerations-management-out-hospital-cardiac-arrest-reflections-british) advises.

### C03. A later rhythm cancels the initial rhythm point

**Clinical · High · High confidence · `index.html:230–232,280–281,657–660,757–773`; `tests/tool.test.mjs:61–67`.** Pre-hospital PEA alone does not set the point. In “Initial Rhythm(s)”, selecting PEA then VF changes the displayed score from 3 to 2, not 3 to 4 for that sequence in one ROSC cycle. The initial point is removed and “Changing Rhythms” remains No. The label “≥2” does not explain which rhythms or whether separate arrests count. [Pareek et al., model development](https://academic.oup.com/eurheartj/article/41/47/4508/5878044) assigns separate points for an initially non-shockable rhythm and any two of VF, PEA and asystole within a single ROSC cycle.

**Fix:** Capture one first documented rhythm, including the ambulance rhythm. Record changes within the same episode separately, not by checkbox order or the presence of any shockable rhythm. Test PEA then VF, VF then PEA and separate episodes. Replace the existing mixed-rhythm expectation.

### B04. A recorded adrenaline dose still leaves “Adrenaline Given” at No

**Bug · High · High confidence · `index.html:218–219,637,661,782–788,803–807`.** Entering one pre-hospital dose produces “Adrenaline x1” but does not add the two points for any intra-arrest adrenaline specified by [Pareek et al.](https://academic.oup.com/eurheartj/article/41/47/4508/5878044). In a combined test (55 years, unwitnessed, non-reactive pupils, ABG pH 7.25, PEA then VF, changing rhythms confirmed, one dose), the tool gave 3, intermediate, instead of 6, high. Manually restoring the initial rhythm point and adrenaline changed it to 6. The arithmetic works; the data supplied to it do not.

**Fix:** A positive intra-arrest count should set Yes, with an explicit route to record ED-only administration. Blank is unknown. Reconcile contradictory manual answers rather than parsing free text or overwriting corrections silently.

### C04. A venous or repeat pH can set the admission arterial pH point

**Clinical · High · High confidence · `index.html:382–389,659,750–755,853`.** VBG is the default. In VBG mode, changing 7.20 to 7.19 adds one point. Switching from ABG to VBG retains the point, and replacing the initial gas also changes the score. The threshold is correct, but [Pareek et al., data collection and limitations](https://academic.oup.com/eurheartj/article/41/47/4508/5878044) used arterial gases within 30 minutes of arrival and explicitly cautioned about later measurement. This does not establish equivalent calibration for a venous or later sample.

**Fix:** Store the index arterial pH and sample time separately. Do not silently score a VBG or replace the admission value with a repeat gas. Display an unresolved input where the specified sample is unavailable.

### C05. GCS forces a numeric result for untestable responses

**Clinical · High · High confidence · `index.html:300–302,336–338,497,594–595,680–689,850`.** Selecting ETT still gives GCS 15 (E4 V5 M6). There is no way to record an untestable verbal response or paralysis affecting motor assessment. The [Glasgow Coma Scale team's FAQ, question 1](https://www.glasgowcomascale.org/faq/) advises NT rather than 1 for an untestable response and no summed score if any component is NT. The [structured assessment aid](https://www.glasgowcomascale.org/downloads/GCS-Assessment-Aid-English.pdf) allows NT on all three components.

**Fix:** Start components unassessed, add NT and the reason, and show a total only for three tested responses. Distinguish a time-stamped pre-intubation assessment from the current examination.

## Calculations, documentation and copying

### B05. Selecting ABG removes the oxygen setting from the note

**Bug · High · High confidence · `index.html:382–388,604–606,835,853`.** Entering 60% displays “FiO2: 60%” for a VBG. Selecting ABG leaves the value in the input but removes it from the generated note. The field also invites a flow rate and labels either input as an inspired fraction.

**Fix:** Export oxygen support for both sample types. Separate FiO₂ (%) from device and flow (L/min) and preserve units.

### B06. A total shock count is relabelled as ED shocks

**Bug · High · High confidence · `index.html:209–210,284–285,539,569,805,814`.** With two pre-hospital shocks and three cumulative shocks entered under “Shocks (ED/Total)”, the note reports two pre-hospital and three ED shocks, implying five. [RCUK adult ALS, antiarrhythmic drugs](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines) distinguishes three and five total shocks for VF/pVT drug timing. This is a documentation fault, not an automated dosing calculation.

**Fix:** Use explicitly separate pre-hospital and ED-only counts and calculate the total when both are known. If taking a cumulative handover, label it as such without inferring an ED count from missing data.

### B07. Malformed blood pressure produces a plausible numeric MAP

**Bug · High · High confidence · `index.html:326–327,583–590`.** Entering `120/6O` (letter O) gave MAP 44 because the numeric prefix 6 was accepted. `90/120` produced 110 and `120/60/40` produced 80. Correctly formatted `120/60` gave 80, in line with the [RCEMLearning MAP formula](https://www.rcemlearning.co.uk/modules/diagnosis-of-shock/lessons/clinical-assessment-and-risk-stratification-51/topic/blood-pressure/).

**Fix:** Validate both complete values and their order before calculating. Avoid a derived result on invalid input, identify estimated versus measured MAP and keep an explicit measured value authoritative.

### B08. Amiodarone dose and count are indistinguishable on entry

**Bug · Medium · High confidence · `index.html:215–224,540,806–807`.** The number box says only “Amiodarone” and “#”. A dose entered as 300 becomes “Amiodarone x300”; a count of 2 becomes “x2” with no amount. Unlike the labelled adrenaline field, doses are not interchangeable: [RCUK adult ALS](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines) specifies 300 mg then 150 mg for the relevant VF/pVT indications.

**Fix:** Record actual amounts in mg per administration, with optional timing, or explicitly request a count and a separate total in mg. Do not assume a standard amount was given.

### B09. Clearing a time leaves the old downtime; zero disappears

**Bug · Medium · High confidence · `index.html:565–567,621–633,810–813,845–848`.** After 10:00 to 10:30, clearing ROSC left 30 minutes both on screen and in the note. Matching times showed 0 in the field but blank minutes in the note. Ordinary and midnight-spanning examples passed.

**Fix:** Clear stored and displayed results whenever either time is absent. Render zero distinctly from missing and make the assumed next day visible when crossing midnight.

### B10. Invalid numbers reach the note and score

**Bug · Medium · High confidence · `index.html:170,210,317,389,733–739,751–754,795–805`.** The note accepted −2 shocks, saturation 120% and pH 72. The latter silently scored as not low. The browser accepted `1e2` as an age; integer-prefix parsing recorded age 1 and gave zero age points rather than rejecting the notation or handling 100 consistently.

**Fix:** Validate complete numbers at entry, recalculation and export. Enforce non-negative integer counts, valid percentage bounds and checked pH format and plausibility. Reject ambiguous age notation and flag incomplete data rather than scoring them as normal.

### B11. Text disappears or lines run together in the copied note

**Bug · Medium · High confidence · `index.html:23–35,531–534,614–617,879–888`.** The history `<unknown> interval` lost its first word in the visible and plain-text note because entered text was treated as markup. The two-line plan “Review ECG” then “Call ICU” retained its newline in plain text but ran together when the HTML clipboard fragment was rendered in a normal unstyled container. The preview's whitespace CSS does not accompany the fragment.

**Fix:** Build the fixed formatting separately from user text, using text nodes and explicit line breaks. Derive both clipboard formats from the same content and test literal angle brackets and multiline plans.

## Small screens and accessibility

### B12. The amiodarone field cannot show one digit at 320 px

**Bug · Medium · High confidence in Chromium emulation · `index.html:95–102,216–224`.** At 320 × 568 with touch and mobile mode, the amiodarone input was 21 CSS pixels wide including padding and borders. Its available inner width was 3 pixels for a single “2” requiring 9 pixels. The adjacent adrenaline field was 29 pixels wide overall. The page itself did not overflow horizontally, so a page-width check alone misses this.

**Fix:** Stack the two drug rows on narrow screens. Reserve a non-shrinking numeric area wide enough for the intended value plus padding, and retest with enlarged text.

### B13. Drug, timeline and score controls lack meaningful accessible names

**Bug · Medium · High confidence · `index.html:205–223,266–274,284–287,443–446,664–670`.** Chromium's accessibility tree exposed two spinbuttons named “0”, two named “#”, unnamed time inputs and repeated YES/NO radios without named question groups. The visible text is adjacent but not programmatically associated. A user moving by form control cannot reliably identify which drug, time or question is active.

**Fix:** Associate each label and input with matching `for` and `id`. Give each related radio group a fieldset and legend or equivalent named group. Check names in the accessibility tree and then with TalkBack.

### B14. Keyboard focus disappears on clinical toggles

**Bug · Medium · High confidence · `index.html:19–20,80–83,182–184,240–251,669–670`.** Tabbing reached the witness, arrest-on-arrival and ROSC controls, but focus was on a clipped 1 px input. The visible sibling had no focus-specific indicator. The checked colour shows selection, not where the keyboard is.

**Fix:** Add a distinct focus-visible outline to the visible sibling or wrapper and retain visible native focus for normal controls. Verify Tab, Shift+Tab, arrow keys and Space in both checked and unchecked states.

## Offline resilience

### B15. A failed precache activates and removes the working offline copy

**Bug · High · High confidence · `sw.js:6–32,49–50`.** After a successful initial page load, I returned 503 for both HTML precache requests. The worker activated with CSS but neither HTML entry; offline launch failed with `ERR_FAILED`. In a separate isolated upgrade simulation with synthetic previous-version and unrelated caches, activation deleted both despite the failed fetches. The worker catches every individual installation failure and deletes every cache except its own current name.

**Fix:** Require a complete local shell before activation. Keep optional remote assets best-effort. Preserve the last working version on failure and remove only obsolete caches owned by this app. Regression-test failed upgrades as well as successful installs.

### B16. An HTTP 503 bypasses the working offline copy

**Bug · Medium · High confidence · `sw.js:39–63,87–90`.** From a complete cache, offline navigation returned the app with HTTP 200. Restoring connectivity but serving a prompt 503 returned the error page, with no form. A resolved HTTP error takes the success branch even though the worker has a usable cached document.

**Fix:** For transient server errors on known app-shell resources, prefer a valid cached response and indicate offline or stale status. Preserve other errors rather than masking all non-success responses.

## Post-ROSC checklist

### C06. Fever prevention loses its coma qualifier and conflicts with the linked chart

**Clinical · Medium · High confidence in the wording; moderate confidence in clinical impact · `index.html:418–420,430,865–873`.** The selectable plan says “Prevent fever (≤ 37.5 °C) for 36 to 72 h” even for the default GCS 15. [RCUK's full post-resuscitation guidance, temperature control](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/post-resuscitation-care-guidelines) gives that target and duration for patients who remain comatose. The tool's own [RCUK March 2026 adult algorithm, optimising recovery](https://www.resus.org.uk/sites/default/files/2026-03/RCUK%20G2025%20ADULT%20PRC%20March%20V3.pdf) says “at least 72 h”. The duration is therefore supported by the full text, not a proven arithmetic or transcription error.

**Fix:** Preserve “if still comatose after ROSC” in the checkbox and the copied plan. Identify the source used for duration, flag the difference and agree wording with the local clinical lead rather than silently substituting one duration for the other.

## Other clinical checks

- **Adult ALS, high confidence:** The 1 mg adrenaline entry unit matches standard [RCUK adult ALS](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines). No amiodarone amount, drug interval or shock-energy recommendation is displayed. Calcium and atropine are examples in a prior-drug history field, not instructions to administer them. VF/pVT, PEA/asystole and the eight reversible-cause headings correspond to the [RCUK adult ALS algorithm](https://www.resus.org.uk/sites/default/files/2025-10/Adult%20ALS%20algorithm%202025.pdf); “metabolic” is abbreviated rather than a full electrolyte list (`index.html:218–226,511–512`).
- **Adult post-ROSC targets, high confidence:** SpO₂ 94–98% once reliably measurable, PaCO₂ 4.7–6.0 kPa, SBP >100 mmHg or MAP >60–65 mmHg, 12-lead ECG and glucose control are consistent with the [RCUK chapter](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/post-resuscitation-care-guidelines) and [adult chart](https://www.resus.org.uk/sites/default/files/2026-03/RCUK%20G2025%20ADULT%20PRC%20March%20V3.pdf). The checklist gives targets, not the initial oxygen sequence: RCUK uses 100% or maximum available oxygen until reliable measurement. No numeric glucose target is given in the app. The multimodal warning at ≥72 h concerns final prognostic assessment, not deferral of early examinations. I found no MIRACLE² recommendation in that RCUK chapter (`index.html:411,427–432`).
- **Scores, high confidence:** The seven manual weights, age bands <60 / 60–80 / >80 (0/1/3), strict pH <7.20, two points for any adrenaline, maximum 10 and six-month CPC 3–5 group rates of 5.6% (0–2), 55.4% (3–4) and 92.3% (≥5) match the [cited derivation paper](https://academic.oup.com/eurheartj/article/41/47/4508/5878044). The numeric GCS component ranges and sums match the [Glasgow assessment aid](https://www.glasgowcomascale.org/downloads/GCS-Assessment-Aid-English.pdf) and [NICE NG232's GCS definition](https://www.nice.org.uk/guidance/ng232/chapter/Recommendations). NICE here corroborates the scale, not a post-arrest pathway. Measured MAP overrode calculated MAP as intended (`index.html:514,583–595,635–640,680–689,732–754`).

## Areas not checked

- Physical Android devices, TalkBack, other screen readers, real soft keyboards, iOS, other browser engines and a full WCAG audit. Remote fonts and the remote logo were not loaded.
- Live hosting, the separate ALS tool, real PWA installation or eviction on a handset, production cache contents, and actual paste into an NHS record system. The offline results apply to the local isolated tests described above.
- Patient outcomes, local trust protocols, clinical validation of MIRACLE² in additional populations, or treatment decisions. No restricted TOXBASE content or private prescribing systems were accessed. There was no separate local toxicology, diabetes or drug-dosing algorithm to assess beyond the displayed fields and recommendations.
