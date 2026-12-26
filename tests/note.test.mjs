// Checks that the note only says what was entered, and that entries reach it safely.
// The B numbers are the finding ids in docs/perplexity-review-astra.md.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text, answerAll } from './helpers.mjs';

after(closeBrowser);

const note = (p) => p.$eval('#summaryNoteOutput', (el) => el.innerText.replace(/\u00a0/g, ' '));
const score = (p) => text(p, '#miracle2_score');
const m2Answer = (p, key) => p.evaluate((k) => document.querySelector(`input[name="m2_${k}"]:checked`)?.value ?? null, key);

// Press the copy button and return what would have gone on the clipboard.
async function copy(p) {
    await p.evaluate(() => {
        window.copied = null;
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write: async ([item]) => {
            window.copied = {
                html: await (await item.getType('text/html')).text(),
                plain: await (await item.getType('text/plain')).text()
            };
        } } });
    });
    await p.click('#copySummary');
    await p.waitForTimeout(100);
    return p.evaluate(() => window.copied);
}

test('B01: an untouched form records no findings, no decision and no score', async () => {
    const p = await openPage();
    const n = await note(p);
    for (const claim of [/achieved ROSC/, /in cardiac arrest/, /Unwitnessed/, /Patent/, /Clear Bilat/, /GCS 15/, /Equal/, /\(None\)/, /Further Resus: YES/, /CPR: No$/m, /x0/, /Shocks: 0/, /risk group/])
        assert.doesNotMatch(n, claim);
    for (const line of [/Witnessed: Not recorded \| Bystander CPR: Not recorded/, /Cycles: Not recorded \| Shocks: Not recorded/, /Adrenaline not recorded, Amiodarone not recorded/, /status on arrival: Not recorded/, /Airway: Not recorded/, /Breathing: Not recorded/, /GCS Not recorded/, /Pupils: Not recorded/, /Incomplete \(0 of 7 items answered\)/, /Further Resus: NOT RECORDED/])
        assert.match(n, line);
    assert.equal(await p.$$eval('input:checked', (els) => els.map((el) => el.name).join()), 'gas_type');
    assert.equal(await score(p), '--');
    assert.equal(await text(p, '#miracle2_outcome'), 'Incomplete: 0 of 7 answered');
});

test('B01: answers that are given, including No and zero, are recorded', async () => {
    const p = await openPage();
    await set(p, '#roscAchieved', true);
    await set(p, 'input[name="bystander_cpr"][value="No"]', true);
    await set(p, '#ph_shocks', 0);
    await set(p, '#ph_adrenaline', 0);
    await set(p, 'input[name="airway_type"][value="Patent"]', true);
    await set(p, 'input[name="further_resus"][value="Yes"]', true);
    await set(p, '#disability_gcsE', 4);
    let n = await note(p);
    assert.match(n, /achieved ROSC prior to arrival/);
    assert.match(n, /Bystander CPR: No$/m);
    assert.match(n, /Shocks: 0/);
    assert.match(n, /Adrenaline x0/);
    assert.match(n, /Airway: Patent/);
    assert.match(n, /Further Resus: YES/);
    assert.match(n, /GCS incomplete \(E4 V- M-\)/);
});

test('B01: the score appears only once all seven items are answered', async () => {
    const p = await openPage();
    await answerAll(p);
    assert.equal(await score(p), '2');
    await set(p, '#age', '');
    assert.equal(await score(p), '--');
    assert.match(await note(p), /Incomplete \(6 of 7 items answered\)/);
});

test('B02: an edit to the note is kept, flagged when the form changes, and not copied without a warning', async () => {
    const p = await openPage();
    await set(p, 'input[name="further_resus"][value="No"]', true);
    assert.equal(await p.isVisible('#noteEditedNotice'), false);
    await p.click('#summaryNoteOutput');
    await p.keyboard.press('Control+End');
    await p.keyboard.type(' PENDING REVIEW');
    assert.equal(await p.isVisible('#noteEditedNotice'), true);
    assert.match((await copy(p)).plain, /PENDING REVIEW/);

    await set(p, '#circ_hr', 88);
    assert.match(await note(p), /PENDING REVIEW/);
    assert.match(await text(p, '#noteEditedText'), /NOT in the note/);

    let asked = 0;
    p.once('dialog', (d) => { asked++; d.dismiss(); });
    assert.equal(await copy(p), null);
    assert.equal(asked, 1);

    p.once('dialog', (d) => d.accept());
    await p.click('#rebuildNote');
    assert.match(await note(p), /HR: 88/);
    assert.doesNotMatch(await note(p), /PENDING REVIEW/);
    assert.equal(await p.isVisible('#noteEditedNotice'), false);
});

