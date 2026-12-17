# Replace libfuse in the AppImage launcher

The included type2-runtime source corresponds to dd6cebe. Its build applies
patches/libfuse/mount.c.diff to libfuse 3.15.0. The archive includes the original
library, squashfuse, the launcher and their respective notices. Review the
scripts and patches before executing them.

On Linux x86_64, unpack this archive into a fresh directory. Install Docker,
Bash, Python 3 and the system FUSE prerequisites. The container build needs
network access for the Alpine image, compiler and system packages. To change
libfuse, unpack fuse-3.15.0.tar.xz, edit its sources and recreate the archive
with the same top-level directory. Run `bash relink.sh` from the extracted
directory. The replacement launcher is runtime-build/out/runtime-x86_64.

To test a marked variant, start again in a fresh directory. Run
`bash relink.sh --test /absolute/path/to/the/released.AppImage`. Use the
matching Lecturer image only. This combines the new launcher with a copy of
the original SquashFS payload and runs its help command through the mount.
The marker in the log confirms execution of the replacement library.
The original AppImage is preserved. For a normal replacement use the same
concatenation in relink.sh without the test patch. The payload offset is
specific to the supplied launcher. Keep the library notices with the result.
