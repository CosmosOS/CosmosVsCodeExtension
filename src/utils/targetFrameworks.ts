/** A .NET version a Cosmos kernel can target. */
export interface TargetFramework {
    /** As the project file names it. */
    value: string;
    label: string;
}

/** The .NET versions a Cosmos kernel can target, oldest first. */
export const TARGET_FRAMEWORKS: readonly TargetFramework[] = [
    { value: 'net10.0', label: '.NET 10' },
    { value: 'net11.0', label: '.NET 11' }
];

/**
 * Whether a kernel template takes --framework, read from the output of
 * `dotnet new <template> --help`. The templates from before .NET 11 support
 * take no such option and create net10.0 kernels.
 */
export function acceptsFramework(helpOutput: string): boolean {
    return /(?:^|\s)--framework(?=\s|$)/m.test(helpOutput);
}
