# How login works

Every number comes from `constants/AUTH.ts`.

**In short:** there is no sign-up. An Admin adds an account, the person sets a password from an emailed link, and every login needs the password plus a 6-digit code sent by email.

- [1. The whole journey](#1-the-whole-journey)
- [2. Setting the password](#2-setting-the-password)
- [3. Login step 1: email and password](#3-login-step-1-email-and-password)
- [4. Login step 2: the email code](#4-login-step-2-the-email-code)
- [5. Staying logged in](#5-staying-logged-in)
- [6. All limits in one table](#6-all-limits-in-one-table)
- [7. What is stored and where](#7-what-is-stored-and-where)
- [8. Emails](#8-emails)
- [9. Where the code is](#9-where-the-code-is)
- [10. Not built yet](#10-not-built-yet)

## 1. The whole journey

```mermaid
flowchart TD
    A["Admin adds an account"] --> B["Email with a link<br/>works once, for 30 minutes"]
    B --> C["Person sets a password"]
    C --> D{"Is everything filled in?"}
    D -- "Yes" --> E["Account is active"]
    D -- "No, something is missing" --> F["Account stays invited<br/>Admins are told what is missing"]
    E --> G["Step 1<br/>Email and password"]
    G --> H["Step 2<br/>6-digit code from the email"]
    H --> I["Admin: dashboard<br/>for 7 days"]
    H --> J["Partner: catalogue<br/>for 30 days"]

    classDef step fill:#eef3f4,stroke:#8a979e,color:#0f1b24
    classDef good fill:#dff3e4,stroke:#3d8b57,color:#12361f
    classDef wait fill:#fdf0d5,stroke:#b7791f,color:#4a2f05
    class A,B,C,D,G,H step
    class E,I,J good
    class F wait
```

### Account statuses

| Status | Meaning | Can log in? |
| --- | --- | --- |
| `invited` | New, or something is still missing | No |
| `active` | Ready to use | Yes |
| `restricted` | Limited by an Admin, with a reason | No |
| `deactivated` | Turned off by an Admin, with a reason | No |

## 2. Setting the password

```mermaid
flowchart TD
    A["Open the link from the email"] --> B{"Is the link valid?<br/>Newest, under 30 minutes, not used"}
    B -- "No" --> X["This link no longer works"]
    B -- "Yes" --> C["Type a new password"]
    C --> D{"Meets all 4 rules?"}
    D -- "No" --> C
    D -- "Yes" --> E{"Is the link still valid<br/>at the moment of saving?"}
    E -- "No" --> X
    E -- "Yes" --> F["Save the password<br/>Mark the email as verified"]
    F --> G{"Is anything missing?"}
    G -- "No" --> H["Account becomes active"]
    G -- "Yes" --> I["Account stays invited"]
    H --> J["Email to all active Admins<br/>Person goes to the login page"]
    I --> J

    classDef step fill:#eef3f4,stroke:#8a979e,color:#0f1b24
    classDef good fill:#dff3e4,stroke:#3d8b57,color:#12361f
    classDef wait fill:#fdf0d5,stroke:#b7791f,color:#4a2f05
    classDef bad fill:#fbe3e0,stroke:#c0392b,color:#4d120b
    class A,B,C,D,E,F,G,J step
    class H good
    class I wait
    class X bad
```

**Password rules:** at least 8 characters, 1 uppercase letter, 1 number and 1 symbol. A space is not a symbol. The longest allowed is 200 characters.

**Link rules**

- Only the newest link works. Making a new one deletes the one before it.
- It is checked twice: when the page opens, and again when the password is saved.
- Opening the page does not use the link up, because mail scanners open links too. Saving the password does.

**What an account needs to become active**

| Needed | Admin | Partner |
| --- | --- | --- |
| Password | Yes | Yes |
| Verified email (opening the link proves it) | Yes | Yes |
| Verified mobile number | No | Yes |
| A price sheet that is assigned and not archived | No | Yes |

This is checked only when the password is saved. If something is filled in later, the account stays `invited` until an Admin turns it on. The database has the same rules, so the app cannot skip them.

## 3. Login step 1: email and password

```mermaid
flowchart TD
    A["Email and password sent"] --> B{"Cloudflare check passed?"}
    B -- "No" --> B1["We could not check that you are human<br/>Not counted as a try"]
    B -- "Yes" --> C{"Waiting, or no tries left?"}
    C -- "Yes" --> C1["Too many wrong tries<br/>Try again after the time shown"]
    C -- "No" --> D["Count this try"]
    D --> E{"Is the password right?"}
    E -- "No" --> F{"Which wrong try is it?"}
    F -- "1st or 2nd" --> F1["Shows the tries left<br/>before the first wait"]
    F -- "3rd to 9th" --> F2["Starts a wait<br/>longer each time"]
    F -- "10th" --> F3["Blocked for 24 hours<br/>Warning email"]
    E -- "Yes" --> G["Clear the password counts"]
    G --> H{"Is the account active<br/>and not paused?"}
    H -- "No" --> H1["Says why:<br/>not turned on, not active, or paused"]
    H -- "Yes" --> I{"Codes left today?"}
    I -- "No" --> I1["You have used all your codes"]
    I -- "Yes" --> J["Send the code<br/>Go to step 2"]

    classDef step fill:#eef3f4,stroke:#8a979e,color:#0f1b24
    classDef good fill:#dff3e4,stroke:#3d8b57,color:#12361f
    classDef wait fill:#fdf0d5,stroke:#b7791f,color:#4a2f05
    classDef bad fill:#fbe3e0,stroke:#c0392b,color:#4d120b
    class A,B,C,D,E,F,G,H,I step
    class J good
    class F1,F2,H1,B1 wait
    class C1,F3,I1 bad
```

### The growing wait

Counted for one email from one IP address:

| Wrong try | What happens |
| --- | --- |
| 1st | "2 tries left before a 3 minute wait." |
| 2nd | "1 try left before a 3 minute wait." |
| 3rd | Wait 3 minutes |
| 4th | Wait 4 min 30 s |
| 5th | Wait 6 min 45 s |
| 6th | Wait about 10 minutes |
| 7th | Wait about 15 minutes |
| 8th | Wait about 23 minutes |
| 9th | Wait about 34 minutes |
| 10th | Blocked for 24 hours, and a warning email if the account exists |

- Tries made during a wait are refused and not counted.
- The count is forgotten 24 hours after the last counted try, or at once after a correct password.
- **Second limit:** 50 wrong tries for one email from all IP addresses together. After that, nobody can try that email until 1 hour after the last counted try. This stops an attacker who keeps changing address.

**Nothing reveals who has an account.** Unknown emails get the same message, the same limits and about the same response time. The reason an account cannot log in is shown only after the correct password.

## 4. Login step 2: the email code

```mermaid
flowchart TD
    A["6-digit code typed"] --> B{"Is the login still waiting<br/>for a code?"}
    B -- "No, over 12 hours" --> B1["Your login timed out<br/>Back to step 1"]
    B -- "Yes" --> C{"Is the code under<br/>10 minutes old?"}
    C -- "No" --> C1["This code has expired<br/>Send a new one"]
    C -- "Yes" --> D{"Is the code right?"}
    D -- "Yes" --> E["Logged in<br/>All code counts are cleared"]
    D -- "No" --> F{"Was it the 3rd try<br/>for this code?"}
    F -- "No" --> F1["That code is not right<br/>Shows the tries left"]
    F -- "Yes" --> G{"Was it the 3rd code?"}
    G -- "No" --> G1["You have used all 3 tries<br/>Send a new one"]
    G -- "Yes" --> H["Login is paused for 24 hours<br/>All open logins end<br/>Warning email"]

    classDef step fill:#eef3f4,stroke:#8a979e,color:#0f1b24
    classDef good fill:#dff3e4,stroke:#3d8b57,color:#12361f
    classDef wait fill:#fdf0d5,stroke:#b7791f,color:#4a2f05
    classDef bad fill:#fbe3e0,stroke:#c0392b,color:#4d120b
    class A,B,C,D,F,G step
    class E good
    class B1,C1,F1,G1 wait
    class H bad
```

- **At most 9 guesses:** 3 codes with 3 tries each, out of a million possible codes. The correct password is needed first.
- A new code replaces the old one and starts with 3 new tries.
- The code sent at login counts as the first of the 3.
- The 3 codes are counted until 24 hours after the last one was sent, or until a successful login.
- If all 3 codes are sent but the last one simply expires, login is not paused. No new code can be sent until those 24 hours are over.
- The "Resend code" button waits 30 seconds. That wait is only in the browser. The limit of 3 codes is the one the server enforces.

## 5. Staying logged in

The browser holds one cookie with a random token. The server keeps the matching record in Redis.

| Stage | `step` | Lasts | What it allows |
| --- | --- | --- | --- |
| Password accepted, code still missing | `code` | 12 hours | Only the code screen |
| Logged in as Admin | `done` | 7 days | Admin pages |
| Logged in as Partner | `done` | 30 days | Partner pages |

The time is fixed from the login. Using the app does not extend it.

**Every request checks the database again.** The login counts only if the account is `active` and the session's `version` equals the account's `session_version`. The database raises `session_version` by 1 when any of these change:

- password, email, mobile or status
- login is paused

So each of these ends every open login of that account at once, on all devices. It also ends any unused password link.

**Logging out** deletes the Redis record and empties the cookie, on that device only.

## 6. All limits in one table

| Limit | Value | When it is reached | Setting |
| --- | --- | --- | --- |
| Password link | 30 minutes, one use | "This link no longer works" | `INVITE_SECONDS` |
| Working links per account | 1, the newest | The older link stops working | - |
| Wrong passwords before a wait | 3 | Wait 3 minutes, then 1.5 times longer each time | `PASSWORD.FREE_TRIES`, `FIRST_WAIT_SECONDS`, `WAIT_GROWTH` |
| Wrong passwords, one email and one IP | 10 | Blocked for 24 hours, warning email | `PASSWORD.TRIES`, `TRIES_SECONDS` |
| Wrong passwords, one email, all IPs | 50 | Blocked for 1 hour | `PASSWORD.EMAIL_TRIES`, `EMAIL_SECONDS` |
| Life of a code | 10 minutes | "This code has expired" | `CODE.SECONDS` |
| Wrong tries per code | 3 | The code stops working | `CODE.TRIES` |
| Codes sent | 3 in 24 hours | "You have used all your codes" | `CODE.SENDS`, `SENDS_SECONDS` |
| All 3 tries wrong on the 3rd code | - | Login paused for 24 hours, all logins end, warning email | `LOCK_SECONDS` |
| Resend button | 30 seconds | The button is off until then | `CODE.RESEND_SECONDS` |
| Time to enter the code after the password | 12 hours | "Your login timed out. Start again." | `CODE_STEP_SECONDS` |
| Login length | Admin 7 days, Partner 30 days | Back to the login page | `SESSION_SECONDS` |
| Cloudflare check | 5 seconds | No answer counts as a "no" | In `captcha.ts` |

## 7. What is stored and where

```mermaid
flowchart LR
    subgraph Browser
        C["Cookie<br/>random token"]
    end
    subgraph Server["Next.js server"]
        S["Checks and rules"]
    end
    subgraph Redis["Redis: short-lived"]
        R1["Sessions"]
        R2["Password counts and waits"]
        R3["Email codes and counts"]
        R4["Password links"]
    end
    subgraph Postgres["Postgres: permanent"]
        P1["accounts"]
        P2["history"]
    end
    C <--> S
    S <--> R1
    S <--> R2
    S <--> R3
    S <--> R4
    S <--> P1
    P1 -- "every change" --> P2

    classDef step fill:#eef3f4,stroke:#8a979e,color:#0f1b24
    classDef fast fill:#fdf0d5,stroke:#b7791f,color:#4a2f05
    classDef keep fill:#dff3e4,stroke:#3d8b57,color:#12361f
    class C,S step
    class R1,R2,R3,R4 fast
    class P1,P2 keep
```

**Why two stores:** Redis deletes each record by itself when its time is up, which suits codes, waits and sessions. Postgres holds what must never be lost.

### Browser

| Cookie | Value | Protection |
| --- | --- | --- |
| `__Host-session` (live)<br/>`session` (development) | Random token of 32 bytes | `httpOnly`, `sameSite=lax`, `path=/`, and `secure` on the live site |

### Redis

Every key starts with `live:` on the live site and `dev:` in development.

| Key | Value | Deleted after |
| --- | --- | --- |
| `session:{token hash}` | JSON, see below | 12 hours, 7 days or 30 days |
| `pass_wrong:{email}:{ip}` | Number of wrong passwords | 24 hours after the last try |
| `pass_wrong:{email}` | Number of wrong passwords from all IPs | 1 hour after the last try |
| `pass_wait:{email}:{ip}` | `1` while waiting | The length of the wait |
| `otp:{account id}` | Hash of the code | 10 minutes |
| `otp_tries:{account id}` | Number of tries on this code | 10 minutes after the last try |
| `otp_meta:{account id}` | Number of codes sent | 24 hours after the last one |
| `link:{token hash}` | JSON, see below | 30 minutes |
| `newest_link:{account id}` | Token hash of the newest link | 30 minutes |

```ts
// session:{token hash}
{ accountId: string; version: number; step: "code" | "done" }

// link:{token hash}
{ accountId: string; version: number }
```

`version` is the account's `session_version` when the record was made.

### Postgres, table `accounts`

Only the columns login uses:

| Column | Type | Used for |
| --- | --- | --- |
| `id` | uuid | Finds the account |
| `role` | text | `admin` or `partner`, never changes |
| `status` | text | See [account statuses](#account-statuses) |
| `email` | text, unique | Login name. Upper and lower case count as the same |
| `email_verified_at` | time, may be empty | Set when the password is saved |
| `mobile_verified_at` | time, may be empty | A Partner needs it to be active |
| `password_hash` | text, may be empty | Empty until the password is set |
| `session_version` | number, starts at 1 | Ends logins and links when it goes up |
| `login_locked_until` | time, may be empty | End of the 24-hour pause |

Each change to an account also adds a row to `history` with who, when, before and after. `password_hash` is left out of it.

### How secrets are kept

| Secret | Stored as | Real value is in |
| --- | --- | --- |
| Password | Argon2id hash, mixed with `AUTH_PEPPER` | Nowhere |
| Email code | Argon2id hash, mixed with `AUTH_PEPPER` | The email |
| Session token | SHA-256 hash | The browser's cookie |
| Link token | SHA-256 hash | The email |

- Someone who copies Redis or the database cannot log in with what they find.
- **Changing `AUTH_PEPPER` makes every saved password stop working.** Keep it safe and backed up.
- Redis key names contain emails and IP addresses in plain text, so treat Redis as private data.

### Logs

Each action writes its name, account id, result and time taken. Passwords and codes are not written. **Exception:** in development without `SMTP_HOST`, emails go to the log instead, including codes and links.

On your machine the logs are in `logs/app.log` and `logs/error.log`. On Vercel they go to Vercel's own log.

## 8. Emails

| Email | Sent to | When |
| --- | --- | --- |
| Set your password | The new account | It is added, or the invite is sent again |
| Your login code | The person logging in | After a correct password, or on resend |
| Too many failed logins | The account owner | 10th wrong password, or login is paused |
| "… is now active" or "… is waiting to be turned on" | All other active Admins | A password is set from an invite link |

The warning email shows the time, city, device and IP address. City and IP come from Vercel, so they say "unknown" on your machine.

## 9. Where the code is

| What | File |
| --- | --- |
| Every limit | `constants/AUTH.ts` |
| Login, code, log out, set password | `actions/auth.action.ts` |
| Add an account, send the invite again | `actions/account.action.ts` |
| Password counts and waits | `lib/auth/guards/tries.ts` |
| Cloudflare check | `lib/auth/guards/captcha.ts` |
| IP address, city and device | `lib/auth/guards/visitor.ts` |
| Email codes | `lib/auth/codes.ts` |
| Password links, and what is missing | `lib/auth/invites.ts` |
| Cookie and sessions | `lib/auth/session.ts` |
| Who is logged in | `lib/auth/viewer.ts` |
| Hashing and tokens | `lib/auth/secrets.ts` |
| Password rules | `lib/helpers/password-rules.ts` |
| Emails | `lib/mail/index.ts` |
| Database rules | `database/functions/defs/accountsRules.function.ts` |

## 10. Not built yet

- Forgot password, and changing a password while logged in
- The Partner's PIN
- A screen for an Admin to verify a mobile, assign a price sheet and turn on a Partner
- A "send the invite again" button. For now, run `npm run db:create-admin` with the same email
