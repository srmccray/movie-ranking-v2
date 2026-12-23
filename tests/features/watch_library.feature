Feature: Movie Catalog Search, Watch Log, Rewatches, and Owner Isolation (US-0002, US-0003, US-0004, US-0012)

  Scenario: Search catalog, log a watch with watch_at, and record a rewatch without losing history
    Given an authenticated owner Sam with an empty library
    When Sam searches for "Dune" and logs Dune: Part Two on 2025-01-10 with rating 5
    And Sam records a rewatch of Dune: Part Two on 2026-12-19 with rating 4
    Then Sam's library entry shows current_rating 4 and watch_count 2
    And GET /api/v1/library/watches returns 2 watch tiles with watch_number 2 and 1
    And rich TMDB stats including runtime, director, cast, and budget are persisted
    And editing the earlier watch rating to 3 keeps watch_count 2
    And catalog search for "Dune" shows watch_count 2 and current_rating 4

  Scenario: Library pagination, owner isolation, delete, and user.deleted purge
    Given Sam has logged 3 movies and another user Bob has logged 1 movie
    When Sam lists GET /api/v1/library/watches with page_size 2
    Then page 1 returns 2 items, page 2 returns 1 item, and Bob's movie is excluded
    When Sam queries GET /api/v1/library/vocabulary
    Then Sam sees only Sam's tags and companions ordered by frequency
    When identity-service delivers a signed user.deleted webhook for Sam
    Then Sam's library is empty while Bob's movie remains intact
