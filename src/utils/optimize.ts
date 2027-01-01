/**
 * Whether Debug builds of the kernel are optimized: the CosmosOptimize property
 * of the project file, on unless the file turns it off.
 *
 * Off is written with a Debug condition on the element, so a Release build stays
 * optimized. It is read back under any condition, on the element or on its group:
 * the Cosmos docs put it in a PropertyGroup of the Debug configuration.
 */
const DEBUG_OFF = `<CosmosOptimize Condition="'$(Configuration)' == 'Debug'">false</CosmosOptimize>`;

/** The property with any attributes, holding the given value. */
function element(value: string): string {
    return `<CosmosOptimize(?:\\s[^>]*)?>\\s*${value}\\s*</CosmosOptimize>`;
}

/** Removes the elements, along with the line each one sat on. */
function remove(content: string, value: string): string {
    return content
        .replace(new RegExp(`\\r?\\n[ \\t]*${element(value)}[ \\t]*(?=\\r?\\n)`, 'gi'), '')
        .replace(new RegExp(element(value), 'gi'), '');
}

export function readOptimizeDebug(content: string): boolean {
    return !new RegExp(element('false'), 'i').test(content);
}

export function writeOptimizeDebug(content: string, optimize: boolean): string {
    // Every save of the panel comes through here: a file that already says so keeps its form.
    if (readOptimizeDebug(content) === optimize) {
        return content;
    }
    if (optimize) {
        return remove(content, 'false');
    }

    // An explicit "true" further down would win over the element added here.
    content = remove(content, '[^<]*');
    const group = content.match(/<PropertyGroup[^>]*>/);
    if (!group) {
        return content;
    }
    const at = group.index! + group[0].length;
    const newline = content.includes('\r\n') ? '\r\n' : '\n';
    return `${content.slice(0, at)}${newline}    ${DEBUG_OFF}${content.slice(at)}`;
}
