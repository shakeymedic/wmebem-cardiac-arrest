# Independent Clinical Adjudication: EM Evidence Cardiac Arrest & ROSC

**Reviewed document:** `docs/perplexity-review-astra.md` (which audited revision `0d08e5e`)  
**Audited codebase state:** Current working tree (`HEAD` at `8e53baa`, `index.html` and `tests/tool.test.mjs`)  
**Scope:** Every finding marked Clinical and rated Critical or High (`C01`–`C05`; 0 Critical, 5 High). Finding `C06` (Clinical, Medium) and findings `B01`–`B16` (Bug) are outside scope.  
**Context:** Educational and documentation aid for trained UK emergency medicine clinicians, not a medical device.

## Summary

### Counts by verdict

| Verdict | Count | Finding IDs |
|---|---|---|
| CONFIRMED | 1 | C03 |
| REAL BUT OVERSTATED | 4 | C01, C02, C04, C05 |
| WRONG | 0 | None |
| CANNOT VERIFY | 0 | None |

### Urgent items (could plausibly harm a patient now)

None (0 urgent items). All five findings are rated **important** (`C01`, `C02`, `C03`, `C04`) or **minor** (`C05`) for a trained clinician using an educational aid in a UK emergency department. None would plausibly cause immediate patient harm on its own, though `C03` is a confirmed active scoring defect that silently miscalculates MIRACLE² and is preserved by the existing test suite.

### Note on codebase drift since `0d08e5e`

Commit `8e53baa` modified `index.html` and `tests/tool.test.mjs` after `docs/perplexity-review-astra.md` was written. Line numbers have shifted throughout `index.html`, and two major default-value claims in `C02` (blank form scoring 2 / 5.6%) and `C05` (selecting ETT defaulting to GCS 15) are no longer present in the current files. All verdicts below adjudicate the current files.

---

## C01 — Adult drug and blood pressure prompts remain active for a child

**Astra rating:** Clinical · High · High confidence

### 1. Current code check
- **Matches claim:** Yes (line numbers shifted since `0d08e5e`, behaviour unchanged). **Confidence:** High.
- **Current locations & exact on-screen text:**
  - Header (`index.html:146`): `Cardiac Arrest & ROSC` — no adult-only label appears anywhere on the page.
  - Age input (`index.html:180–181`, `544`, `842–850`): `Age` accepts any whole number from `0` to `120`. Entering `5` sets `Age Points (0, 1, 3)` to `0` without warning or suppressing adult content.
  - Pre-hospital drugs (`index.html:230–231`): `Adrenaline (1mg)` with placeholder `#` (this is a handover count of prior doses, not a dosing instruction, but the unit is fixed to 1 mg).
  - MIRACLE² panel (`index.html:418–428`, `730–739`): remains active for ages under 18 and calculates a score and risk group once all seven items are answered.
  - Management Plan (`index.html:433–434`, `446`, `982–991`): link text reads `RCUK 2025 Bundle` (pointing to the adult PDF `RCUK G2025 ADULT PRC March V3.pdf`), and the selectable checkbox reads `SBP > 100 mmHg / MAP > 60–65 mmHg`, which exports verbatim into `Management:` when clicked.
  - Footer (`index.html:473`): `Educational aid to support, not replace, clinical judgement. Always follow local trust guidance.`

### 2. Source check
- **Resuscitation Council UK 2025 Paediatric Life Support (basic and advanced)** (`https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/paediatric-basic-life-support-guidelines`, published 27 October 2025 — covers both PBLS and PALS despite the URL slug): **Supports claim.** Defines paediatric patients as aged 0–18 years, specifies intra-arrest "adrenaline IV/IO (10 mcg kg^-1, max 1 mg)", and in hospital post-resuscitation care advises keeping systolic and mean arterial blood pressure above the 10th percentile for age (Table 1 gives 10th centile SBP 80 mmHg and MAP 60 mmHg at age 5 years). **Confidence:** High.
- **Pareek et al., European Heart Journal 2020;41(47):4508–4517** (`https://academic.oup.com/eurheartj/article/41/47/4508/5878044`): **Supports claim.** Methods state the development cohort included only adults aged over 18 years. **Confidence:** High.
- **BNFc:** Could not be opened from this environment because `bnfc.nice.org.uk` restricts access to UK IP addresses; not guessed from. RCUK 2025 PLS is the primary UK resuscitation authority and directly verifies the dosing and blood pressure targets. **Confidence:** High.

