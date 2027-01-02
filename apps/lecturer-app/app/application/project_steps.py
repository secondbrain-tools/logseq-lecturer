"""One reviewed request per step, scoped to a single runtime session."""

from dataclasses import dataclass, field
from secrets import token_hex
from time import monotonic

from app.authoring.projects import valid_key


@dataclass
class ProjectSteps:
    files: object
    instructions: dict
    bindings: dict
    active: dict
    valid: object
    activate: object
    reviews: dict = field(default_factory=dict)
    outcomes: dict = field(default_factory=dict)
    revisions: dict = field(default_factory=dict)

    def review(self, occurrence):
        if not self.valid() or occurrence not in self.instructions:
            raise ValueError("Refresh the active Project session.")
        page = self.instructions[occurrence]
        key, action, step = page["projectKey"], page["action"], page["step"]
        binding = self.bindings.get(key)
        if not binding or binding["mode"] != "steps" or not valid_key(key):
            raise ValueError("Choose Prepared steps for this Project in Workspaces.")
        current = self.active.get(key)
        if action in ("continue", "add") and not current:
            raise ValueError("Load the starter with Replace first.")
        self.files.checked(binding)
        if action == "continue":
            return {"done": True, "message": "Continuing with the current files."}
        if action not in ("add", "replace") or not valid_key(step):
            raise ValueError("Invalid prepared step.")
        source, tree, previous, conflicts = self.files.inspect(binding, step, current)
        token = token_hex(24)
        self.reviews = {k: v for k, v in self.reviews.items() if v[0] > monotonic()}
        self.reviews[token] = (
            monotonic() + 300,
            key,
            action,
            self.revisions.get(key),
            current,
            source,
            tree,
            previous,
            conflicts,
        )
        return dict(
            review=token,
            action=action,
            project=key,
            step=step,
            count=len(tree) - 1,
            conflicts=conflicts[:40],
            total=len(conflicts),
            replacing=bool(current),
        )

    def apply(self, token, *, omit=False):
        if not self.valid():
            raise ValueError("Project session expired.")
        if token in self.outcomes:
            return self.outcomes[token]
        review = self.reviews.pop(token, None)
        if not review:
            raise ValueError("Review the step again.")
        expiry, key, action, revision, current, source, tree, previous, conflicts = review
        if expiry <= monotonic() or self.revisions.get(key) != revision or current != self.active.get(key):
            raise ValueError("The Project changed. Review the step again.")
        self.files.checked(self.bindings[key])
        if conflicts and action == "add" and not omit:
            raise ValueError("Review conflicting files first.")
        if action == "replace":
            self.files.replace(
                source, tree, current, previous, self.valid, lambda folder: self.activate(key, folder)
            )
        else:
            self.files.add(source, current, tree, previous, conflicts, self.valid)
        self.revisions[key] = token
        self.outcomes[token] = dict(done=True, message=f"{key} · {action.title()} completed.")
        return self.outcomes[token]
