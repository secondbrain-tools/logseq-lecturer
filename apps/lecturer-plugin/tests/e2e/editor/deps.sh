"$PYTHON" -m venv --without-pip dependencies
for dependency in "$ROOT"/apps/lecturer-app/.venv/lib/python3.13/site-packages/*; do
 case "${dependency##*/}" in __*|logseq_lecturer*|*.pth) continue;; esac
 ln -s "$dependency" dependencies/lib/python3.13/site-packages/
done
export PYTHON="$PWD/dependencies/bin/python"
