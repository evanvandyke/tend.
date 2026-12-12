# Recurring tasks: plan

Agenda item: FOR SURE, "Recurring tasks: finish the UI" in `AGENDA.md`.

Already in the code (checked 2026-12-11): `components/task-edit-sheet.tsx` offers the Recurring kind with a days cadence; `app/api/tasks/[id]/route.ts` creates the next occurrence when a recurring task with `cadenceDays` is completed.

- Recurrence picker (daily / weekly / every N days / yearly) in the FAB create flow
- Same picker in the edit sheet, replacing the bare days field
- Extend next-occurrence logic to yearly cadence (`cadenceYears`); days cadence already works
