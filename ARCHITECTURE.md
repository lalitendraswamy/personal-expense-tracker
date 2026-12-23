# Paisa — Personal Expense Tracker Architecture

## Scope

The application tracks personal income and expenses in INR. It includes email/password accounts, a monthly dashboard, transaction CRUD, search, filters and CSV export. Each user must only see and manage their own transactions.

## Technology

| Component | Choice |
| --- | --- |
| Application | Next.js App Router and TypeScript |
| Styling | Tailwind CSS |
| Database | MongoDB |
| Authentication | Email/password with JWT access tokens (`jose`, HS256) |
| Charts | Recharts |
| Hosting | Vercel |
| Source control | GitHub |

MongoDB stores documents in collections. The collections are `users` and `transactions`. The data and endpoint contracts are in [DATABASE_AND_API.md](DATABASE_AND_API.md).

## Application flow

```mermaid
flowchart TD
    A[Open application] --> B{Signed in?}
    B -- No --> C[Signup or login]
    C -- Success --> D[Dashboard]
    C -- Failure --> C
    B -- Yes --> D
    D --> E[Request monthly summary]
    D --> F[Transactions page]
    F --> G[Search and filter]
    F --> H[Add, edit or delete]
    F --> I[Export filtered CSV]
    E --> J[Next.js API routes]
    G --> J
    H --> J
    I --> J
    J --> K[(MongoDB)]
    K --> J
    J --> D
    J --> F
    D --> L[Logout]
    F --> L
    L --> C
```

## Pages

- `/` displays monthly balance, income, expenses, category chart and recent transactions.
- `/login` and `/signup` provide email/password forms.
- `/transactions` provides the transaction list, filters and editor.
- Logout returns the user to the login page.

## Authentication

1. Signup stores a salted scrypt hash of the password, never the password itself.
2. Signup and login issue a signed JWT access token containing the user ID. It is valid for 24 hours.
3. The token is sent in an HTTP-only, SameSite=Lax cookie (Secure in production), so page scripts cannot read it.
4. Pages and API routes verify the token and load the user before touching data. Pages redirect to `/login`; API routes return 401.
5. Logout deletes the cookie. Tokens are stateless and there is no refresh token, so users sign in again after expiry.

## Data and application logic

Transactions reference a user ID. Every query includes the signed-in user ID. The API routes handle transaction operations, monthly totals and filtered CSV downloads. The current month is based on Asia/Kolkata. Balance is monthly income minus monthly expenses. Amounts are calculated in paise to reduce rounding errors.

## Folders

```text
src/
  app/                 # Pages and API routes
  components/          # Dashboard, forms and navigation
  lib/                 # Database access and transaction logic
tests/                 # Unit and API tests
```

## Deployment

Host the application on Vercel with MongoDB as its persistent database. Keep private environment values outside source control. Publish the source to GitHub and provide a dedicated demo account with synthetic transactions for assessment.

## Current status

The MongoDB data layer, JWT authentication, transaction routes, monthly summary and CSV export are implemented and connected to the interface. Supabase is no longer used. Publishing to GitHub, deploying to Vercel and creating the demo account remain outstanding.