test('B03: a ROSC time and downtime are not reported while ROSC has not been achieved', async () => {
    const p = await openPage();
    await set(p, '#arrestOnArrival', true);
    await set(p, '#roscAchieved', true);
    await set(p, '#time_collapse', '10:00');
    await set(p, '#time_rosc', '10:30');
    await set(p, '.rhythm-check[value="PEA"]', true);
    await set(p, '#shocks', 3);
    assert.match(await note(p), /ROSC 10:30\nTotal Downtime: 30 mins/);

    await set(p, '#roscAchieved', false);
    let n = await note(p);
    assert.match(n, /ROSC has not yet been achieved/);
    assert.match(n, /Survey \(ROSC not yet achieved\)/);
    assert.doesNotMatch(n, /10:30|30 mins|Post-ROSC Survey/);
    assert.match(n, /Collapse 10:00/);
    assert.equal(await p.inputValue('#downtime'), '');
    assert.equal(await p.isDisabled('#time_rosc'), true);

    // Nothing ticked: the timeline is hidden, so none of it is reported or scored.
    await set(p, '#arrestOnArrival', false);
    n = await note(p);
    assert.doesNotMatch(n, /10:00|PEA|Shocks \(ED\)/);
    assert.equal(await m2Answer(p, 'nonShockable'), null);

    // The entries were kept, so ticking again brings them back.
    await set(p, '#roscAchieved', true);
    n = await note(p);
    assert.match(n, /Collapse 10:00/);
    assert.match(n, /ROSC 10:30/);
    assert.match(n, /30 mins/);
    assert.match(n, /PEA/);
    assert.equal(await m2Answer(p, 'nonShockable'), '1');
});

test('B04: a recorded adrenaline dose answers the MIRACLE2 adrenaline item', async () => {
    const p = await openPage();
    await answerAll(p);
    assert.equal(await score(p), '2');
    await set(p, '#ph_adrenaline', 1);
    assert.equal(await m2Answer(p, 'adrenaline'), '1');
    assert.equal(await score(p), '4');
    // Clearing the dose does not mean No: it may have been given in the department.
    await set(p, '#ph_adrenaline', '');
    assert.equal(await m2Answer(p, 'adrenaline'), null);
    // An answer given by hand stays, and a contradiction is pointed out.
    await set(p, '#ph_adrenaline', 2);
    await set(p, 'input[name="m2_adrenaline"][value="0"]', true);
    assert.equal(await score(p), '2');
    assert.match(await note(p), /Check: adrenaline is recorded above/);
});

test('B05: the oxygen setting is in the note for both VBG and ABG', async () => {
    const p = await openPage();
    await set(p, '#gas_fio2', '15 L/min');
    for (const type of ['ABG', 'VBG']) {
        await set(p, `input[name="gas_type"][value="${type}"]`, true);
        assert.match(await note(p), new RegExp(`Gas \\(${type}\\).*\nFiO2 / O2 flow: 15 L/min`));
    }
});

test('B06: the ED shock field asks for ED shocks only and the note works out the total', async () => {
    const p = await openPage();
    await set(p, '#arrestOnArrival', true);
    assert.equal(await text(p, 'label[for="shocks"]'), 'Shocks (ED only)');
    await set(p, '#shocks', 3);
    assert.doesNotMatch(await note(p), /Total shocks/);
    await set(p, '#ph_shocks', 2);
    assert.match(await note(p), /Shocks \(ED\): 3 \| Total shocks: 5/);
});

