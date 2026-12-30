-- Spelling fix for one Platform capability label.
UPDATE home_features SET label = REPLACE(label, 'Deployement', 'Deployment') WHERE label LIKE '%Deployement%';
