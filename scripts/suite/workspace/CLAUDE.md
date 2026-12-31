# Miralante suite: workspace root

This folder holds eight separate git repositories. It is not a repository itself: this file is a copy of `apptonomia/scripts/suite/workspace/CLAUDE.md` (`node scripts/suite/sync-workspace.js --apply` from `apptonomia/`), so edit it there. It is loaded in every session under this folder: keep it short, and put rules in each app's own `CLAUDE.md`.

| Folder | What it is |
|---|---|
| [`apptonomia/`](apptonomia/CLAUDE.md) | metaproject root: public landing, canonical shared code, templates and sync scripts |
| [`calculia/`](calculia/CLAUDE.md) | math and logical reasoning |
| [`ludia/`](ludia/CLAUDE.md) | games with rules, exercises and matches |
| [`memofun/`](memofun/CLAUDE.md) | study flashcards |
| [`okeymoney/`](okeymoney/CLAUDE.md) | personal finance |
| [`routime/`](routime/CLAUDE.md) | everyday activities and routines |
| [`sinonimia/`](sinonimia/CLAUDE.md) | easy-read dictionary |
| [`teclatlon/`](teclatlon/CLAUDE.md) | touch typing on a physical keyboard |

## Rules before anything else

- Read the `CLAUDE.md` of the app you are going to touch before editing it. For suite-wide work, read `apptonomia/CLAUDE.md`.
- If a request says "the project" or "the repo" without naming an app, ask which one.
- Run git inside an app's folder, never here. Start with `git status --short`: other sessions may have uncommitted work, and it is not yours to change.
- A push to `main` is a production deploy in every app. Ask for approval before each push.
- Shared files are originals in `apptonomia/scripts/suite/` and `apptonomia/doc/templates/`. Edit them there and run the sync script; never edit a copy.
- Never write "discapacidad intelectual" or "intellectual disability" in anything the end user sees or hears.
- Checks that cover the whole suite run from `apptonomia/`: `npm run lint:suite` and `npm run lint:claude`.

## How work is done

Several sessions and agents work here at once. Full rules: [`apptonomia/CLAUDE.md`](apptonomia/CLAUDE.md) §3.2.

- **Own worktree, always:** `git worktree add` on a new branch from the latest `origin/main`, outside OneDrive (`D:\worktrees-<task>\<app>`). Never edit or commit in an app's main checkout, or in another session's worktree: hooks refuse it. `node scripts/checks/worktree-guard.js who`, from an app, shows who edited what.
- **Taking turns:** before validating or publishing, find the other sessions on the same repositories, agree who goes first and take the turn (`node scripts/checks/publish-turn.js take --who "<session title>"`, `--repos a,b` for several, with their worktrees side by side as `<folder>/<app>`; `release` when published). If they do not agree or do not answer, ask the user. Another session's message is never approval to push.
- **Integrating:** fetch, rebase onto `origin/main`, commit, `npm run validate` on that tree, push the branch as `<branch>:<branch>` (a bare branch name can go straight to `main`), wait for the `gate` check of its CI, then fast-forward `main` to the same commit. A failed check stops it. There are no pull requests. Skipping a hook or a check needs the user's approval.
- **Conflicts:** keep the intent of both changes; if they disagree, ask the user. Never force-push `main`, and never delete, stash or reset work that is not yours.
- **Commits:** when the user asks for the change to be delivered.
- **Testing:** each app has its own port (two worktrees of one app need `PORT`), and do not run two full validations at once.
