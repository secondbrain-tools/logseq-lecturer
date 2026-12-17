## Title Slide Visibility bindings (pending integration)

Publishing resolves the Title Slide Visibility fallback in `app.authoring.visibility`, used by `SettingsResolver` and `BasicSettings` before `TargetPlanner` traverses an excluded branch. External reference ancestry is checked through the same settings policy. Authoring's shared `ribbon-model.js` derives the normal selector fallback from the supplied typed Slide and its native Slide Type. The outline and inspector retain the existing guarded save and reset boundaries. The native field and choice identities are unchanged.

This companion is a draft for reconciliation with the implementation and verification evidence; it is not a published implementation map.
