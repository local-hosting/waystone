import * as fs from 'fs';
import * as path from 'path';
import { codegenGeokitCrosswalk } from '../core/crosswalk/codegen-geokit-crosswalk.js';
import { resolveSiblingGeokitCrosswalkRoot } from '../src/lib/geokit-install-paths.js';
import {
  feedsCompilePath,
  shapesCompilePath,
  shapesPublishPath,
} from '../src/pipeline/workspace/data-home.js';

const compile = shapesCompilePath();
const mcSrc = feedsCompilePath('demographics', 'market-cells.json');
const mcDst = path.join(compile, 'demographics-conus/market-cells.json');
if (fs.existsSync(mcSrc) && !fs.existsSync(mcDst)) {
  fs.mkdirSync(path.dirname(mcDst), { recursive: true });
  fs.copyFileSync(mcSrc, mcDst);
}

const result = codegenGeokitCrosswalk({
  usCrosswalkBuild: path.join(compile, 'us-crosswalk'),
  geokitCrosswalkRoot: resolveSiblingGeokitCrosswalkRoot() ?? undefined,
  zipStatePath: path.join(shapesPublishPath(), 'country/us/indexes/zip-state.json'),
});
console.log(JSON.stringify(result, null, 2));
