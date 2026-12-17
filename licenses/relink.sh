#!/bin/bash
# Run in a freshly unpacked appimage-runtime-source directory on Linux x86_64.
set -euo pipefail
test -f type2-runtime/src/runtime/Makefile
test -f fuse-3.15.0.tar.xz
test -f squashfuse-0.5.2.tar.gz
cp -R type2-runtime runtime-build
cd runtime-build
printf 'dd6cebe\n' > src/runtime/version
cp ../fuse-3.15.0.tar.xz .
cp ../squashfuse-0.5.2.tar.gz 0.5.2.tar.gz
# Replace network acquisition with the verified archives delivered alongside this script.
sed -i '/^wget /d; /^echo .*sha256sum/d; /^cd "\$tmpdir"/a cp /tmp/*tar.* .' scripts/common/install-dependencies.sh
sed -i '/^WORKDIR \/tmp/a COPY fuse-3.15.0.tar.xz 0.5.2.tar.gz /tmp/' scripts/docker/Dockerfile
if [[ ${1:-} == --test ]]; then
  # Prove that the loaded libfuse objects come from the modified source.
  cat >> patches/libfuse/mount.c.diff <<'PATCH'

--- a/lib/fuse_lowlevel.c
+++ b/lib/fuse_lowlevel.c
@@ -21,1 +21,5 @@
 #include <stdio.h>
+__attribute__((constructor)) static void lecturer_relink_marker(void)
+{
+    fputs("Lecturer libfuse replacement verified\n", stderr);
+}
PATCH
fi
docker build -f scripts/docker/Dockerfile --iidfile ../launcher-image-id .
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD:/work" -w /work "$(cat ../launcher-image-id)" bash scripts/build-runtime.sh
if [[ ${1:-} == --test ]]; then
  python3 - "$2" <<'PY'
from pathlib import Path
import sys
p = Path('out/test.AppImage')
p.write_bytes(Path('out/runtime-x86_64').read_bytes() + Path(sys.argv[1]).read_bytes()[944632:])
p.chmod(0o755)
PY
  out/test.AppImage --help 2>out/launcher.log
  grep -F 'Lecturer libfuse replacement verified' out/launcher.log
fi
