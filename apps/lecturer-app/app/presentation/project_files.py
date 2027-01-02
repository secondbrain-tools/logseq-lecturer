"""Checked directory walks and exclusive copies for local demonstration materials."""

from contextlib import contextmanager, ExitStack
from hashlib import sha256
import os
from pathlib import Path
import stat


def directory(value):
    path = Path(value).expanduser().absolute()
    if path.resolve(strict=True) != path or not path.is_dir() or path.parent == path:
        raise ValueError("Choose an existing folder without links or parent traversal.")
    return path


def separate(a, b):
    a, b = Path(a).resolve(), Path(b).resolve()
    if a.is_relative_to(b) or b.is_relative_to(a):
        raise ValueError("Project, output and session folders must be separate.")


def identity(path):
    info = directory(path).stat()
    return [info.st_dev, info.st_ino]


@contextmanager
def opened(root, relative=()):
    if not hasattr(os, "O_NOFOLLOW") or os.open not in os.supports_dir_fd:
        raise ValueError("Checked project copies are unavailable on this platform.")
    with ExitStack() as stack:
        fd = None
        for part in (*directory(root).parts, *relative):
            fd = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            stack.callback(os.close, fd)
        yield fd


def digest(fd, output=None):
    value = sha256()
    while data := os.read(fd, 1024 * 1024):
        value.update(data)
        if output is not None:
            output.write(data)
    return value.hexdigest()


def inventory(root, *, source=True):
    entries = {}

    def walk(fd, parts):
        names = set()
        for name in sorted(os.listdir(fd)):
            path = "/".join((*parts, name))
            if (
                name.casefold() in names
                or name.rstrip(" .") != name
                or "\\" in name
                or any(ord(char) < 32 for char in name)
            ):
                raise ValueError("Ambiguous project path: " + path)
            names.add(name.casefold())
            if source and name in (".git", "node_modules", ".lecturer"):
                continue
            if source and name.startswith(".env"):
                raise ValueError("Remove private environment files before copying: " + path)
            info = os.stat(name, dir_fd=fd, follow_symlinks=False)
            marker = (info.st_dev, info.st_ino)
            if stat.S_ISDIR(info.st_mode):
                entries[path] = ("dir", *marker)
                sub = os.open(name, os.O_DIRECTORY | os.O_NOFOLLOW | os.O_RDONLY, dir_fd=fd)
                try:
                    walk(sub, (*parts, name))
                finally:
                    os.close(sub)
            elif stat.S_ISREG(info.st_mode) and info.st_nlink == 1:
                file = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
                try:
                    if not stat.S_ISREG(os.fstat(file).st_mode):
                        raise ValueError("Project changed during review.")
                    entries[path] = ("file", *marker, digest(file))
                finally:
                    os.close(file)
            else:
                raise ValueError("Links and special entries are unsupported: " + path)

    with opened(root) as fd:
        info = os.fstat(fd)
        entries[""] = ("dir", info.st_dev, info.st_ino)
        walk(fd, ())
    return entries


def conflicts(tree, current):
    folded = {k.casefold(): k for k in current}
    result = []
    for path, entry in tree.items():
        existing = folded.get(path.casefold())
        if existing is not None and (existing != path or current[existing][0] != "dir" or entry[0] != "dir"):
            result.append(path)
    return result


def _check(fd, expected):
    info = os.fstat(fd)
    if (info.st_dev, info.st_ino) != expected[1:3]:
        raise ValueError("A reviewed directory changed. Review again.")


def install(source, destination, tree, current, omit=(), valid=lambda: True):
    """Exclusive file creation. Roll back only entries still owned and unchanged."""
    separate(source, destination)
    if inventory(source) != tree or inventory(destination, source=False) != current:
        raise ValueError("Files changed since review. Review again.")
    created = {}
    try:
        for path, entry in tree.items():
            if not path or any(path == item or path.startswith(item + "/") for item in omit):
                continue
            if not valid():
                raise ValueError("Project operation expired.")
            *parts, name = path.split("/")
            parent = "/".join(parts)
            with opened(destination, parts) as dst:
                _check(dst, created.get(parent) or current[parent])
                if path in current and entry[0] == "dir" and current[path][0] == "dir":
                    continue
                if any(n.casefold() == name.casefold() for n in os.listdir(dst)):
                    raise ValueError("File already exists: " + path)
                if entry[0] == "dir":
                    os.mkdir(name, 0o700, dir_fd=dst)
                    info = os.stat(name, dir_fd=dst, follow_symlinks=False)
                    created[path] = ("dir", info.st_dev, info.st_ino)
                else:
                    with opened(source, parts) as src:
                        _check(src, tree[parent])
                        with os.fdopen(
                            os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=src), "rb"
                        ) as file:
                            _check(file.fileno(), entry)
                            with os.fdopen(
                                os.open(name, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600, dir_fd=dst), "wb"
                            ) as out:
                                info = os.fstat(out.fileno())
                                created[path] = ("file", info.st_dev, info.st_ino, entry[-1])
                                if digest(file.fileno(), out) != entry[-1]:
                                    raise ValueError("Source file changed: " + path)
        installed = inventory(destination, source=False)
        if (
            not valid()
            or inventory(source) != tree
            or any(installed.get(k) != entry for k, entry in created.items())
        ):
            raise ValueError("Project changed during the operation.")
        return list(created)
    except Exception as error:
        retained = []
        for path, entry in reversed(list(created.items())):
            *parts, name = path.split("/")
            try:
                with opened(destination, parts) as dst:
                    _check(dst, created.get("/".join(parts)) or current["/".join(parts)])
                    info = os.stat(name, dir_fd=dst, follow_symlinks=False)
                    if (info.st_dev, info.st_ino) != entry[1:3]:
                        retained.append(path)
                    elif entry[0] == "dir":
                        os.rmdir(name, dir_fd=dst)
                    else:
                        with os.fdopen(os.open(name, os.O_RDONLY | os.O_NOFOLLOW, dir_fd=dst), "rb") as f:
                            if digest(f.fileno()) != entry[-1]:
                                retained.append(path)
                            else:
                                os.unlink(name, dir_fd=dst)
            except (OSError, ValueError):
                retained.append(path)
        if retained:
            raise ValueError("Check retained files before retrying: " + ", ".join(retained)) from error
        raise


def copy_project(source, target):
    separate(source, target)
    tree = inventory(source)
    target.mkdir(mode=0o700, parents=True, exist_ok=False)
    install(source, target, tree, inventory(target))
    return target


class SessionFiles:
    def __init__(self, base, protected):
        self.base = base
        self.protected = protected

    def checked(self, binding):
        path = directory(binding["path"])
        if identity(path) != binding.get("identity"):
            raise ValueError("The approved folder has changed. Reopen this Project.")
        for root in self.protected:
            separate(path, root)
        return path

    def inspect(self, binding, step, current):
        source = directory(self.checked(binding) / "steps" / step)
        tree = inventory(source)
        previous = inventory(current, source=False) if current else {}
        return source, tree, previous, conflicts(tree, previous)

    def replace(self, source, tree, current, previous, valid, activate):
        from uuid import uuid4
        import shutil

        target = self.base / str(uuid4())
        target.mkdir(mode=0o700, parents=True)
        try:
            install(source, target, tree, inventory(target), valid=valid)
            if current and inventory(current, source=False) != previous:
                raise ValueError("Live files changed. Review again.")
            if not valid():
                raise ValueError("Session ended.")
            activate(target)
        except Exception:
            shutil.rmtree(target, ignore_errors=True)
            raise

    add = staticmethod(install)
