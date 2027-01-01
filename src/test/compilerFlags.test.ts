import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import Module = require('node:module');

// project.ts imports the vscode API, which exists only inside VS Code. Nothing used here calls it.
const loader = Module as any;
const load = loader._load;
loader._load = (request: string, ...rest: unknown[]) => request === 'vscode' ? {} : load(request, ...rest);
const { parseProjectProperties, saveProjectProperties } = require('../utils/project') as typeof import('../utils/project');

const FLAGS = '-O2 -nostdinc -DFOO';

/** Opens a project holding the properties, edits it as the page does, and returns the file saved. */
function save(properties: string, edit: (flags: string) => string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cosmos-flags-'));
    try {
        const file = path.join(dir, 'K.csproj');
        fs.writeFileSync(file, `<Project>\n  <PropertyGroup>\n    <TargetFramework>net10.0</TargetFramework>${properties}\n  </PropertyGroup>\n</Project>\n`);
        const props = parseProjectProperties(file);
        saveProjectProperties(file, { ...props, cCompilerFlags: edit(props.cCompilerFlags) });
        return fs.readFileSync(file, 'utf8');
    } finally {
        fs.rmSync(dir, { recursive: true });
    }
}

test('the flags are written under the name Cosmos reads, and emptied they are removed', () => {
    const saved = save('', () => FLAGS);
    assert.ok(saved.includes(`<CCCompilerFlags>${FLAGS}</CCCompilerFlags>`));
    assert.ok(!saved.includes('GCCCompilerFlags'));
    assert.ok(!save(`\n    <CCCompilerFlags>${FLAGS}</CCCompilerFlags>`, () => '').includes('CompilerFlags'));
});

test('flags saved under the old name are shown, and move to the new one', () => {
    const saved = save(`\n    <GCCCompilerFlags>${FLAGS}</GCCCompilerFlags>`, flags => {
        assert.equal(flags, FLAGS);
        return flags;
    });
    assert.ok(saved.includes(`<CCCompilerFlags>${FLAGS}</CCCompilerFlags>`));
    assert.ok(!saved.includes('GCCCompilerFlags'));
});

test('with both names, the one Cosmos reads wins', () => {
    const saved = save(`\n    <GCCCompilerFlags>-Os</GCCCompilerFlags>\n    <CCCompilerFlags>${FLAGS}</CCCompilerFlags>`, flags => flags);
    assert.ok(saved.includes(`<CCCompilerFlags>${FLAGS}</CCCompilerFlags>`));
    assert.ok(!saved.includes('-Os'));
});
