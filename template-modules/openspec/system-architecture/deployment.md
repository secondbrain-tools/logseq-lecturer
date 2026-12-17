# Deployment

Install the plugin ZIP in Logseq. Install the Lecturer app wheel or use the candidate AppImage. Release qualification and publishing are separate operations; see the release guide.

The Lecturer app wheel contains the generated public artifact catalog. AppImage includes that same wheel. The release procedure checks the catalog against the reviewed source and file inventory. The default Theme and Suite Default Template are resolved in the installed package. A user-owned catalog can be included through Settings and a copied Template lives at the destination selected by its maintainer. The theme guide explains selection and copying.

## Distribution materials

The desktop Help reader uses packaged notices. The AppImage adds the embedded
runtime notices to the same wheel. The independent plugin ZIP includes its own
license and applicable third-party attributions.

Release qualification binds the four products to a CycloneDX inventory,
offline HTML notices, corresponding application source and launcher rebuild
materials. The mounted Linux checks exercise a replacement libfuse against a
copy of the payload. See the [implementation map](implementation-map.md) for
ownership and bindings. Maintainers control publication of the verified set.
