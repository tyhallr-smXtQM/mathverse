CREATE TABLE IF NOT EXISTS profiles (
    name TEXT PRIMARY KEY,
    salt TEXT NOT NULL,
    digest TEXT NOT NULL,
    progress TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(progress)),
    revision INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    name TEXT NOT NULL REFERENCES profiles(name),
    expires INTEGER NOT NULL
);
