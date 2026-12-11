
-- 1. Daily messages
CREATE TABLE daily_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_date TEXT NOT NULL UNIQUE,
    content TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('manual', 'ai')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Initial memories entered manually
CREATE TABLE initial_memories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    event_date TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Memories extracted by AI
CREATE TABLE memory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    event_date TEXT,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. AI writer profile
CREATE TABLE writer_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    instructions TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