### 3. Verdict
**REAL BUT OVERSTATED** (lower severity: Medium / important). The missing adult-only boundary is genuine and persists on the current files. However, rating it High overstates the clinical risk for a trained UK emergency department clinician using an educational aid: `Adrenaline (1mg)` is clearly a prior-handover dose count rather than a prescribing prompt, and trained UK clinicians use weight-based paediatric drug charts and age-specific targets rather than adult checkboxes during paediatric resuscitation. **Confidence:** High.

### 4. UK ED clinical severity
**Important.** Exporting adult blood pressure targets (`SBP > 100 mmHg / MAP > 60–65 mmHg`) or an invalid adult MIRACLE² score for a child is a real clinical-scope defect that should be clearly gated, though it is unlikely to cause immediate patient harm in the hands of a trained clinician. **Confidence:** High.

### 5. Smallest correct wording change
- Header (`index.html:146`): change `Cardiac Arrest & ROSC` to `Adult Cardiac Arrest & ROSC (18+ years)`.
- Bundle link (`index.html:434`): change `RCUK 2025 Bundle` to `RCUK 2025 Adult Bundle`.
- Adrenaline label (`index.html:230`): change `Adrenaline (1mg)` to `Adrenaline (adult 1 mg doses)`.
- Inline notice when age `< 18` is entered: `Adult tool only: follow RCUK 2025 Paediatric Life Support (adrenaline 10 micrograms/kg IV/IO, max 1 mg; post-ROSC SBP and MAP >10th centile for age) and do not apply MIRACLE².`
- **Sources:** RCUK 2025 Paediatric Life Support (basic and advanced); Pareek et al. (2020).

---

## C02 — MIRACLE² reports risk before the case or inputs are eligible

**Astra rating:** Clinical · High · High confidence

### 1. Current code check
- **Partially matches claim (partially fixed since `0d08e5e`).** **Confidence:** High.
- **What is NO LONGER true on current files:**
  - The blank form no longer outputs `2` and `5.6%`. In `index.html:420–421`, `521–526`, `701`, and `730–739`, all seven MIRACLE² variables start as `null`. On load, the card displays `--` and `Incomplete: 0 of 7 answered`, and the note outputs `MIRACLE² Score: Incomplete (0 of 7 items answered)`.
  - `tests/tool.test.mjs:16–22, 102–113` now calls `answerAll(p)` explicitly before asserting a score of `2`.
- **What REMAINS true on current files:**
  - `calcMiracle2()` (`index.html:730–739`) checks only whether all seven items are answered. It has no eligibility check for ROSC achieved (`roscAchieved`), GCS `< 15`, adult age (`> 18`), or OHCA of presumed cardiac cause (it still computes and exports a score during ongoing CPR, with GCS 15, or for non-cardiac causes such as trauma or overdose).
  - The on-screen warning (`index.html:426`) reads: `Risk of poor neurological outcome (CPC 3–5) at 6 months, by published risk group (Pareek et al, Eur Heart J 2020). MIRACLE² is not part of the RCUK 2025 guidelines. RCUK: neuroprognostication is multimodal and not before 72 h after ROSC; do not use this score alone to limit treatment.`
  - The generated note (`index.html:702–704`) outputs `MIRACLE² Score: [n] ([Low/Intermediate/High] risk group: [x]% risk of poor neurological outcome at 6 months; not part of RCUK 2025)` directly above `Further Resus:`, omitting the on-screen warning not to use the score alone to limit treatment and to defer formal neuroprognostication to at least 72 h.

