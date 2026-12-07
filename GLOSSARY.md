# apptara-starter

The company template every new product repo starts from. Its rules are enforced by checks, not by prose.

## Language

**Feature**:
One user-visible capability, such as Notes or Bookings, owning its own tables, API routes and pages.
_Avoid_: Module, domain, component

**Feature map**:
The user-facing description of one Feature that agents read before driving it, paired with that Feature's runnable driver.
_Avoid_: Sitemap, feature doc, spec

**Invariant**:
A fact about a Feature that must always hold for a user, checked by running the app.
_Avoid_: Assertion, expectation, acceptance criterion

**Shared helper**:
Business-free code, named for its purpose, that at least two Features use and that knows nothing about any Feature.
_Avoid_: Util, helper, common, lib

**Hacky fix**:
Code that makes a problem stop appearing without removing its cause, such as waiting with a timer until a race goes away.
_Avoid_: Quick fix, workaround, patch

**Escape hatch**:
Code that switches off or bypasses a check instead of satisfying it, such as `any`, `unwrap()` or a disable directive.
_Avoid_: Override, suppression
