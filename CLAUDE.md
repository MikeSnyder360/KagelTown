@AGENTS.md

# Git

Never commit, push, or create branches, tags, or PRs without explicit permission
for that specific action. Finish the work, report what changed, and ask.

Permission is per-action and does not carry forward: approval to commit is not
approval to push, and approval once is not approval next time.

`git add` is fine — staging is reversible and nothing leaves the machine.

# Verifying in the browser preview

The dev server is shared. If a human is looking at the same preview, their clicks
and my scripted clicks land on the same app and interleave, which produces state
neither of us intended. Before concluding from a surprising preview result, rule
this out first — say so and ask, rather than inventing a mechanism that fits.
