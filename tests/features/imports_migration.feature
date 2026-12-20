Feature: Amazon Prime CSV Import and v1 Ratings Migration (US-0006, US-0007)

  Scenario: Prime Video CSV preview, selective add/skip commit, and idempotent re-import
    Given an authenticated owner Sam
    When Sam previews a Prime Video CSV containing 2 movies and 1 TV episode
    Then preview proposes 2 matches and filters 1 TV show
    When Sam commits 1 movie and skips the other, then re-commits the same item
    Then 1 watch is added, 1 is skipped, and the duplicate commit adds 0

  Scenario: Idempotent v1 Neon JSON migration with live TMDB enrichment and checksum verification
    Given a valid versioned v1 export bundle of 2 movies and 2 rankings
    When Sam submits the bundle twice to POST /api/v1/imports/v1-migration
    Then the first import creates 2 watches, enriches 2 movies from TMDB, and the second skips 2 duplicates
    And GET /api/v1/imports/v1-migration/verify matches the export manifest counts and checksum
