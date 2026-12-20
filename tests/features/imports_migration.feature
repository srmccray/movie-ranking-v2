Feature: v1 Ratings Migration with Live TMDB Enrichment (US-0007, US-0017)

  Scenario: Idempotent v1 Neon JSON migration with live TMDB enrichment and checksum verification
    Given a valid versioned v1 export bundle of 2 movies and 2 rankings
    When Sam submits the bundle twice to POST /api/v1/imports/v1-migration
    Then the first import creates 2 watches, enriches 2 movies from TMDB, and the second skips 2 duplicates
    And GET /api/v1/imports/v1-migration/verify matches the export manifest counts and checksum
