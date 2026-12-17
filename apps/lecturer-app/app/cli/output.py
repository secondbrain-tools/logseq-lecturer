"""The command-line contract: text or one versioned JSON document, and the exit codes (ADR-suite-014)."""
import json
import sys

SCHEMA = 'logseq-lecturer/cli-v1'
EVENT_SCHEMA = 'logseq-lecturer/cli-v1-event'
OK, FAILED, USAGE, UNAVAILABLE, REFERENCE = 0, 1, 2, 3, 4
SIGINT, SIGTERM = 130, 143


class CliError(Exception):
    """A failure with its exit code, code and readable message."""

    def __init__(self, exit_code, code, message, *, result=None, problems=None, diagnostics=None, status='failed'):
        super().__init__(message)
        self.exit_code = exit_code
        self.code = code
        self.message = message
        self.result = result
        self.problems = problems
        self.diagnostics = diagnostics
        self.status = status


class Reply:
    """What a command returns: its result, the text lines for people and the exit code."""

    def __init__(self, result, text=(), *, status='ok', exit_code=OK, problems=None, diagnostics=None):
        self.result = result
        self.text = list(text)
        self.status = status
        self.exit_code = exit_code
        self.problems = problems
        self.diagnostics = diagnostics


def envelope(command, status, result, *, problems=None, diagnostics=None, error=None):
    document = {'schema': SCHEMA, 'command': command, 'status': status, 'result': result}
    if problems:
        document['problems'] = problems
    if diagnostics:
        document['diagnostics'] = diagnostics
    if error is not None:
        document['error'] = error
    return document


def dumps(document):
    return json.dumps(document, ensure_ascii=False, default=str)


class Console:
    """Standard output carries the result; progress and log lines go to standard error."""

    def __init__(self, fmt='text', quiet=False, stdout=None, stderr=None):
        self.format = fmt
        self.quiet = quiet
        self.stdout = stdout or sys.stdout
        self.stderr = stderr or sys.stderr

    @property
    def json(self):
        return self.format == 'json'

    def progress(self, message):
        if not self.quiet and message:
            print(message, file=self.stderr, flush=True)

    def emit(self, command, reply):
        if self.json:
            print(dumps(envelope(command, reply.status, reply.result, problems=reply.problems,
                                 diagnostics=reply.diagnostics)), file=self.stdout, flush=True)
        else:
            for line in reply.text:
                print(line, file=self.stdout)
            for problem in reply.problems or ():
                print(problem_line(problem), file=self.stdout)
            self.stdout.flush()
        return reply.exit_code

    def fail(self, command, error):
        details = {'code': error.code, 'message': error.message}
        if self.json:
            print(dumps(envelope(command, error.status, error.result, problems=error.problems,
                                 diagnostics=error.diagnostics, error=details)), file=self.stdout, flush=True)
        else:
            for problem in error.problems or ():
                print(problem_line(problem), file=self.stdout)
            print(f'{error.message} ({error.code})', file=self.stderr, flush=True)
        return error.exit_code

    def event(self, kind, payload):
        if self.json:
            print(dumps({'schema': EVENT_SCHEMA, 'event': kind, **payload}), file=self.stdout, flush=True)
        else:
            print(payload.get('text') or kind, file=self.stdout, flush=True)


def problem_line(problem):
    """One readable problem as the desktop Problems list words it."""
    parts = [problem.get('summary') or '']
    if problem.get('output'):
        parts[0] += f" [{problem['output']}]"
    if problem.get('location'):
        parts.append(problem['location'])
    if problem.get('action'):
        parts.append(problem['action'])
    prefix = {'error': 'Error', 'warning': 'Warning'}.get(problem.get('severity'), 'Note')
    return prefix + ': ' + ' — '.join(part for part in parts if part)


def table(rows, headers):
    """Plain aligned columns for text output."""
    rows = [[str(cell) for cell in row] for row in rows]
    widths = [max([len(header)] + [len(row[index]) for row in rows]) for index, header in enumerate(headers)]
    lines = ['  '.join(header.ljust(widths[index]) for index, header in enumerate(headers)).rstrip()]
    lines += ['  '.join(cell.ljust(widths[index]) for index, cell in enumerate(row)).rstrip() for row in rows]
    return lines
