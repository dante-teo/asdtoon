# Changelog

## 0.1.1 · 2026-12-16

- Prepared the public npm package with canonical Git repository metadata and npm installation instructions in English and Simplified Chinese.
- The runtime and public API are unchanged from 0.1.0.

## 0.1.0 · 2026-12-16

- Initial release with a TypeScript character builder, open rig format, hierarchical transforms, joint limits and two-link IK.
- Added numeric tracks, expressions, gestures, attachments, random access, SVG scenes and Node sequence export.
- Included three original example characters, The Button, eight studies, standalone preview generator, benchmarks and tests.

### Fixes included in 0.1.0

- Relative starts and repeated waits now land on the intended frame. Temporary clips include their exact end instant.
- Two-link IK now respects signed joint limits when choosing between equivalent rotations, including fully folded elbows and knees.
- SVG output now scopes Unicode IDs and their local references per item while preserving custom data attributes and visible text.
