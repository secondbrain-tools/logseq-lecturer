"""Decide when a file observation can be reused across publication attempts."""


def digest_outside_write_tick(hashed_at_ns, mtime_ns, ctime_ns):
    """Same-size writes can share both timestamps on a coarse filesystem.

    Apply the two-second margin at the start of hashing. Waiting before
    looking up an old digest cannot make its original observation reliable.
    """
    return hashed_at_ns - max(mtime_ns, ctime_ns) > 2_000_000_000
