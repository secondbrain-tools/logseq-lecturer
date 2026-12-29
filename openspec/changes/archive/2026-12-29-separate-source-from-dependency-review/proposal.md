# Separate source edits from dependency approval

## Outcome

Maintainers can edit already classified project source and templates without refreshing dependency evidence or granting release approval again. Package inspection must still detect a stale build. The Preview change exposed the overlap when two runtime scripts changed without introducing any dependencies.

## Scope

Change the suite-release-ci dependency comparison and product inspection. Retain the existing license grants, explicit inventory approval, candidate qualification and publication boundaries.
