# Accounts

sync: b8cbde1

A visitor signs in with an email and password. A successful sign-in saves a session cookie and opens Notes.

## Sub-features

- **Sign in**: the form takes an email and a password. Correct details land on Notes.
- **Wrong details**: the form comes back with the alert "The email or password is not correct."
- **Sign-in guard**: pages that need an account send a signed-out visitor to sign in.

## How to get to it (user POV)

Open any page while signed out, such as Notes, and you are sent to the sign-in page.

## Driving it

The driver acts as a signed-out visitor and starts on the sign-in page. Signing in uses member@test.local with the password from SEED_MEMBER_PASSWORD.

- `pnpm verify accounts sign-in-as-member` signs in with the seeded member and checks Notes opens.
- `pnpm verify accounts sign-in-with-wrong-password` signs in with a wrong password and checks the alert shows.

Invariants:

- `pnpm verify accounts signed-out-visitor-is-sent-to-sign-in`: opening Notes while signed out ends on the sign-in page.

## Gotchas

- Test accounts exist only after `pnpm seed`, which also saves the admin and member sessions the other Features drive with.
- There is no sign-out button yet. To act signed out, use this Feature's commands; they start without a session.
