# AGENTS.md - Antigravity Execution & Logging Rules

## MANDATORY LOGGING REQUIREMENT:
At the end of EVERY task or prompt execution, you MUST update `log_antigravity.md` in the current working directory before reporting completion.

### Append Format for `log_antigravity.md`:
---
### [TIMESTAMP: YYYY-MM-DD HH:MM:SS] - Step X
- **User Prompt:** "<Summary of user prompt>"
- **Agent Action Taken:** <Brief summary of work executed>
- **Files Created/Modified:**
  - `path/to/file1.ext` (Created)
  - `path/to/file2.ext` (Modified)
- **Database Collections Affected:** <e.g., users, messages, snaps>
- **Status / Verification:** <Success | Needs Revision | Error Encountered>
---