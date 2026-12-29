-- Remove the ended funding vote and the retired D1 donation address storage.
-- Trocador trade records remain in donation_trades.
DROP TABLE IF EXISTS community_vote_ballots;
DROP TABLE IF EXISTS donation_addresses;