### 2. Source check
- **Pareek et al., European Heart Journal 2020;41(47):4508–4517** (`https://academic.oup.com/eurheartj/article/41/47/4508/5878044`): **Supports claim.** Methods confirm inclusion of adults over 18 years with OHCA and community ROSC of presumed cardiac cause, and exclusion of obvious non-cardiac causes (suicide, trauma, drowning, overdose) and conscious patients with GCS 15/15 on arrival. The reported percentages (5.6%, 55.4%, 92.3%) are observed development-cohort rates by risk group. **Confidence:** High.
- **RCUK 2025 Post-resuscitation care Guidelines** (`https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/post-resuscitation-care-guidelines`): **Supports claim.** Advises: "No single predictor is 100% accurate. Use multimodal neuroprognostication strategies", delays formal prognostic conclusions until at least 72 hours after ROSC, and separates withdrawal-of-life-sustaining-therapy discussions from neurological prognostication. MIRACLE² is not included in the RCUK 2025 guideline. **Confidence:** High.
- **Movio et al. (BCIS OHCA focus group), Interventional Cardiology 2026;21:e21** (`https://www.icrjournal.com/articles/five-practical-considerations-management-out-hospital-cardiac-arrest-reflections-british`): **Supports claim.** Advises using MIRACLE² to inform early multidisciplinary discussion rather than as "a stand-alone determinant of care limitation". **Confidence:** High.

### 3. Verdict
**REAL BUT OVERSTATED** (lower severity on current files: Medium / important). The highest-risk part of Astra's finding — a blank form silently emitting a score of 2 and 5.6% from hidden defaults — has already been resolved in `8e53baa`. The remaining issues (lack of eligibility criteria on screen/in logic and omission of the neuroprognostication safeguard from the exported note next to `Further Resus:`) are real, but lower severity now that all seven answers must be entered and the on-screen warning is prominent. **Confidence:** High.

### 4. UK ED clinical severity
**Important.** Applying MIRACLE² outside its studied population (such as GCS 15, ongoing arrest, or non-cardiac arrest) or pasting its percentage immediately above `Further Resus:` without the 72-hour multimodal caveat risks misrepresenting prognosis in notes or handover, though trained clinicians should not limit resuscitation solely on an early score. **Confidence:** High.

### 5. Smallest correct wording change
- MIRACLE² panel note (`index.html:426`): prepend `Eligibility: adults (>18 y) with presumed cardiac OHCA, achieved ROSC, and GCS <15 (not validated in ongoing CPR, GCS 15, trauma, or overdose). `
- Generated note (`index.html:702`): change `; not part of RCUK 2025)` to `; not part of RCUK 2025; do not use alone to limit treatment — RCUK neuroprognostication is multimodal at ≥72 h post-ROSC)`.
- **Sources:** Pareek et al. (2020); RCUK 2025 Post-resuscitation care Guidelines; Movio et al. / BCIS (2026).

---

## C03 — A later rhythm cancels the initial rhythm point

**Astra rating:** Clinical · High · High confidence

### 1. Current code check
- **Matches claim completely** (line numbers shifted since `0d08e5e`, exact defect unchanged). **Confidence:** High.
- **Current locations & exact on-screen text:**
  - Pre-hospital rhythms (`index.html:242–244`, `748`, `884–889`): labelled `Pre-Hospital Rhythms (Observed)` (`VF`, `pVT`, `PEA`, `Asystole`). Ticking `PEA` updates only `patientData.prehospitalALS.rhythms` and never sets `miracle2.nonShockable`.
  - Timeline rhythms (`index.html:295–296`, `746`, `836–840`, `876–883`): labelled `Initial Rhythm(s)` with multi-select checkboxes (`VF`, `pVT`, `PEA`, `Asystole`).
  - `scoreRhythms()` (`index.html:836–840`) computes:
    `const nonShock = patientData.rhythms.some(r=>['PEA','Asystole'].includes(r)) && !patientData.rhythms.some(r=>['VF','pVT'].includes(r));`
    Ticking `PEA` sets `Non-shockable Rhythm` to `YES` (+1), but then ticking `VF` actively flips it back to `NO` (0), dropping the score by 1 instead of preserving the initial non-shockable point (and leaves `Changing Rhythms (≥2)` unset or unchanged).
  - MIRACLE² labels (`index.html:755, 758`): `Non-shockable Rhythm` (omits "Initial") and `Changing Rhythms (≥2)` (does not specify which rhythms or that they must occur within a single ROSC cycle).
  - `tests/tool.test.mjs:66–73` still enforces this incorrect logic (`test('non-shockable point only when no shockable rhythm was seen', ...)`).

