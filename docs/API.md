# HTTP API • v7

[Download the generated OpenAPI schema](openapi.json) or read /openapi.json from the running service. The Windows launcher uses http://127.0.0.1:8786. Send JSON from the same origin. Use the session cookie returned on registration or login. The UI sends X-Saathi-User with the current username to detect another tab switching accounts.

| Method | Path under /api/account | Request and behavior |
|---|---|---|
| POST | /register | username and password. Returns 201 and starts a session. |
| POST | /login | Same fields. Returns 200 and starts a session. |
| POST | /logout | Invalidates the current session. |
| GET | /dashboard | Returns username, admin flag, today in India, applications and reminders with signed days remaining. |
| PUT | /applications | Upsert one stage per scheme for this account. |
| PUT | /reminders | Upsert one expiry per document type for this account. |
| DELETE | /applications/{id} | Remove a record owned by this account. |
| DELETE | /reminders/{id} | Remove a reminder owned by this account. |
| GET | /admin/users | Admin only. Returns account IDs, names, roles and active flags. |
| PATCH | /admin/users/{id} | Admin only. Send a boolean active field. Disabling an ordinary account invalidates its sessions. |

Usernames start with an ASCII letter and contain 3–32 ASCII letters, digits or underscores. Names are lowercased. Use a password of 12–128 characters. Sessions last up to eight hours. Six failed login attempts for one username within five minutes block further attempts until the count drops.

## Example request bodies

PUT /api/account/applications

```json
{"scheme":"k","stage":"submitted"}
```

Schemes are k (Kushal Yuva), e (e-Shram) and p (pension). Stages are draft, submitted, review, correction, approved and rejected. Status reflects user input only.

PUT /api/account/reminders

```json
{"document":"income","expiry":"2027-04-15"}
```

Use income, residence, caste or other. The service does not infer validity periods. A negative days value indicates a past date. Zero means today.

PATCH /api/account/admin/users/2

```json
{"active":false}
```

401 indicates a missing or invalid session, a username mismatch or rejected login. 403 indicates restricted access or an origin error. 404 covers absent and non-owned records. 409 indicates a duplicate name or protected role. 422 indicates invalid input. 429 indicates a temporary login limit.

Existing /api/lists and /api/documents stay shared across the local installation. Keep the service on loopback. Account records reside in the same SQLite file as the shared library. Anyone with filesystem access to the database can read stored tracking data. See the [main guide](../README.md) for the older endpoints.
