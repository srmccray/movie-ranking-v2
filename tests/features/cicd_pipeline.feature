Feature: CI/CD path filtering, native ARM64 builds, parallel caching, and canary cost control (US-0040)

  Scenario: SpecOps and documentation-only changes run fast invariant checks without triggering AWS deploy workflows
    Given the GitHub Actions workflow definitions in .github/workflows
    When checking trigger-level path filters and required status gates for docs-only changes
    Then deploy.yml skips docs-only changes and ci.yml keeps the required gate with fast paths

  Scenario: Code pull requests run parallel cached CI jobs with native ARM64 container builds and cost-aware canary probes
    Given the CI, deploy, and canary workflows along with the smoke_check client
    When inspecting container runners, caching, concurrency, and hourly canary probes without check_db
    Then ci.yml and deploy.yml use native ARM64 caching and canary.yml skips hourly Neon wakeups
