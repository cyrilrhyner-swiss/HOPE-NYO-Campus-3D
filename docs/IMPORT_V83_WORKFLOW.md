# Live V83 source import — transfer plan (2026-11-01)

## Source reported by the HOPE Work workspace
- Live model: https://hope-nyo-campus-3d.cyrilrhyner.chatgpt.site/
- Work-reported version: **83**
- Work-reported **Site-side** source commit: `56b3fc5627582f82bf0ac3d6555c1e8660d5d6df`
- Work-reported validation: simulation integration and figure-geometry checks passed.
- Status: **NOT IMPORTED**. This commit is a Site source identifier, **not** a commit in this GitHub repository.
- No live deployment changes; no automatic synchronisation.

The source is accessible within the Work workspace, but not through the files available to the separate GitHub-connected chat. Do not substitute archived V40 source for V83.

## Data privacy — mandatory before any push
1. Exclude all identifiable photographs of children, including image assets, image data URLs and embedded base64 image payloads inside HTML, JavaScript, JSON or CSS.
2. Audit other personal data, geolocation metadata, passwords, API keys and contact lists.
3. For photo-comparison views, replace disallowed images with placeholders or privacy-safe images only if their use is authorised. Document any loss of functionality.
4. The repo being private does NOT exempt it from this privacy review.
5. Run `python scripts/audit_export.py <sanitised-source-directory>` as an early conservative check, followed by manual review. The script cannot identify every photograph, person or hidden data payload.

## Preferred upload: GitHub connector (no terminal Git authentication)
If GitHub connector operations are accessible **from the same Work execution context as the local source files**:

1. Audit/sanitise a copy of the V83 source and confirm no excluded assets remain.
2. Use `mcp__GitHub__create_blob` for each file (text UTF-8, binary if necessary as base64); record returned blob SHAs.
3. Read the current GitHub `main` head/tree. Use `mcp__GitHub__create_tree` with `base_tree_sha` and the blob entries (paths `site/...`, mode `100644`, type `blob`, sha values).
4. Use `mcp__GitHub__create_commit` with parent equal to the **current GitHub** head commit, then `mcp__GitHub__update_ref` on `main` without force.
5. Verify the new GitHub commit, file count and source-tree content. Log the imported Site-side source version and any omitted features.

The GitHub connector also supports `create_file` for importing a small number of UTF-8 source files individually. This is an API-based import; it does not require `git push` from the Work shell. If these tools are not available in Work, request a source export to this conversation, or follow the interactive authorisation alternative below.

## Alternative: GitHub CLI with interactive authentication
Only if the GitHub connector route is unavailable, in a trusted local/Work terminal:

```bash
gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git
```

Complete the browser-based GitHub authorisation yourself; do not paste access tokens, recovery codes or passwords into ChatGPT. Then sanitise, stage and verify files before any push. In ephemeral cloud environments, confirm the authentication method and avoid leaving credentials behind.

## Acceptance checks after import
- Repository is still private.
- GitHub `site/` contains the actual V83 source and relevant safe dependencies.
- Work source revision `56b3fc5...` is documented as provenance; it is not misrepresented as the GitHub commit.
- No identifiable child photos or personal information are committed (including embedded images).
- Interactive model loads from a checked-out copy.
- Evacuation/simulation behaviors and photo-comparison mode are checked again after removing photos.
- The live ChatGPT Site is untouched.
- No automatic deployment is enabled.

**Baseline is completed only after these checks are satisfied.**
