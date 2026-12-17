# Make AppImage verification independent of the local MarkupSafe compiler

Suite CI run 50151261653 built MarkupSafe 2.1.5 from source and failed the product check on its optional Python 3.13 extension. Omit that accelerator from the AppImage and use the upstream Python implementation. Preserve exact package and native comparisons.