test('B07: MAP is worked out only from a complete, sensible blood pressure', async () => {
    const p = await openPage();
    for (const bad of ['120/6O', '90/120', '120/60/40', '120/']) {
        await set(p, '#circ_bp', bad);
        const n = await note(p);
        assert.match(n, /MAP: +\|/, bad);
        assert.ok(n.includes(`BP: [check: ${bad}]`), bad);
        assert.equal(await p.getAttribute('#circ_bp', 'aria-invalid'), 'true');
    }
    await set(p, '#circ_bp', 'unrecordable');
    assert.match(await note(p), /BP: unrecordable \| MAP: +\|/);
    await set(p, '#circ_bp', ' 120 / 60 ');
    assert.match(await note(p), /MAP: 80 \(calculated\)/);
    assert.equal(await p.getAttribute('#circ_bp', 'aria-invalid'), null);
    await set(p, '#circ_map', 72);
    assert.match(await note(p), /MAP: 72 \|/);
});

test('B08: amiodarone is a number of doses, and a dose in mg is flagged', async () => {
    const p = await openPage();
    await set(p, '#ph_amiodarone', 2);
    assert.match(await note(p), /Amiodarone x2 \(doses; amount in mg not recorded\)/);
    await set(p, '#ph_amiodarone', 300);
    assert.match(await note(p), /Amiodarone x\[not valid: 300\]/);
    assert.equal(await p.getAttribute('#ph_amiodarone', 'aria-invalid'), 'true');
    // The red border fades in, so wait for it.
    await p.waitForFunction(() => getComputedStyle(document.getElementById('ph_amiodarone')).borderTopWidth === '2px', null, { timeout: 2000 });
});

test('B09: downtime clears with its times, zero is shown, and the next day is pointed out', async () => {
    const p = await openPage();
    await set(p, '#roscAchieved', true);
    await set(p, '#time_collapse', '10:00');
    await set(p, '#time_rosc', '10:30');
    assert.equal(await p.inputValue('#downtime'), '30');
    await set(p, '#time_rosc', '');
    assert.equal(await p.inputValue('#downtime'), '');
    assert.match(await note(p), /Total Downtime: Not recorded/);
    await set(p, '#time_rosc', '10:00');
    assert.match(await note(p), /Total Downtime: 0 mins/);
    assert.equal(await p.isVisible('#downtime_next_day'), false);
    await set(p, '#time_rosc', '00:20');
    assert.match(await note(p), /Total Downtime: 860 mins \(ROSC taken as the next day\)/);
    assert.equal(await p.isVisible('#downtime_next_day'), true);
});

test('B10: numbers that cannot be right are flagged and never scored', async () => {
    const p = await openPage();
    await answerAll(p);
    for (const [id, bad, good] of [['ph_shocks', '-2', '2'], ['ph_shocks', '1.5', '0'], ['breathing_sats', '120', '100'], ['gas_ph', '72', '7.2'], ['age', '1e2', '100'], ['age', '-5', '0'], ['circ_hr', '-60', '60']]) {
        await set(p, `#${id}`, bad);
        assert.ok((await note(p)).includes(`[not valid: ${bad}]`), `${id} ${bad}`);
        assert.equal(await p.getAttribute(`#${id}`, 'aria-invalid'), 'true', `${id} ${bad}`);
        if (id === 'gas_ph' || id === 'age') assert.equal(await score(p), '--', `${id} ${bad}`);
        await set(p, `#${id}`, good);
        assert.ok(!(await note(p)).includes('not valid'), `${id} ${good}`);
        assert.equal(await p.getAttribute(`#${id}`, 'aria-invalid'), null, `${id} ${good}`);
    }
    await set(p, '#age', 100);
    assert.equal(await text(p, '#m2_age_disp'), '3');
    await set(p, '#gas_be', '-12.5');
    assert.match(await note(p), /BE -12\.5/);
});

test('B11: typed text is copied exactly, with its line breaks', async () => {
    const p = await openPage();
    await set(p, '#prearrest_history', '<unknown> interval & <b>bold</b>');
    await set(p, '#plan_management', 'Review ECG\nCall ICU');
    assert.match(await note(p), /Hx: <unknown> interval & <b>bold<\/b>/);
    const { html, plain } = await copy(p);
    assert.match(plain, /<unknown> interval & <b>bold<\/b>/);
    assert.match(plain, /Review ECG\nCall ICU/);
    // Paste the rich text somewhere with none of this page's styling.
    const pasted = await p.evaluate((h) => { const d = document.createElement('div'); d.innerHTML = h; document.body.append(d); return d.innerText; }, html);
    assert.match(pasted, /<unknown> interval/);
    assert.match(pasted, /Review ECG\nCall ICU/);
});
