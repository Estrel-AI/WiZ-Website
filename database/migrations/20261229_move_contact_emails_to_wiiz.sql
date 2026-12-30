-- Moves the addresses shown in the policies from estrel.ai to wiiz.it. Safe to re-run.
UPDATE legal_policies SET content = REPLACE(content, 'support.wiiz@estrel.ai', 'support@wiiz.it') WHERE content LIKE '%support.wiiz@estrel.ai%';
UPDATE legal_policies SET content = REPLACE(content, 'sales@estrel.ai', 'sales@wiiz.it') WHERE content LIKE '%sales@estrel.ai%';
UPDATE legal_policies SET content = REPLACE(content, 'Sales@estrel.ai', 'sales@wiiz.it') WHERE content LIKE '%Sales@estrel.ai%';
