export const tables = [
  "user_preferences",
  "learning_goals",
  "conversations",
  "conversation_messages",
  "grammar_mistakes",
  "vocabulary",
  "lessons",
  "lesson_progress",
  "daily_activity",
  "interview_sessions",
  "pronunciation_sessions",
  "daily_challenges",
] as const;
export const migration = `
CREATE TABLE IF NOT EXISTS user_preferences(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS learning_goals(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS conversations(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS conversation_messages(id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS messages_conversation ON conversation_messages(conversation_id);
CREATE TABLE IF NOT EXISTS grammar_mistakes(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS vocabulary(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS lessons(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS lesson_progress(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS daily_activity(id TEXT PRIMARY KEY, seconds INTEGER NOT NULL DEFAULT 0 CHECK(seconds>=0));
CREATE TABLE IF NOT EXISTS interview_sessions(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pronunciation_sessions(id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS daily_challenges(id TEXT PRIMARY KEY, data TEXT NOT NULL);
PRAGMA user_version = 1;
`;
