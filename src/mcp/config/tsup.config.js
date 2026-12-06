import { createLibraryTsupConfig } from '../../../config/tsup.library.config.js';

export default createLibraryTsupConfig(new URL('..', import.meta.url).pathname);
