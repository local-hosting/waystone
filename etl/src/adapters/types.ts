/** Colocated adapter workspace — data, staging, optional compile + deliver. */
export type AdapterWorkspace = {
  readonly id: string;
  readonly root: string;
  readonly data: string;
  readonly staging: string;
};

export type AdapterCompileWorkspace = AdapterWorkspace & {
  readonly compileBuild: string;
  readonly usCrosswalkBuild: string;
  readonly demographicsBuild: string;
};

export type AdapterDeliverWorkspace = AdapterWorkspace & {
  readonly deliver: string;
  readonly deliverBuild: string;
};
