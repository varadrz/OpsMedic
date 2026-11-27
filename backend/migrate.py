import sqlite3
import os

db_paths = [
    os.path.join(os.path.dirname(__file__), "opsmedic.db"),
    os.path.join(os.path.dirname(__file__), "..", "opsmedic.db"),
]

for db_path in db_paths:
    if not os.path.exists(db_path):
        continue
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    c.execute("PRAGMA table_info(log_records)")
    existing = [r[1] for r in c.fetchall()]
    
    new_cols = [
        ("root_cause", "TEXT"),
        ("suggested_fix", "TEXT"),
        ("terminal_command", "TEXT"),
        ("remediation_status", "TEXT DEFAULT 'PENDING'"),
        ("github_pr_url", "TEXT")
    ]
    for col_name, col_type in new_cols:
        if col_name not in existing:
            c.execute(f"ALTER TABLE log_records ADD COLUMN {col_name} {col_type}")
            print(f"Added {col_name} to {db_path}")
            
    conn.commit()
    conn.close()

print("Schema migration completed successfully!")
