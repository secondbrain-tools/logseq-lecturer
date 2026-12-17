"""The main window's size: fitted to the screen, never smaller than its content, remembered (F40)."""
import re
from typing import NamedTuple

DEFAULT = (960, 760)
SCREEN_SHARE = 0.9
_GEOMETRY = re.compile(r"(\d+)x(\d+)[+-](-?\d+)[+-](-?\d+)$")


class Plan(NamedTuple):
    geometry: str
    minsize: tuple[int, int]


def plan(requested, screen, saved=None) -> Plan:
    """Geometry and minimum size for a window whose content requests ``requested`` pixels.

    The minimum size is the requested size, capped at 90 % of the screen, so no control
    is cut off. A saved "WxH+X+Y" is kept, enlarged to the minimum and moved back onto
    the screen; without one the window is the larger of 960 × 760 and its requested size,
    capped at the screen share and centred.
    """
    cap = (int(screen[0] * SCREEN_SHARE), int(screen[1] * SCREEN_SHARE))
    minimum = (min(requested[0], cap[0]), min(requested[1], cap[1]))
    match = _GEOMETRY.match(saved or "")
    if match and int(match[1]) > 0 and int(match[2]) > 0:
        width = min(max(int(match[1]), minimum[0]), screen[0])
        height = min(max(int(match[2]), minimum[1]), screen[1])
        x = min(max(int(match[3]), 0), screen[0] - width)
        y = min(max(int(match[4]), 0), screen[1] - height)
    else:
        width = min(max(DEFAULT[0], requested[0]), cap[0])
        height = min(max(DEFAULT[1], requested[1]), cap[1])
        x, y = (screen[0] - width) // 2, (screen[1] - height) // 2
    return Plan(f"{width}x{height}+{x}+{y}", minimum)


def fit_window(root, saved=None):
    """Apply ``plan`` to a Tk window after its widgets are built."""
    root.update_idletasks()
    result = plan((root.winfo_reqwidth(), root.winfo_reqheight()),
                  (root.winfo_screenwidth(), root.winfo_screenheight()), saved)
    root.minsize(*result.minsize)
    root.geometry(result.geometry)
    return result
