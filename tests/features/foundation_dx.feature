Feature: Foundation Health and Local Developer Readiness (US-0008, US-0009)

  Scenario: Health probe reports service and database readiness
    Given the application is running with a migrated database
    When a client requests GET /healthz with check_db=true
    Then the response status is 200 and includes an X-Request-ID header

  Scenario: Doctor command reports local sandbox readiness
    Given the local developer CLI is invoked
    When scripts/dev.py doctor --json runs
    Then the JSON report reports ok=true and non-conflicting default ports
