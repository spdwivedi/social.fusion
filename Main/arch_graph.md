MULTI_AGENTIC_SOCIAL/
├── Main/                          # Shared Master Specs, Schemas & System Rules
│   ├── ARCHITECTURE.md            # App architecture & tech stack definitions
│   ├── DATABASE_SCHEMA.md        # Shared Mongoose schemas & MongoDB indexing rules
│   ├── AGENTS_MASTER_RULES.md     # Standard operational rules across all frameworks
│   └── PROMPTS/                   # Reusable step-by-step feature prompts
├── Antigravity/                   # Branch: experiment/antigravity-app
│   ├── AGENTS.md                  # Antigravity-specific execution guardrails
│   ├── log_antigravity.md         # Automated execution step log
│   └── [Generated Application Code]
├── Aider/                         # Branch: experiment/aider-app
│   ├── .aider.conf.yml
│   └── log_aider.md
├── RooCode/                       # Branch: experiment/roocode-app
│   └── log_roocode.md
└── Cursor/                        # Branch: experiment/cursor-app
    └── log_cursor.md