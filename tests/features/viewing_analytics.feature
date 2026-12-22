Feature: Viewing Analytics Over WatchEvent History (US-0005)

  Scenario: Empty library returns well-formed zero states
    Given an authenticated owner with no watched movies
    When the owner requests stats, activity, genres, and ratings analytics
    Then all endpoints return 200 with zeroed aggregates and 5 rating buckets

  Scenario: Seeded library with rewatches reports accurate genres, ratings, and timeline
    Given Sam logged Dune: Part Two twice and Parasite once across known dates
    When Sam requests stats, activity, genres, and ratings analytics
    Then stats show 2 unique_movies, 3 total_watches, and 1 total_rewatches
    And genre breakdown and rating distribution reflect all 3 WatchEvents
    When Sam queries GET /api/v1/analytics/drilldown for genre 878
    Then the drill-down response lists Dune: Part Two with 2 watches and average rating 4.5
