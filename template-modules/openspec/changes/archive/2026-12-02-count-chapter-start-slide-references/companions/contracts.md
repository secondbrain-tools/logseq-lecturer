# Slide reference contract and review ownership

Reconcile the existing Slide reference entry in `contracts/README.md` with the revised suite foundation requirement. The existing `contracts/slide-reference-vectors.json` retains authored-only regression cases and adds Chapter results and the first authored Slide identity. The JavaScript and Python consumers execute every scenario. The vectors remain test inputs.

The suite foundation owns `scripts/slide-reference-impact-paths.json`. Its entries identify rule and implementation paths for review. Pull-request verification checks recorded assessments against both the base and head registries. It also executes both vector consumers through the normal test gate. Review the semantic impact alongside the automated checks.

No graph field or producer contract projection changes in this change. Publishing and Authoring use the exact adopted Presentation contents and Title Slide Visibility inputs. The archived Presentation roadmap integration already reconciled the paired candidate identities, migration ledger and refreshed template qualification. Review those bindings when integrating the revised reference requirement.
