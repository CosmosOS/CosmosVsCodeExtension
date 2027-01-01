import * as assert from 'node:assert/strict';
import { test } from 'node:test';
import { readOptimizeDebug, writeOptimizeDebug } from '../utils/optimize';

const DEBUG_OFF = `<CosmosOptimize Condition="'$(Configuration)' == 'Debug'">false</CosmosOptimize>`;

function project(...properties: string[]): string {
    return ['<Project Sdk="Cosmos.Sdk/3.0.111">', '  <PropertyGroup>', '    <OutputType>Exe</OutputType>',
        ...properties.map(p => `    ${p}`), '  </PropertyGroup>', '</Project>', ''].join('\n');
}

test('off is written for Debug only, and on again leaves the file as it was', () => {
    for (const before of [project(), project().replace(/\n/g, '\r\n')]) {
        const off = writeOptimizeDebug(before, false);
        assert.ok(off.includes(`    ${DEBUG_OFF}`));
        assert.equal(readOptimizeDebug(off), false);
        assert.equal(off.includes('\r\n'), before.includes('\r\n'));
        assert.equal(writeOptimizeDebug(off, true), before);
    }
});

test('saving twice adds nothing', () => {
    const off = writeOptimizeDebug(project(), false);
    assert.equal(writeOptimizeDebug(off, false), off);
    assert.equal(writeOptimizeDebug(project(), true), project());
});

test('the forms written by hand are read and kept', () => {
    const inGroup = project().replace('</Project>',
        `  <PropertyGroup Condition="'$(Configuration)' == 'Debug'">\n    <CosmosOptimize>false</CosmosOptimize>\n  </PropertyGroup>\n</Project>`);
    for (const byHand of [inGroup, project('<CosmosOptimize>false</CosmosOptimize>'), project('<CosmosOptimize> False </CosmosOptimize>')]) {
        assert.equal(readOptimizeDebug(byHand), false);
        assert.equal(writeOptimizeDebug(byHand, false), byHand);
        const on = writeOptimizeDebug(byHand, true);
        assert.equal(readOptimizeDebug(on), true);
        assert.ok(!on.includes('CosmosOptimize'));
    }
});

test('an explicit true does not win over off', () => {
    const on = project('<CosmosOptimize>true</CosmosOptimize>');
    assert.equal(readOptimizeDebug(on), true);
    assert.equal(writeOptimizeDebug(on, true), on);
    const off = writeOptimizeDebug(on, false);
    assert.equal(off.match(/<CosmosOptimize/g)!.length, 1);
    assert.ok(off.includes(DEBUG_OFF));
});
