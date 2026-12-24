// Writes app-files.js, the list of files that the installed game keeps on the
// device. Run it (npm run files) after adding, renaming or removing a file.
import { readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const LIST = new URL('app-files.js', root);
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'manifest.en.webmanifest', 'manifest.es.webmanifest', 'manifest.fr.webmanifest', 'style.css'];
const FOLDERS = { fonts: '.woff2', img: '.png', js: '.js' };

export function listAppFiles() {
    const inFolders = Object.entries(FOLDERS).flatMap(([folder, extension]) =>
        readdirSync(new URL(folder, root), { recursive: true })
            .filter(file => file.endsWith(extension))
            .map(file => `${folder}/${file.replaceAll('\\', '/')}`)
            .sort());
    return [...FILES, ...inFolders];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const files = listAppFiles();
    writeFileSync(LIST, `// Written by tools/list-app-files.js (npm run files). Don't edit by hand.\nself.APP_FILES = ${JSON.stringify(files, null, 4)};\n`);
    console.log(`${files.length} files in app-files.js`);
}
