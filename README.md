# Wanted: Ninong: starter pack for Claude Code

1. Make a new folder and put everything from this pack in it. Run `git init`.
2. Open Claude Code in that folder. It reads `CLAUDE.md` automatically.
3. First prompt:

   > Read CLAUDE.md, docs/spec.md and docs/tasks.md. Then do **Phase 0: Setup** only.
   > Stop when it's done and tell me what to check.

4. After that, one prompt per slice, for example:

   > Do Phase 1, the "/join/[code]" invite screen (A1). Match design/screenshots/Join.png.

5. Test every slice on your phone (Vercel preview link) before moving on.

What's inside:
- `CLAUDE.md`: project rules for Claude Code
- `docs/spec.md`: how the game works (roles, flows, privacy)
- `docs/data-model.md`: database explained
- `docs/design-tokens.md`: colours, fonts, components
- `docs/tasks.md`: build plan with checkboxes (target: live by Dec 16)
- `supabase/migrations/0001_init.sql`: tables, privacy rules and game functions (tested)
- `design/`: all 17 screens as PNG screenshots + their design files
