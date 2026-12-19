# Replace libfuse in the AppImage launcher

The included type2-runtime source corresponds to dd6cebe. Its build applies
patches/libfuse/mount.c.diff to libfuse 3.15.0. The archive includes the original
library, squashfuse, the launcher and their respective notices. Review the
scripts and patches before executing them.

On Linux x86_64, unpack `corresponding-source.tar.xz` into a fresh directory.
Run `cd appimage-runtime` from the extracted root. Install Docker,
Bash, Python 3 and the system FUSE prerequisites. The container build needs
network access for the Alpine image, compiler and system packages. To change
libfuse, unpack fuse-3.15.0.tar.xz, edit its sources and recreate the archive
with the same top-level directory. Run `bash relink.sh` inside
`appimage-runtime/`. The replacement launcher is runtime-build/out/runtime-x86_64.

To test a marked variant, start again in a fresh copy of
`appimage-runtime/`. Run
`bash relink.sh --test /absolute/path/to/the/released.AppImage`. Use the
matching Lecturer image only. This combines the new launcher with a copy of
the original SquashFS payload and runs its help command through the mount.
Check for CLI help on standard output and the marker in `runtime-build/out/launcher.log`.
If mounting fails, inspect that log for the FUSE error. A marker alone
confirms that the replacement library loaded. It does not prove that
the payload mounted. An extraction-only run cannot qualify a release.
The original AppImage is preserved. For a normal replacement use the same
concatenation in relink.sh without the test patch. The payload offset is
specific to the supplied launcher. Keep the library notices with the result.
