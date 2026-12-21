Feature: Mechanical SpecOps lifecycle & relational graph enforcement (US-0024)

  Scenario: Non-docs change without an active refined SpecOps-Task is rejected
    Given a SpecOps workspace with TASK-0018 Complete, TASK-0002 Proposed, and TASK-0019 Refined
    When evaluating non-docs changes without a trailer or citing Complete or Proposed tasks
    Then the active-task gate returns lifecycle violations

  Scenario: Non-docs change citing an active refined task and docs-only changes pass
    Given a SpecOps workspace with TASK-0018 Complete, TASK-0002 Proposed, and TASK-0019 Refined
    When evaluating non-docs changes citing TASK-0019 or docs-only curation changes
    Then the active-task gate returns zero violations
