import * as fs from 'fs';
import * as path from 'path';

/**
 * Resolves the kernel ELF on disk. Cosmos.Sdk routes outputs to a repo-level
 * artifacts directory (`<workspace>/artifacts/bin/<proj>/debug_linux-<arch>/`),
 * but a few older project layouts still drop the binary under
 * `<projectDir>/bin/Debug/<tfm>/linux-<arch>/`, one folder per target
 * framework built (net10.0, net11.0). Try the modern path first, then the
 * legacy folders, the one written last first. Returns undefined when no ELF
 * is found.
 */
export function resolveKernelElf(
    workspaceFolder: string,
    projectDir: string,
    projectName: string,
    arch: string
): string | undefined {
    const candidates = [
        // Modern: Cosmos.Sdk-routed artifacts directory.
        path.join(workspaceFolder, 'artifacts', 'bin', projectName, `debug_linux-${arch}`),
        // Legacy: plain dotnet output under the project.
        ...legacyOutputDirs(projectDir, arch)
    ];

    for (const dir of candidates) {
        if (!fs.existsSync(dir)) {
            continue;
        }
        // Prefer "<projectName>.elf" if it exists, otherwise the first ELF.
        const named = path.join(dir, `${projectName}.elf`);
        if (fs.existsSync(named)) {
            return named;
        }
        try {
            const elfs = fs.readdirSync(dir).filter(f => f.endsWith('.elf'));
            if (elfs.length > 0) {
                return path.join(dir, elfs[0]);
            }
        } catch {
            // ignore directory read errors and keep trying alternatives
        }
    }

    return undefined;
}

/** `<projectDir>/bin/Debug/<tfm>/linux-<arch>/` for every target framework built, the one written last first. */
function legacyOutputDirs(projectDir: string, arch: string): string[] {
    const root = path.join(projectDir, 'bin', 'Debug');
    try {
        return fs.readdirSync(root)
            .map(framework => path.join(root, framework, `linux-${arch}`))
            .filter(dir => fs.existsSync(dir))
            .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    } catch {
        return [];
    }
}
