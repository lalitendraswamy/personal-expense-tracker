# Paisa — MongoDB Data and API Contract

## Scope

The application uses MongoDB for persistent data and email/password accounts with JWT access tokens. Amounts are INR. These contracts describe the application behavior.

## Collections

### users

| Field | MongoDB type | Meaning |
| --- | --- | --- |
| `_id` | ObjectId | Unique account identifier |
| `email` | String | Account email, lowercase and unique |
| `passwordHash` | String | scrypt hash of the password |
| `passwordSalt` | String | Random salt for this account |
| `createdAt` | Date | Account creation time |
| `updatedAt` | Date | Last modification time |

A unique index on `email` prevents duplicate accounts. Password fields are never returned by the API.

### transactions

| Field | MongoDB type | Meaning |
| --- | --- | --- |
| `_id` | ObjectId | Unique transaction identifier |
| `userId` | ObjectId | Reference to the owning user |
| `amountPaise` | Integer | Positive amount in paise |
| `type` | String | `income` or `expense` |
| `category` | String | Category matching the type |
| `date` | String | Calendar date in YYYY-MM-DD format |
| `note` | String | Short description, up to 200 characters |
| `createdAt` | Date | Creation timestamp |
| `updatedAt` | Date | Last modification timestamp |

Expense categories are Food, Travel, Bills, Shopping and Others. Income categories are Salary, Freelance, Investments and Others. One user may own many transactions. An index on user ID and date supports list and monthly queries.

## API behavior

Transaction operations require a signed-in user and must be limited to that user's records. JSON responses use an `id` string and an INR decimal amount string. Errors use `{ "error": "message" }`.

| Status | Meaning |
| --- | --- |
| 200 | Read or update succeeded |
| 201 | Created |
| 204 | Deleted |
| 400 | Invalid input or filters |
| 401 | Sign-in required or incorrect credentials |
| 404 | Record unavailable to the current user |
| 500 | Unexpected error |

## Account endpoints

| Method and route | User-facing purpose |
| --- | --- |
| POST /api/auth/signup | Create an email/password account |
| POST /api/auth/login | Sign in |
| POST /api/auth/logout | Sign out |

Signup and login accept JSON:

```json
{ "email": "user@example.com", "password": "at least 8 characters" }
```

They return `{ "user": { "id": "...", "email": "..." } }` with status 201 for signup and 200 for login. Both set the JWT access token in the HTTP-only `paisa_access_token` cookie for 24 hours. The browser sends it automatically on later requests; it is not included in the response body. An email that is already registered returns 400. Logout clears the cookie and returns 200.

## Transaction endpoints

### GET /api/transactions

Return the current user's transactions in descending date order. Accept optional `search`, `type`, `category`, `from` and `to` filters. Validate category, type and date values, including date order. Combine filters and return an empty array when nothing matches.

### POST /api/transactions

Create a transaction from an INR amount, type, category, date and note.

```json
{
  "amount": "250.00",
  "type": "expense",
  "category": "Food",
  "date": "2026-12-15",
  "note": "Lunch"
}
```

Validate a positive amount with up to two decimal places, a supported type and matching category, a real calendar date and note length. Store the amount in paise and return the created record with status 201.

### PATCH /api/transactions/[id]

Validate the identifier and supplied fields. Validate the resulting transaction as a whole. Return the updated record or 404 when unavailable.

### DELETE /api/transactions/[id]

Return 204 on deletion or 404 when unavailable. The interface asks for confirmation before deletion.

## Dashboard endpoint

### GET /api/summary

Return the current month's income, expenses, balance and expense totals by category. Use Asia/Kolkata for the calendar month. Return zero totals and an empty category list for an empty month. Categories without expenses are omitted.

```json
{
  "income": "50000.00",
  "expenses": "2500.00",
  "balance": "47500.00",
  "expenseByCategory": [{ "category": "Food", "amount": "2500.00" }]
}
```

## CSV endpoint

### GET /api/transactions/export

Apply the same filters as the list endpoint. Return a downloadable CSV containing date, type, category, amount and note. Use the same selection rules as the list.

## Functional verification

Check empty lists, invalid amounts and dates, create/edit/delete, combined filters, monthly totals and CSV output. Verify that separate accounts see only their own records before deployment.
