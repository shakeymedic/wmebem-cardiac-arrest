// Runs the real service worker against a small web server on this computer. Every other address is
// unreachable, so nothing outside is contacted.
// The B numbers are the finding ids in docs/perplexity-review-astra.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { playwright, root } from './helpers.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const APP_CACHE = 'wmebem-cardiac-arrest-';

async function start(t) {
    const site = { failing: () => false };
    const server = http.createServer((req, res) => {
        const file = req.url.split('?')[0].replace(/^\/$/, '/index.html');
        if (site.failing(file)) { res.writeHead(503).end('Service unavailable'); return; }
        if (file === '/blank.html') { res.writeHead(200, { 'content-type': 'text/html' }).end('<title>blank</title>'); return; }
        const full = path.join(root, file);
        if (!fs.existsSync(full)) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'content-type': TYPES[path.extname(full)] || 'text/plain', 'cache-control': 'no-store' }).end(fs.readFileSync(full));
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const browser = await playwright.chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
    t.after(async () => { await browser.close(); server.closeAllConnections(); server.close(); });
    site.url = `http://127.0.0.1:${server.address().port}/`;
    site.ctx = await browser.newContext();
    site.page = await site.ctx.newPage();
    return site;
}

// Register the worker from a plain page and report how its installation ended.
const install = (page) => page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register('sw.js');
    const worker = reg.installing || reg.waiting || reg.active;
    return new Promise((resolve) => {
        const check = () => { if (['activated', 'redundant'].includes(worker.state)) resolve(worker.state); };
        worker.addEventListener('statechange', check);
        check();
    });
});

test('a complete install opens offline', async (t) => {
    const site = await start(t);
    await site.page.goto(site.url + 'blank.html');
    assert.equal(await install(site.page), 'activated');
    await site.ctx.setOffline(true);
    const response = await site.page.goto(site.url);
    assert.equal(response.status(), 200);
    assert.equal(await site.page.locator('#summaryNoteOutput').count(), 1);
});

test('B15: a failed update is not installed and leaves the working copy alone', async (t) => {
    const site = await start(t);
    await site.page.goto(site.url + 'blank.html');
    await site.page.evaluate(async (prefix) => {
        await (await caches.open(prefix + 'v0')).put('./', new Response('last working copy'));
        await caches.open('another-app-v1');
    }, APP_CACHE);
    site.failing = (file) => file === '/index.html';
    assert.equal(await install(site.page), 'redundant');
    const kept = await site.page.evaluate(async (prefix) => (await (await caches.open(prefix + 'v0')).match('./'))?.text(), APP_CACHE);
    assert.equal(kept, 'last working copy');

    // Once the server recovers, the update installs and clears only this app's old copies.
    site.failing = () => false;
    assert.equal(await install(site.page), 'activated');
    const names = await site.page.evaluate(() => caches.keys());
    assert.ok(!names.includes(APP_CACHE + 'v0'));
    assert.ok(names.includes('another-app-v1'));
});

test('B16: a server error uses the saved copy, but other pages still show the error', async (t) => {
    const site = await start(t);
    await site.page.goto(site.url + 'blank.html');
    assert.equal(await install(site.page), 'activated');
    site.failing = () => true;
    const response = await site.page.goto(site.url);
    assert.equal(response.status(), 200);
    assert.equal(await site.page.locator('#summaryNoteOutput').count(), 1);
    assert.equal((await site.page.goto(site.url + 'not-part-of-the-app.html')).status(), 503);
});