### 2. Source check
- **Pareek et al., European Heart Journal 2020;41(47):4508–4517** (`https://academic.oup.com/eurheartj/article/41/47/4508/5878044`): **Supports claim completely.** Abstract and Table 3 assign separate 1-point weights to initial non-shockable rhythm (from pre-hospital ambulance Utstein data) and changing intra-arrest rhythms. Results define changing rhythms as two of three among VF, PEA, and asystole "in a single ROSC cycle". **Confidence:** High.

### 3. Verdict
**CONFIRMED.** The code defect is active on the current files, locked in by a unit test, and directly contradicts the derivation paper. Silently removing the initial non-shockable point when VF/pVT occurs later (and ignoring pre-hospital initial rhythm) creates a 1-to-2-point error in the tool's primary calculated risk score, which can shift a patient across published risk bands (low 5.6% vs intermediate 55.4% vs high 92.3%). **Confidence:** High.

### 4. UK ED clinical severity
**Important.** It is not **urgent** because MIRACLE² is not part of RCUK 2025 resuscitation algorithms and does not direct immediate life-saving interventions or early withdrawal of care. However, it is an active silent calculation error in a prominent clinical risk score that could distort early cardiology/ICU triage discussions and teach the wrong scoring rule to trainees. **Confidence:** High.

### 5. Smallest correct wording change
- Timeline label (`index.html:295`): change `Initial Rhythm(s)` to `First Documented Rhythm` (single selection, noting `include pre-hospital rhythm`) and record later rhythms separately, updating `scoreRhythms()` so `Initial Non-shockable Rhythm` depends only on the first documented rhythm rather than clearing when VF/pVT occurs later.
- MIRACLE² labels (`index.html:755, 758`): change `Non-shockable Rhythm` to `Initial Non-shockable Rhythm` and `Changing Rhythms (≥2)` to `Changing Rhythms (≥2 of VF/PEA/asystole in one ROSC cycle)`.
- **Source:** Pareek et al. (2020).

---

## C04 — A venous or repeat pH can set the admission arterial pH point

**Astra rating:** Clinical · High · High confidence

### 1. Current code check
- **Matches claim completely** (line numbers shifted since `0d08e5e`, exact behaviour unchanged). **Confidence:** High.
- **Current locations & exact on-screen text:**
  - Blood Gas card (`index.html:395–399`, `520`): `VBG` is pre-selected by default (`checked` at `index.html:397`), alongside `ABG` (`index.html:398`).
  - `pH` input (`index.html:404`, `860–866`): entering a value `< 7.20` calls `setM2('phLow', v < 7.20 ? 1 : 0)` regardless of whether `VBG` or `ABG` is selected and without recording sample timing.
  - `gas_type` radio listener (`index.html:970`): switching between `ABG` and `VBG` updates only `patientData.bloodGas.type` and the note text, leaving `m2_phLow` untouched. Overwriting `pH` with a later gas updates `m2_phLow` silently.
  - MIRACLE² label (`index.html:757`): `pH < 7.20` (does not specify arterial or admission within 30 minutes).

### 2. Source check
- **Pareek et al., European Heart Journal 2020;41(47):4508–4517** (`https://academic.oup.com/eurheartj/article/41/47/4508/5878044`): **Supports claim.** Data collection used index arterial blood gases taken within 30 minutes of arrival. The Discussion warns that later measurement could impair score performance, and Limitations note that delayed ICU blood gas sampling in one validation cohort may have affected discriminant thresholds. Venous blood gas pH was not evaluated in MIRACLE². **Confidence:** High.

### 3. Verdict
**REAL BUT OVERSTATED** (lower severity: Medium / important). The discrepancy from the derivation paper is genuine and clinically relevant because `VBG` is pre-selected by default (and in UK EDs a VBG is commonly performed first and runs slightly more acidotic than an ABG, especially in post-arrest shock). However, rating this High overstates its impact for an educational aid: the maximum error is 1 MIRACLE² point only when venous vs arterial (or repeat vs index) pH straddles `7.20`, the toggle is visible and manually overridable on screen, and MIRACLE² does not guide immediate resuscitation. **Confidence:** High.

