"""Locate proof logs: development output that the repository does not track (ADR-suite-012).

Proof, qualification and live-test runs write their reports below output/proof-logs/
or below $LECTURER_PROOF_LOG_DIR. Tracked check inputs, such as the frozen contract
baseline and the pinned proof inputs, stay under tests/verification-inputs/."""
import os
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
ENVIRONMENT='LECTURER_PROOF_LOG_DIR'

def proof_log_root():
    configured=os.environ.get(ENVIRONMENT)
    return Path(configured) if configured else ROOT/'output/proof-logs'

def proof_log_dir(task):
    """Return a proof log path below the root, for example M10-04/qualification or
    M10-08/field-producers.json, and create its folder: a path with a file suffix
    gets its parent folder, any other path is created as a folder."""
    relative=Path(task)
    if relative.is_absolute() or '..' in relative.parts or not relative.parts:raise ValueError(f'Invalid proof log task: {task}')
    path=proof_log_root()/relative
    (path.parent if path.suffix else path).mkdir(parents=True,exist_ok=True)
    return path
