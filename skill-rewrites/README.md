# Skill rewrites

Rewrites of the plugin skills synced into Claude, made so a smaller model can follow them without judgement calls. Each keeps what the original skill does; the changes are structure and wording:

- a description that says exactly when to use the skill, and when not to
- numbered steps, one action each, with numbers or limits where they matter
- a one-line reason ("Why:") on every rule
- one finished example of the output
- a checklist to run before replying

These files live here so they are kept. They are not loaded from this folder. To use one, replace the skill's SKILL.md in your claude.ai skill settings (or in the plugin that ships it) with the file here. Reference appendices in the Higgsfield skills (thumbnail patterns, the Seedance prompting core, story design and the 50-recipe library, tool routing) are copied from the originals word for word.

`fable-playbook` is not here: it lives in `.claude/skills/fable-playbook/` and loads in this repository.
