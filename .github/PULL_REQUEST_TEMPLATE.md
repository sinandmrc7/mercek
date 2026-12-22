## Summary

Briefly describe what this pull request changes and why.

## Related Issue

Closes #

## Verification Checklist

- [ ] `npm run build` passes with zero errors
- [ ] `cargo test --manifest-path src-tauri/Cargo.toml` passes
- [ ] `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` passes
- [ ] Zero telemetry preserved (no analytics or unexpected network calls)
- [ ] Main viewer stage remains uncluttered (no unnecessary permanent buttons)
- [ ] Updated `README.md`, `README.tr.md`, `docs/`, and/or `src/i18n.ts` if user-facing behavior changed
