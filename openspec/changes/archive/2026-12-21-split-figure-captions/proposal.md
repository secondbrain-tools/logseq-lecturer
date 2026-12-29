# Split Figure captions

## Why and outcome
During Edit publication, an author currently duplicates a picture to give only the handout a numbered Caption. One block should keep the picture and its alternative text in both outputs. During Publish generation the next shared Figure should be Figure 1 on screen and Figure 2 in print.

## Scope
Modify authoring-ribbons/spec.md (Authoring) and slide-context-formatting/spec.md (Publishing and linked media). Keep shared graphs working. Exclude new counters, independent reference strings and changes to layout or visibility. Risk lies in accidentally restoring a cleared caption, losing text on Join or turning a reference into duplicate media.
