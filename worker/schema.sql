-- StillProblem votes. One GitHub account = one vote per problem,
-- enforced by the primary key. Only public identity is stored:
-- GitHub numeric id + login. No email, no password, no repo access.
CREATE TABLE IF NOT EXISTS votes (
  user_id    INTEGER NOT NULL,
  login      TEXT    NOT NULL,
  problem_id TEXT    NOT NULL,
  choice     TEXT    NOT NULL CHECK (choice IN ('agree', 'disagree')),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, problem_id)
);
CREATE INDEX IF NOT EXISTS votes_problem ON votes (problem_id, choice);
