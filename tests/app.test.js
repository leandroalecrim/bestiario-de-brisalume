import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { listAppFiles } from '../tools/list-app-files.js';
import { stats, statMeanings } from '../js/Stat.js';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the installed game keeps every file (otherwise, run npm run files)', () => {
    const self = {};
    vm.runInNewContext(read('app-files.js'), { self });
    assert.deepEqual([...self.APP_FILES], listAppFiles());
});

test('the version is the same everywhere, or players would stay in the old one', () => {
    const { version } = JSON.parse(read('package.json'));
    assert.equal(read('sw.js').match(/const VERSION = '(.+)'/)[1], version);
    const inPage = [...read('index.html').matchAll(/\?v=([\d.]+)/g)].map(match => match[1]);
    assert.deepEqual(inPage, [version, version]);
});

['manifest.webmanifest', 'manifest.en.webmanifest', 'manifest.es.webmanifest', 'manifest.fr.webmanifest'].forEach(file => test(`the addresses of ${file} work in the subfolder of the site, and its icons exist`, () => {
    const manifest = JSON.parse(read(file));
    const files = listAppFiles();
    assert.ok(files.includes(file));
    assert.equal(manifest.start_url, './');
    assert.equal(manifest.scope, './');
    manifest.icons.forEach(({ src, sizes }) => {
        assert.ok(files.includes(src), src);
        const image = readFileSync(new URL(`../${src}`, import.meta.url));
        assert.equal(`${image.readUInt32BE(16)}x${image.readUInt32BE(20)}`, sizes);
    });
}));

test('every power has its drawing in the page and a meaning', () => {
    const page = read('index.html');
    stats.forEach(stat => {
        assert.ok(page.includes(`<path id="icon-${stat}"`), stat);
        assert.ok(statMeanings[stat], stat);
    });
});
