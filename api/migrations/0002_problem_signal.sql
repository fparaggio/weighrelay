ALTER TABLE responses ADD COLUMN problem_signal TEXT
  CHECK (problem_signal IN ('yes', 'somewhat', 'no'));
