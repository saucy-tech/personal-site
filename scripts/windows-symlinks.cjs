// Preloaded by `pnpm test:worker` so the OpenNext build works on Windows; does
// nothing elsewhere. OpenNext copies pnpm's package links before their targets
// exist, and Windows then guesses "file link" for what is a directory, which
// esbuild cannot read ("Access is denied"). Only links to packages are dangling
// at that point, so treat an unresolved target as a directory.
if (process.platform === 'win32') {
  const fs = require('node:fs');
  const path = require('node:path');
  const { syncBuiltinESMExports } = require('node:module');

  const { symlinkSync } = fs;
  fs.symlinkSync = (target, link, type) => {
    const resolved = path.resolve(path.dirname(String(link)), String(target));
    return symlinkSync(target, link, type ?? (fs.existsSync(resolved) ? undefined : 'dir'));
  };
  syncBuiltinESMExports();
}
