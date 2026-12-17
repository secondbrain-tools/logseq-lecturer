from __future__ import annotations

import argparse


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Open a presentation in pywebview")
    parser.add_argument("--url", required=True)
    parser.add_argument("--title", default="Presentation")
    parser.add_argument("--gui", default=None, help="Optional pywebview GUI backend")
    args = parser.parse_args(argv)

    try:
        import webview  # type: ignore
    except ImportError as exc:
        raise SystemExit(
            "pywebview is not installed. Install it or choose another presentation runtime."
        ) from exc

    webview.create_window(args.title, args.url)
    webview.start(gui=args.gui)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
