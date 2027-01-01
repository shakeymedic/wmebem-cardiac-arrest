// Checks the sums this tool does: MIRACLE2, downtime, GCS and MAP.
// MIRACLE2 is from Pareek et al, Eur Heart J 2020;41:4508-17 (PMID 32731260): unwitnessed 1,
// initial non-shockable rhythm 1, non-reactive pupils 1, age 60-80 1 or over 80 3, changing
// rhythms 1, pH below 7.20 1, adrenaline 2. Risk groups 0-2 low (5.6% poor outcome), 3-4
// intermediate (55.4%), 5 or more high (92.3%).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text, answerAll } from './helpers.mjs';

after(closeBrowser);

const score = async (p) => Number(await text(p, '#miracle2_score'));
const outcome = (p) => text(p, '#miracle2_outcome');
const m2 = (p, key, yes) => set(p, `input[name="m2_${key}"][value="${yes ? 1 : 0}"]`, true);

test('loads without errors; unwitnessed and fixed pupils alone score 2 (low)', async () => {
    const p = await openPage();
    assert.deepEqual(p.errors, []);
    await answerAll(p);
    assert.equal(await score(p), 2);
    assert.match(await outcome(p), /Low risk group: 5\.6%/);
});

test('every MIRACLE2 item scores, adrenaline counts 2, maximum is 10 (high)', async () => {
    const p = await openPage();
    await answerAll(p);
    await set(p, '#age', 85);
    await set(p, '.rhythm-check[value="PEA"]', true);
    await set(p, '#gas_ph', '7.05');
    await m2(p, 'changingRhythms', true);
    await m2(p, 'adrenaline', true);
    assert.equal(await score(p), 10);
    assert.match(await outcome(p), /High risk group: 92\.3%/);
    await m2(p, 'adrenaline', false);
    assert.equal(await score(p), 8);
});

test('age points: under 60 is 0, 60 to 80 is 1, over 80 is 3', async () => {
    const p = await openPage();
    await answerAll(p);
    for (const [age, pts] of [[59, 0], [60, 1], [80, 1], [81, 3]]) {
        await set(p, '#age', age);
        assert.equal(await text(p, '#m2_age_disp'), String(pts), `age ${age}`);
        assert.equal(await score(p), 2 + pts, `age ${age}`);
    }
});

test('pH below 7.20 scores; 7.20 itself does not', async () => {
    const p = await openPage();
    await answerAll(p);
    await set(p, '#gas_ph', '7.20');
    assert.equal(await score(p), 2);
    await set(p, '#gas_ph', '7.19');
    assert.equal(await score(p), 3);
});

test('witnessed arrest and reactive pupils remove their points', async () => {
    const p = await openPage();
    await answerAll(p);
    await set(p, 'input[name="witness_status"][value="Bystander"]', true);
    assert.equal(await score(p), 1);
    await set(p, 'input[name="pupilReactivity"][value="Yes"]', true);
    assert.equal(await score(p), 0);
});

test('C03: only the first documented rhythm sets the non-shockable point', async () => {
    const p = await openPage();
    await answerAll(p);
    await set(p, '#roscAchieved', true);
    // PEA then VF: the initial point stays, and changing rhythms is a separate point.
    await set(p, '.rhythm-check[value="PEA"]', true);
    assert.equal(await score(p), 3);
    await set(p, '.later-rhythm-check[value="VF"]', true);
    assert.equal(await score(p), 3);
    await m2(p, 'changingRhythms', true);
    assert.equal(await score(p), 4);
    assert.match(await text(p, '#summaryNoteOutput'), /First Documented Rhythm: PEA \| Later Rhythms: VF/);
    // VF then PEA: no initial point.
    await set(p, '.rhythm-check[value="VF"]', true);
    await set(p, '.later-rhythm-check[value="VF"]', false);
    await set(p, '.later-rhythm-check[value="PEA"]', true);
    assert.equal(await score(p), 3);
    assert.match(await text(p, '#summaryNoteOutput'), /First Documented Rhythm: VF \| Later Rhythms: PEA/);
});

