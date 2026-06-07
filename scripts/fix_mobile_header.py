#!/usr/bin/env python3
"""
Remove ALL @media (max-width: 768px) blocks from Header.module.css,
then append the correct one. Idempotent.
"""
from pathlib import Path
import sys

CSS_PATH = Path("src/components/Header.module.css")

NEW_BLOCK = """/* ── Mobile ────────────────────────────────────────────── */
@media (max-width: 768px) {
  .header {
    flex-wrap: wrap;
    padding: 10px 16px 0;
    gap: 8px;
    row-gap: 0;
  }

  .left {
    flex: 0 1 auto;
    min-width: 0;
  }

  .right {
    flex: 0 0 auto;
    margin-left: auto;
  }

  .wordmark {
    font-size: 1.25rem;
  }

  .clock {
    display: none;
  }

  .badge {
    display: none;
  }

  /* Force nav to its own full-width row */
  .nav {
    order: 3;
    flex: 0 0 100%;
    width: 100%;
    justify-content: flex-start;
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
    padding-bottom: 10px;
    margin-top: 4px;
    gap: 4px;
    -webkit-mask-image: linear-gradient(to right, black 85%, transparent 100%);
    mask-image: linear-gradient(to right, black 85%, transparent 100%);
  }

  .nav::-webkit-scrollbar {
    display: none;
  }

  .navTab {
    font-size: 0.75rem;
    padding: 5px 10px;
    white-space: nowrap;
    flex-shrink: 0;
  }
}"""


def find_media_block(css: str, marker: str = "@media (max-width: 768px)") -> tuple[int, int] | None:
    """Return (start, end) of the first @media block found, or None."""
    start = css.find(marker)
    if start == -1:
        return None
    open_brace = css.find("{", start)
    if open_brace == -1:
        return None
    depth = 0
    for i in range(open_brace, len(css)):
        if css[i] == "{":
            depth += 1
        elif css[i] == "}":
            depth -= 1
            if depth == 0:
                return (start, i + 1)
    return None


def strip_leading_comment(css: str, start: int) -> int:
    """Walk backwards from `start` to swallow a preceding `/* ... */` comment
    on its own line(s), so we don't leave orphaned section headers."""
    # Look backwards for /* on a comment line directly above
    head = css[:start].rstrip()
    if head.endswith("*/"):
        comment_open = head.rfind("/*")
        if comment_open != -1:
            # Only swallow if the comment is on its own (nothing but whitespace
            # between the comment and the start of the media block)
            between = css[comment_open : start].strip()
            # `between` is the comment + maybe whitespace; check the line above
            # the comment is empty or end of another rule
            before_comment = css[:comment_open].rstrip()
            if before_comment == "" or before_comment[-1] in "};":
                return comment_open
    return start


def main() -> int:
    if not CSS_PATH.exists():
        print(f"ERROR: {CSS_PATH} not found.", file=sys.stderr)
        return 1

    css = CSS_PATH.read_text()
    original = css

    removed = 0
    while True:
        span = find_media_block(css)
        if span is None:
            break
        start, end = span
        start = strip_leading_comment(css, start)
        css = css[:start].rstrip() + "\n" + css[end:].lstrip("\n")
        removed += 1

    # Append the canonical block
    new_css = css.rstrip() + "\n\n" + NEW_BLOCK + "\n"

    # Backup and write
    backup = CSS_PATH.with_suffix(CSS_PATH.suffix + ".bak2")
    backup.write_text(original)
    CSS_PATH.write_text(new_css)

    print(f"✓ removed {removed} existing @media block(s), appended canonical block")
    print(f"  backup → {backup}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