### 4. UK ED clinical severity
**Important.** Auto-scoring a default VBG or repeat gas into a score derived on admission ABG (<30 min) introduces a predictable, avoidable scoring discrepancy in routine UK ED workflow, though with limited direct harm potential. **Confidence:** High.

### 5. Smallest correct wording change
- MIRACLE² label (`index.html:757`): change `pH < 7.20` to `Admission ABG pH < 7.20 (≤30 min)`.
- Blood Gas pH helper text (`index.html:404`): add `MIRACLE² requires admission ABG pH (within 30 min of arrival); do not auto-score VBG or repeat gases.` (and restrict `gas_ph` auto-scoring to `ABG`).
- **Source:** Pareek et al. (2020).

---

## C05 — GCS forces a numeric result for untestable responses

**Astra rating:** Clinical · High · High confidence

### 1. Current code check
- **Partially matches claim (partially fixed since `0d08e5e`).** **Confidence:** High.
- **What is NO LONGER true on current files:**
  - Selecting `ETT` (`index.html:317`) no longer produces `GCS 15 (E4 V5 M6)`. In `index.html:516`, `679–682`, and `777–787`, `gcsE`, `gcsV`, and `gcsM` all start blank (`--`), exporting `GCS Not recorded.` when untouched. Leaving `Verbal` blank while selecting `Eyes` and `Motor` suppresses the numeric sum and exports `GCS incomplete (E2 V- M4).`.
- **What REMAINS true on current files:**
  - `popSel()` (`index.html:777–787`) offers only `'--'` (unassessed) and integer values (`4..1`, `5..1`, `6..1`). There is no `NT` (Not testable) option on `Eyes`, `Verbal`, or `Motor`, and no field to record an interfering factor (such as endotracheal intubation, sedation, neuromuscular blockade, or orbital swelling). A clinician cannot record an untestable component explicitly without either leaving it blank (`incomplete`) or selecting numeric `1` (which triggers a misleading summed score).

### 2. Source check
- **Glasgow Coma Scale FAQ (Questions 1 & 7)** (`https://www.glasgowcomascale.org/faq/`): **Supports claim.** Explicitly instructs: "Do not use number '1' to record missing component; use 'NT' (Not testable)", and states not to report a summed total score when any component is not testable. **Confidence:** High.
- **Glasgow Coma Scale Structured Assessment Aid (2015)** (`https://www.glasgowcomascale.org/downloads/GCS-Assessment-Aid-English.pdf`): **Supports claim.** Provides Non testable (`NT`) on all three components (Eye opening, Verbal response, and Best motor response). **Confidence:** High.
- **NICE NG232 (Head injury: assessment and early management, 2023)** (`https://www.nice.org.uk/guidance/ng232/chapter/Recommendations`, recommendations 1.3.1–1.3.3): Corroborates UK practice of documenting individual E/V/M components alongside any total score (head injury scope; does not specify `NT` notation itself). **Confidence:** High.

### 3. Verdict
**REAL BUT OVERSTATED** (lower severity on current files: minor). The most misleading behaviour Astra cited — an intubated patient defaulting to GCS 15 — has already been removed in `8e53baa`, and leaving an untestable component blank already suppresses the summed total. Lacking an explicit `NT` option remains a valid recording gap (especially in post-ROSC care where intubation and sedation/paralysis are common), but no longer warrants a High rating. **Confidence:** High.

### 4. UK ED clinical severity
**Minor.** Because the form no longer defaults to GCS 15, suppresses the total whenever any component is left blank, and documents airway status (`ETT`) immediately above in the same note, trained clinicians are unlikely to be misled into immediate clinical harm. Adding `NT` would prevent clinicians from entering `V1` or `M1` out of habit and cleanly distinguish "not testable" from "not assessed". **Confidence:** High.

### 5. Smallest correct wording change
- GCS dropdowns (`index.html:777–787`): add an `NT (Not testable)` option alongside `--` and numeric scores for Eyes, Verbal, and Motor; display brief helper text `Use NT (not 1) if untestable (e.g. ETT, sedation/paralysis); omit total when any component is NT.` and export `GCS not summed (E[x] V[y] M[z])` whenever any component is `NT`.
- **Sources:** Glasgow Coma Scale FAQ (Questions 1 and 7); Glasgow Coma Scale Structured Assessment Aid (2015).
