## MODIFIED Requirements

### Requirement: Invitation-only Google identity

Production authentication SHALL accept only Google ID tokens whose signature, issuer, expiry, and audience are valid for the configured Content Factory web client. After verification, the identity SHALL be activated only when its verified email matches the canonical owner or a valid pending invitation. The frontend SHALL attach the verified Google ID token as a bearer token to API requests and SHALL NOT present a fabricated development identity when production authentication fails.

#### Scenario: Invited identity activates
- **WHEN** Google returns a valid ID token for an email matching a valid pending invitation with EDITORIAL role
- **THEN** the PWA sends that ID token as a bearer token to the API
- **AND** the API verifies the token against the configured client audience
- **AND** the application user is activated with the invited role
- **AND** activation is audited.

#### Scenario: Canonical owner signs in
- **WHEN** Google returns a valid ID token for `silverio.bernal@gmail.com`
- **THEN** the API authenticates the canonical owner with the existing protected owner record
- **AND** TECHNICAL and EDITORIAL capabilities remain available.

#### Scenario: Invalid or wrong-audience token is rejected
- **WHEN** a client sends an expired, invalid-signature, wrong-issuer, or wrong-audience token
- **THEN** the API returns HTTP 401
- **AND** no user activation, channel creation, or other protected state change occurs.

#### Scenario: Uninvited identity denied
- **WHEN** Google returns a valid ID token for an email that is neither the canonical owner nor covered by a valid pending invitation
- **THEN** the API returns HTTP 401
- **AND** no active user is created.

#### Scenario: Missing production configuration is visible
- **WHEN** production Google authentication has no configured web client ID
- **THEN** the sign-in screen explains that authentication is not configured
- **AND** the PWA does not fabricate an authenticated owner profile.

#### Scenario: Production authentication failure does not show protected access
- **WHEN** `/identity/me` returns HTTP 401 or token validation fails
- **THEN** the frontend clears the rejected token and current-user state
- **AND** shows the Google sign-in state instead of the protected application shell.
