// Removes the build output before a fresh build.
import { rmSync } from 'node:fs';
import { join } from 'node:path';

import { repoRoot } from './lib.ts';

rmSync(join(repoRoot, 'dist'), { recursive: true, force: true });
