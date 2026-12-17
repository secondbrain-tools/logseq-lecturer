# Domain model and language changes: add-dark-colour-scheme

## Assessment

Not affected.

- **Colour scheme is an interface setting.** Light, Dark and Match system choose the colours of the desktop windows. They are not a concept of the Publishing model, and they change no Publication, Theme, App preset or output.

## Language

- **No glossary entry is added or changed.**
- **"Colour scheme", not "theme".** In the glossary a Theme is a Publication's design artifact. The interface, the user documentation and the requirement say "Colour scheme" and "Appearance" for this setting. The Python module `app/ui/theme.py` keeps its name: it names the ttk theme, a toolkit term, and it is not user-facing.
