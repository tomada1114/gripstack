---
name: authenticating-users
description: >
  Covers login, sessions and authorization: Better Auth wrapped in packages/identity,
  GitHub and Google, database sessions with a 30-day sliding expiry and no cookieCache,
  storing no email, name, picture, IP, user agent or provider token, the placeholder
  email from mapProfileToUser, linking two logins by hand, and the development login
  that must never reach the production bundle. Use when touching login, logout, session
  or account code, adding a provider, upgrading Better Auth, checking who may read a
  row, or when a test needs a signed-in user.
---

# Authenticating Users

**Owns:** who the user is, how long a session lives, what is kept about an identity, and
how a developer or a test signs in. **Does not own:** progress and its deletion
(`storing-progress`); the routes behind login (`designing-the-api`); provider keys per
environment (`deploying-the-site`).

## The library is wrapped

Better Auth does the work, inside `packages/identity`. Nothing else imports it: the rest
of the code asks `identity` for the current user's ID and gets an ID or nothing.

It is free, keeps users in this site's own database so that deletion is one statement,
and has an official Expo integration for the later app
(<https://www.better-auth.com/docs/integrations/expo>, checked 2026-12-31). A hosted
service would hold user data elsewhere; writing it ourselves would make our mistakes the
reader's problem.

Accepted: security updates are ours to follow. An update of this library is never left
waiting in the queue.

## Providers

GitHub and Google. No password and no email code. Apple is added when an iOS app ships:
its guideline 4.8 asks an app that offers Google login to offer one that hides the email
address too (<https://developer.apple.com/app-store/review/guidelines/>, checked
2026-12-31).

## What is kept about an identity

**Only the number the provider gave the user.** The site sends no mail, so an address
would be a liability with no use.

- The library requires an email. `mapProfileToUser` always supplies a placeholder that
  cannot be delivered, `{id}@github.placeholder.invalid` and the same form for Google.
  The provider is part of it, so `42` at GitHub and `42` at Google are two users.
- The picture, the session's IP address and user agent, and the provider's access,
  refresh and ID tokens are `NULL`. The name is `""`: its column is `NOT NULL`, and the
  callback turns a missing name into `""` too.
- **Mapping the email is not enough.** The name, picture, IP address, user agent and
  tokens are then stored as they came. Each needs its own setting, below.
- A test reads the rows after a login and fails when any of these holds a value. An
  upgrade that starts filling a column is then caught.
- Request the smallest scope: `disableDefaultScope` on both, no scope at all for GitHub
  and `openid` alone for Google. Left alone, the library asks for the email address.
- Leave `advanced.ipAddress.disableIpTracking` off, because the library's rate limiter
  then skips every request. Never give that limiter `storage: "database"`: its key holds
  the IP address.

### The settings

Tried on 2027-01-02 with `better-auth` 1.7.32, `drizzle-orm` 0.45.4 and `wrangler`
4.177.0, on local D1, with a stand-in answering for GitHub and Google. Real providers
were not tried.

```ts
const noTokens = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

const identity = (provider: string, id: string | number) => ({
  email: `${id}@${provider}.placeholder.invalid`,
  emailVerified: true, // linking and the repair below are refused without it
  name: "",
  image: undefined,
});

const options = {
  socialProviders: {
    github: {
      // clientId, clientSecret
      disableDefaultScope: true,
      mapProfileToUser: (profile) => identity("github", profile.id),
    },
    google: {
      // clientId, clientSecret
      disableDefaultScope: true,
      scope: ["openid"],
      mapProfileToUser: (profile) => identity("google", profile.sub),
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24, // extended at most once a day
    cookieCache: { enabled: false },
  },
  account: { accountLinking: { allowDifferentEmails: true } },
  databaseHooks: {
    session: {
      create: { before: async () => ({ data: { ipAddress: null, userAgent: null } }) },
    },
    account: {
      create: { before: async () => ({ data: noTokens }) },
      update: { before: async () => ({ data: noTokens }) }, // every later login updates it
      delete: {
        // "Linking two logins" says why
        before: async (account, ctx) => {
          await ctx?.context.internalAdapter.updateUser(account.userId, {
            email: `${account.userId}@unlinked.placeholder.invalid`,
          });
        },
      },
    },
  },
} satisfies Omit<BetterAuthOptions, "database">;
```

`emailVerified: true` is safe only while every address is made here. A password login, a
change of email, or a provider whose real address gets through would let one person
claim another's account: none of them is added without redoing this section.

## Linking two logins

- Never automatic, because there is no address to match on. While logged in, the user
  connects the other provider in the account window; the emails differ, so
  `allowDifferentEmails` is needed
  (<https://www.better-auth.com/docs/concepts/users-accounts>, checked 2026-12-31).
- When the other login already has its own progress, the two are not merged. The user is
  told to delete that account first.
- The last login of an account cannot be disconnected.
- **Disconnecting replaces the placeholder.** It still names the first login, and the
  library matches on it: without the `delete` hook, a disconnected GitHub login that
  comes back is let into the same account again. The hook runs before the row goes, so
  stopping between the two does no harm.
- Accepted: someone who comes back through the other provider sees an empty record, and
  the site cannot write to them. The account window says so.

## Sessions

- In the database. 30 days, extended on use. Logging out ends the session on the server
  at once.
- On the web a cookie: `HttpOnly`, `Secure`, `SameSite=Lax`. In an app, the device's
  secure storage, with the same session.
- **`cookieCache` stays off.** With it, a revoked session can live on until the cached
  copy expires. "Logged out, still in" is one of the bugs this site teaches.
- No JWT-only sessions: they cannot be revoked.

## Creating a user can stop half way

D1 has no interactive transaction, so the library cannot create the user and the linked
account as one step (<https://www.better-auth.com/docs/adapters/drizzle>, checked
2026-12-31).

- **The next login repairs it.** It finds the user by the placeholder and adds the
  missing account. This needs `emailVerified: true`, and `disableImplicitLinking` has to
  stay off; otherwise that person gets `account_not_linked` for ever. A test stops
  between the two and logs in again.
- **Add a unique index on the account table's provider ID and account ID by hand.** The
  schema the library generates has none. Two first logins at the same moment then store
  the account twice, and every later login of that person fails. With the index one of
  the two fails, and the next login works.

## Authorization

There is one rule: you reach your own record. The ID comes from the session and nowhere
else, so there are no roles and no permission table. Think again when a feature touches
someone else's data: administration, teams, sharing.

## Signing in during development

- A development login, which signs in as a made-up user, lives in its own file that only
  the development entry point imports. It is used locally, in previews and in tests.
- **It is not switched by a setting.** One wrong value would let anyone become anyone.
- A check looks inside the production bundle and stops the release when the development
  login is in it.
- A real login is tried on one preview with a fixed URL, because providers register the
  URL they return to. A proxy that would let every preview use real logins is rejected:
  it needs production's key in previews.
