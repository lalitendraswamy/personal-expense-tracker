# Paisa — Personal Expense Tracker

A Next.js expense tracker in INR with email/password accounts, a monthly dashboard, category chart, transaction editor, filters and CSV export. Data is stored in MongoDB and requests are authenticated with JWT access tokens.

## Run locally

Use Node.js 22.6 or newer, npm, and a MongoDB database (local or MongoDB Atlas).

1. Run `npm install`.
2. Create a file named `.env.local` in the project root with these values:

   | Variable | Value |
   | --- | --- |
   | `MONGODB_URI` | MongoDB connection string |
   | `MONGODB_DB` | Database name, `personal_expense_tracker` by default |
   | `JWT_SECRET` | Random value of at least 32 characters |

3. Run `npm run dev`, open http://localhost:3000 and create an account.

Collections and indexes are created automatically on first use.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

The API tests cover authentication, CRUD, filters, summary, CSV and separation between accounts. They create throwaway accounts, so run them with the app connected to a test database:

```bash
# macOS/Linux
TEST_BASE_URL=http://localhost:3000 npm run test:api
# PowerShell
$env:TEST_BASE_URL="http://localhost:3000"; npm run test:api
```

## Project structure

- `src/app/` contains the pages, shared styles and `api/` routes.
- `src/components/` contains the workspace, login/signup form and icons.
- `src/lib/auth.ts` and `src/lib/jwt.ts` contain accounts, password hashing and access tokens.
- `src/lib/mongodb.ts` contains the database connection and indexes.
- `src/lib/transaction-repository.ts` contains transaction queries and monthly reporting.
- `src/lib/expenses.ts` contains transaction types, validation, formatting and CSV generation.
- `ARCHITECTURE.md` describes the application flow.
- `DATABASE_AND_API.md` describes the database and API contracts.

## Deployment status

No GitHub repository or Vercel deployment has been created. For Vercel, set the three environment variables in the project settings and use a different `JWT_SECRET` from local development. The dedicated demo account remains outstanding.
