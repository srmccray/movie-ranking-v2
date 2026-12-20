Feature: Identity-Service Cookie BFF and Lifecycle Webhooks (US-0001, US-0002)

  Scenario: Unauthenticated visitor is redirected to identity-service with PKCE
    Given an unauthenticated browser session
    When the user requests GET /api/v1/auth/login
    Then the response redirects to the identity authorize endpoint with S256 PKCE and sets an HttpOnly state cookie

  Scenario: Cookie BFF callback sets HttpOnly session cookies and allows refresh and logout
    Given the user starts a login flow and identity-service issues an authorization code
    When the browser follows the callback with the code and state
    Then HttpOnly access and refresh cookies and csrf_token are set and GET /api/v1/auth/me returns the owner sub
    And POST /api/v1/auth/refresh without X-CSRF-Token returns 403
    And POST /api/v1/auth/refresh with X-CSRF-Token rotates the session cookies

  Scenario: Signed user.deleted webhook purges owner data idempotently
    Given an application with a registered owner purge handler
    When identity-service posts a validly signed user.deleted webhook twice
    Then the first delivery runs the purge handler once and the duplicate delivery is a no-op
    And an invalid webhook signature returns 401
