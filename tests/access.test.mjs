// Small screens, screen reader names and keyboard focus.
// The B numbers are the finding ids in docs/perplexity-review-astra.md.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser } from './helpers.mjs';

after(closeBrowser);

test('B12: the drug counts have room for their digits on a 320 px phone', async () => {
    const p = await openPage('index.html', { width: 320, height: 568 });
    for (const id of ['ph_adrenaline', 'ph_amiodarone']) {
        const room = await p.$eval('#' + id, (el) => {
            const c = getComputedStyle(el);
            return el.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
        });
        assert.ok(room >= 30, `${id} has ${room}px`);
    }
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('B13: every control has its own name and every yes/no choice says what it is about', async () => {
    const p = await openPage();
    const { unnamed, ungrouped } = await p.evaluate(() => {
        const name = (el) => el.getAttribute('aria-label') || [...(el.labels || [])].map((l) => l.textContent.trim()).join(' ');
        const controls = [...document.querySelectorAll('input, select, textarea, [contenteditable]')];
        return {
            unnamed: controls.filter((el) => !name(el)).map((el) => el.id || el.name),
            ungrouped: controls.filter((el) => el.type === 'radio' && !el.closest('[role="radiogroup"][aria-label]')).map((el) => el.name)
        };
    });
    assert.deepEqual(unnamed, []);
    assert.deepEqual(ungrouped, []);
    assert.equal(await p.getByRole('radiogroup', { name: 'Adrenaline Given' }).count(), 1);
    assert.equal(await p.getByRole('spinbutton', { name: 'Amiodarone, number of doses (not mg)' }).count(), 1);
    assert.equal(await p.getByLabel('Collapse', { exact: true }).count(), 1);
});

test('B14: keyboard focus shows on the hidden radios and tick boxes', async () => {
    const p = await openPage();
    const seen = new Set();
    await p.focus('#age');
    for (let i = 0; i < 80; i++) {
        await p.keyboard.press('Tab');
        const f = await p.evaluate(() => {
            const el = document.activeElement;
            if (!el.classList.contains('sr-only')) return null;
            const c = getComputedStyle(el.nextElementSibling);
            return { name: el.name || el.id, style: c.outlineStyle, width: parseFloat(c.outlineWidth) };
        });
        if (!f) continue;
        seen.add(f.name);
        assert.equal(f.style, 'solid', f.name);
        assert.ok(f.width >= 2, f.name);
    }
    for (const name of ['witness_status', 'arrestOnArrival', 'roscAchieved', 'm2_adrenaline']) assert.ok(seen.has(name), name);
});
