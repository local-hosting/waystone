/**
 * Pack manifest — offline / edge bundle index over compile `build/` artifacts.
 */

export type PackArtifactEntry = {
  relativePath: string;
  bytes: number;
};

export type PackStackSummary = {
  stackId: string;
  buildDir: string;
  catalogPath?: string;
  artifactCount: number;
  totalBytes: number;
  artifacts: PackArtifactEntry[];
};

export type PackManifestV1 = {
  version: 1;
  profile: string;
  builtAt: string;
  stacks: PackStackSummary[];
};

export const PACK_PROFILES = ['platform', 'edge-local'] as const;
export type PackProfile = (typeof PACK_PROFILES)[number];

export function isPackProfile(value: string): value is PackProfile {
  return (PACK_PROFILES as readonly string[]).includes(value);
}
