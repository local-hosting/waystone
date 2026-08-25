import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { codegenGeokitCrosswalk } from '../src/export/codegen-geokit-crosswalk.js';

const compile = path.join(os.homedir(), '.fieldwise/shapes/compile');
const mcSrc = path.join(os.homedir(), '.fieldwise/feeds/compile/demographics/market-cells.json');
const mcDst = path.join(compile, 'demographics-conus/market-cells.json');
if (fs.existsSync(mcSrc) && !fs.existsSync(mcDst)) {
  fs.mkdirSync(path.dirname(mcDst), { recursive: true });
  fs.copyFileSync(mcSrc, mcDst);
}

const result = codegenGeokitCrosswalk({
  crosswalkBuild: path.join(compile, 'us-geo-index'),
  geokitCrosswalkRoot: path.resolve('../../geokit/packages/crosswalk'),
  zipStatePath: path.join(
    os.homedir(),
    '.fieldwise/shapes/publish/country/us/indexes/zip-state.json'
  ),
});
console.log(JSON.stringify(result, null, 2));
