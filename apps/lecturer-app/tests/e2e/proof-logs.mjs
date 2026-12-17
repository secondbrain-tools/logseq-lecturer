// Proof logs are development output that the repository does not track (ADR-suite-012).
// Live and proof runs write them below output/proof-logs/ or $LECTURER_PROOF_LOG_DIR.
import path from 'node:path';

export function proofLogRoot(root) {
  return process.env.LECTURER_PROOF_LOG_DIR || path.join(root, 'output/proof-logs');
}

export function proofLogPath(root, ...parts) {
  const relative = path.join(...parts);
  if (path.isAbsolute(relative) || relative.split(path.sep).includes('..')) throw new Error(`Invalid proof log path: ${relative}`);
  return path.join(proofLogRoot(root), relative);
}