test('C04: only an arterial pH answers the pH item', async () => {
    const p = await openPage();
    await answerAll(p);
    const type = (t) => set(p, `input[name="gas_type"][value="${t}"]`, true);
    await set(p, '#gas_ph', '7.19');
    assert.equal(await score(p), 3);
    await type('VBG');
    assert.equal(await text(p, '#miracle2_outcome'), 'Incomplete: 6 of 7 answered');
    await set(p, '#gas_ph', '7.05');
    assert.equal(await text(p, '#miracle2_score'), '--');
    // An answer given by hand stays when the VBG changes.
    await m2(p, 'phLow', false);
    await set(p, '#gas_ph', '7.00');
    assert.equal(await score(p), 2);
    await type('ABG');
    assert.equal(await score(p), 3);
});

test('C05: a GCS part can be not testable, and then there is no total', async () => {
    const p = await openPage();
    await set(p, '#disability_gcsE', 2);
    await set(p, '#disability_gcsV', 'NT');
    await set(p, '#disability_gcsM', 4);
    assert.match(await text(p, '#summaryNoteOutput'), /GCS not summed \(E2 V NT M4\)/);
    await set(p, '#disability_gcsV', 1);
    assert.match(await text(p, '#summaryNoteOutput'), /GCS 7 \(E2 V1 M4\)/);
});

test('C01: an age under 18 shows the adult-only notice on screen and in the note', async () => {
    const p = await openPage();
    for (const [age, child] of [['', false], [0, true], [17, true], [18, false]]) {
        await set(p, '#age', age);
        assert.equal(await p.isVisible('#childNotice'), child, `age ${age}`);
        assert.equal(/Adult tool only: .*10 micrograms\/kg IV\/IO, max 1 mg/.test(await text(p, '#summaryNoteOutput')), child, `age ${age}`);
    }
});

test('C02: the copied score carries the warning not to use it alone', async () => {
    const p = await openPage();
    await answerAll(p);
    assert.match(await text(p, '#summaryNoteOutput'), /do not use alone to limit treatment; RCUK neuroprognostication is multimodal and not before 72 h after ROSC\)/);
});

test('risk group cut-offs: 2 low, 3 and 4 intermediate, 5 high', async () => {
    const p = await openPage();
    await answerAll(p);
    assert.match(await outcome(p), /Low/);
    await set(p, '#gas_ph', '7.1');
    assert.equal(await score(p), 3);
    assert.match(await outcome(p), /Intermediate risk group: 55\.4%/);
    await set(p, '#age', 65);
    assert.equal(await score(p), 4);
    assert.match(await outcome(p), /Intermediate/);
    await m2(p, 'changingRhythms', true);
    assert.equal(await score(p), 5);
    assert.match(await outcome(p), /High/);
});

test('downtime from collapse to ROSC, including past midnight', async () => {
    const p = await openPage();
    await set(p, '#arrestOnArrival', true);
    await set(p, '#roscAchieved', true);
    await set(p, '#time_collapse', '10:00');
    await set(p, '#time_rosc', '10:45');
    assert.equal(await p.inputValue('#downtime'), '45');
    await set(p, '#time_collapse', '23:50');
    await set(p, '#time_rosc', '00:20');
    assert.equal(await p.inputValue('#downtime'), '30');
});

test('the note adds up GCS and works out MAP from the blood pressure', async () => {
    const p = await openPage();
    await answerAll(p);
    await set(p, '#disability_gcsE', 2);
    await set(p, '#disability_gcsV', 1);
    await set(p, '#disability_gcsM', 4);
    await set(p, '#circ_bp', '120/60');
    const note = await text(p, '#summaryNoteOutput');
    assert.match(note, /GCS 7 \(E2 V1 M4\)/);
    assert.match(note, /MAP: 80\b/);
    assert.match(note, /MIRACLE² Score: 2 \(Low risk group: 5\.6%/);
});

test('MIRACLE2 shows no score outside the study group: under 18 or GCS 15', async () => {
    const p = await openPage();
    await answerAll(p);
    assert.equal(await score(p), 2);
    await set(p, '#age', 17);
    assert.equal(await text(p, '#miracle2_score'), '--');
    assert.equal(await outcome(p), 'Not applicable: under 18');
    await set(p, '#age', 50);
    assert.equal(await score(p), 2);
    await set(p, '#disability_gcsE', '4');
    await set(p, '#disability_gcsV', '5');
    await set(p, '#disability_gcsM', '6');
    assert.equal(await outcome(p), 'Not applicable: GCS 15');
    await set(p, '#disability_gcsV', '4');
    assert.equal(await score(p), 2);
    assert.deepEqual(p.errors, []);
});
