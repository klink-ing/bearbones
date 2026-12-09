<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `klink-ing/bearbones`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` plus `docs/adr/`, created lazily. See `docs/agents/domain.md`.

## Releases

`@klinking/panda-markers` and `@klinking/panda-shorthand` are published in lockstep: every release publishes both at the same version, under one `vX.Y.Z` tag. `@klinking/panda-utils` is private and bundled into each. The release setup comes from [klink-ing/release-kit](https://github.com/klink-ing/release-kit).

<!-- agent-rules:start -->

### Pull requests

PRs are squash-merged, so the title becomes the commit subject and the description becomes its body. Both feed the release.

**Title:** [Conventional Commits](https://www.conventionalcommits.org), checked in CI: `type(scope): description`, with `feat`, `fix`, `perf`, `docs`, `chore`, `test`, `ci`, `style` or `revert` (`refactor` and `build` are rejected). The type sets the next version: `feat` is a minor release, `fix` and `perf` a patch, and `!` just before the colon a major (`feat!:`, `feat(pill)!:`). Mark a change `!` only if it breaks something in the last stable release. `docs`, `chore`, `test`, `ci` and `style` don't release. A `feat`, `fix` or `perf` title is also the PR's line in the alpha and beta release notes when it has no release note, so write it to read well there.

**Description:** keep it short: what changed and why, then a test plan. Don't start a line with `BREAKING CHANGE:` unless the PR is one; that line alone makes the next release a major.

### Branches

- Feature work goes into `main` (squash-merged) and is released to `@alpha`.
- `beta` (`@beta`) and `stable` (`@latest`) move by promotion: a PR from `main` into `beta` or `stable`, or from `beta` into `stable`, merged by adding the `promote` label, never the merge button (a required check keeps it shut). The bot waits for the PR's checks, then fast-forwards the target to the commit the head was on when the label was added. If `main` moves on before it lands, the newer commits stay out: the bot closes the PR, and they need a promotion of their own. Merging into `main` before adding the label puts those commits in.
- A promotion publishes to npm, so open one, add the label, or start the workflow only when asked. To open one: `gh pr create --base beta --head main`.
- A target branch created before the repo adopted the kit has no `promote.yml`, and the label does nothing there. Start the run from `main` instead: `gh workflow run promote.yml --ref main -f pr=<number>`.
- There's no releasing an arbitrary commit: a promotion moves the target to where the head was when the label was added. To hold a release candidate while `main` moves on, promote it into `beta`, then promote `beta` into `stable` when it's ready.
- A hotfix is a PR straight into `stable` or `beta`. It releases as soon as it merges, and the release workflow merges it back down. Until that sync lands, promotions into that branch are refused.
- Branch names need a folder (`claude/…`, `fix/…`).

### Release notes

Notes are read from PR descriptions when the release is made, so they can still be fixed after merging.

**Alpha and beta releases, and hotfixes:** generated, one line per `feat`, `fix` and `perf` PR, with breaking changes listed first. The line is the first paragraph of the PR's `## Release note`, or its title without one. Write the note for someone trying the release: what changed and what to use, in one or two sentences (at most 300 characters, no list).

- Into `main`: a note is optional. Write one when the title alone wouldn't tell a tester what changed. `None` leaves the PR out, for changes nobody using the package would notice, like docs sites and demos.
- Into `stable` or `beta` (a hotfix): `feat`, `fix` and `perf` PRs need a note; `None` will do.
- Breaking changes, into any branch: a real note, saying what changed and what to do about it.

**Stable releases:** written by hand on the promotion PR into `stable`, under `## Release notes`, and published as written. If the promotion releases anything, its "Release notes preview" check fails until they're written (`None` doesn't count), and the promote bot won't land it.

Write them against the last stable release, not the last alpha or beta: someone upgrading from it never saw the prereleases in between.

```sh
git describe --tags --abbrev=0 --match='v[0-9]*' --exclude='v*-*' origin/stable
```

- Cover what's new or different since that release: one entry per change a user would notice, however many PRs it took.
- Leave out what only mattered while building it: fixes to bugs no stable release had, and renames or tweaks to options that never shipped. To tell whether something shipped, look at the tag: `git grep <name> <tag>`, `git show <tag>:<path>`.
- Open with a sentence or two on what the release is about, then `### Breaking changes` (with what to do), `### Features` and `### Fixes` as needed, as short bullets. Name the option or export to use; leave how it works to the docs.
- The section ends at the next `##` heading or a `---` line, so put anything else, like a footer, after one.
- The PR's "Release notes preview" comment shows the version, warns when it's a major, lists every change since the last stable release to write from, and shows the notes exactly as they'll be published.

<!-- agent-rules:end -->
