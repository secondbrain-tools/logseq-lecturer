from app.logseq.presentation_selection import group_presentations


def test_group_presentations_uses_page_identity_and_shows_only_matching_branches():
    courses = ("courses", "Courses")
    physics = ("physics", "Physics")
    labs = [
        ("p1", "Intro", (courses, ("lab-1", "Lab"))),
        ("p2", "Quiz", (courses, ("lab-1", "Lab"))),
        ("p3", "Optics", (physics, ("lab-2", "Lab"))),
        ("p4", "Welcome", ()),
        ("p5", "Orphan", None),
    ]

    grouped = group_presentations(labs, "LAB")
    assert list(grouped) == ["courses", "physics"]
    assert grouped["courses"].groups["lab-1"].publications == ["p1", "p2"]
    assert grouped["physics"].groups["lab-2"].publications == ["p3"]

    grouped = group_presentations(labs)
    assert grouped["ungrouped"].publications == ["p4"]
    assert grouped["unresolved"].publications == ["p5"]
    assert group_presentations(labs, "wel")["ungrouped"].publications == ["p4"]


def test_group_presentations_keeps_same_title_siblings_separate():
    grouped = group_presentations([
        ("p2", "Quiz", (("lab-2", "Lab"),)),
        ("p1", "Quiz", (("lab-1", "Lab"),)),
    ])
    assert list(grouped) == ["lab-1", "lab-2"]
    assert grouped["lab-1"].publications == ["p1"]
    assert grouped["lab-2"].publications == ["p2"]
