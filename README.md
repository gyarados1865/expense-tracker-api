# <picture><source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg"><img src="docs/logo-light.svg" alt="ExpenseTracker" height="56"></picture>

See where every rupee goes. ExpenseTracker has a website, a mobile app and a REST API, and every user has their own account. Try it at [expense-tracker-api-topaz.vercel.app](https://expense-tracker-api-topaz.vercel.app).

![The home page: this month against its budget, a calendar of spending, and totals by category and day](docs/home.png)

## What it does

- **Home.** This month against your budget, a calendar that shows the days you spent on, and totals by category. Add, edit, delete and search expenses.
- **Budget.** Set one amount for the month and see what is left, in total and for each day.
- **Trends.** Spending over 6, 12 or 24 months, by category and by payment method.
- **Accounts.** Sign up with an email and password, a one-time code or Google. New users don't wait for approval.
- **Admin area.** Sign-ups, activity and totals, and tools to make someone an admin or block them. Admins see each user's totals, never their entries.
- **Light and dark themes** on the website and in the app.

| Trends, dark | Admin, users |
| --- | --- |
| ![Trends in the dark theme](docs/trends.png) | ![The admin list of users](docs/admin.png) |

The mobile app has the same pages, themes and admin area.

![The mobile app: home, trends and the dark theme](docs/app.png)

## Run it on your computer

You need Node.js 24.

```bash
npm install
npm start
```

Open http://localhost:3000. Nothing else is needed: without any settings, the app keeps its own Postgres database in `data/local-db` and prints sign-in codes in the terminal instead of emailing them.

`npm run dev` does the same and restarts when the server's code changes.

To make yourself an admin, copy `.env.example` to `.env`, set `ADMIN_EMAIL` to your address, restart, and sign up with that address.

### Bring over expenses from the old version

The first version kept its expenses in `data/expenses.json`. Once you have an account, copy them into it:

```bash
npm run import -- you@example.com
```

Running it twice doesn't add them twice.

## Settings

All of them are optional on your own computer. A live site needs the first two.

| Setting | What it is for |
| --- | --- |
| `DATABASE_URL` | Neon (or any Postgres) connection string |
| `BETTER_AUTH_SECRET` | Signs the login cookies. At least 32 characters |
| `ADMIN_EMAIL` | The account with this confirmed address is an admin |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Sends the one-time codes, at most 6 an hour to one address and 20 for one visitor |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in. The button is hidden without them |

## Put it online

The website and API run on Vercel with a Neon database.

1. Import the repository in Vercel.
2. In the project's **Storage** tab, add **Neon** in the Singapore region. This sets `DATABASE_URL`. For another region, change `regions` in `vercel.json` to match.
3. Under **Settings → Environment Variables**, add `BETTER_AUTH_SECRET`, `ADMIN_EMAIL`, `GMAIL_USER` and `GMAIL_APP_PASSWORD`.
4. Redeploy. Each deployment creates or updates the database tables first.

For Google sign-in on the website and in the app:

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create an OAuth client of the type "Web application" with this redirect address:

   ```
   https://YOUR-SITE/api/auth/callback/google
   ```

2. Add its ID and secret as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then redeploy.
3. Under **Audience**, choose **Publish app**. Until then, only the test users you list can sign in.

## Mobile app

The app is in `mobile/` and is built with Expo. It talks to the live site unless you tell it otherwise.

```bash
cd mobile
npm install
npm start
```

To use a server on your own computer, start the app with its network address, for example `EXPO_PUBLIC_API_URL=http://192.168.1.5:3000`.

These two publish it. The first makes an Android file (APK) that people can install. The second sends new code to phones that already have it.

```bash
npx eas-cli build --platform android --profile preview
npx eas-cli update --channel preview --environment preview --message "What changed"
```

On Windows, `npx` fails if a parent folder has `&` in its name. Install the tool with `npm install --global eas-cli` and run `eas` instead of `npx eas-cli`.

## API

Every request except the first two needs a signed-in user, and only ever reads or changes that user's expenses and budget. The admin addresses also need an admin.

| Method | Address | What it does |
| --- | --- | --- |
| GET | `/api` | Says that the API is running |
| GET | `/api/sign-in-options` | Which ways to sign in are set up |
| GET | `/api/me` | The signed-in user |
| GET | `/api/expenses` | All expenses |
| POST | `/api/expenses` | Adds one |
| GET | `/api/expenses/:id` | One expense |
| PUT | `/api/expenses/:id` | Replaces one |
| DELETE | `/api/expenses/:id` | Deletes one |
| GET | `/api/expenses/summary` | Total, count, highest and average |
| GET | `/api/expenses/trends` | Totals by month, category and payment method |
| GET | `/api/expenses/category/:category` | Expenses in a category |
| GET | `/api/expenses/payment/:method` | Expenses paid one way |
| GET | `/api/expenses/date/:date` | Expenses on a day |
| GET | `/api/expenses/search/:title` | Expenses whose title contains the text |
| GET | `/api/budget` | Your monthly budget, or null |
| PUT | `/api/budget` | Sets it, or removes it with null |
| GET | `/api/admin/users` | Admins: users and their totals |
| PATCH | `/api/admin/users/:id` | Admins: change a role, or block |
| GET | `/api/admin/activity` | Admins: sign-ups and activity by month |

Signing in and out is handled by [Better Auth](https://better-auth.com) under `/api/auth`.

An expense looks like this. `paymentMethod` is one of Cash, Card, Bank Transfer or Online.

```json
{
  "title": "Groceries",
  "amount": 2500,
  "category": "Food",
  "paymentMethod": "Cash",
  "date": "2026-07-22"
}
```

## Where things are

| Folder | What is in it |
| --- | --- |
| `public/` | The website: plain HTML, CSS and JavaScript, with no build step |
| `mobile/` | The Expo app |
| `routes/`, `controllers/`, `models/` | The API, from address to database |
| `middleware/` | Checks that run before the API: sign-in, admin rights and valid data |
| `lib/` | Sign-in, email and roles |
| `db/`, `scripts/` | The database connection, its tables and the import |
| `config/` | Settings and shared limits |

Three files in `public/js/` are shared, so a change there reaches every side:

- `account-rules.js`: the rules for names, emails and passwords, for the website, the server and the app
- `budget-rules.js`: how a month stands against its budget, for the website and the app
- `categories.js`: the icon and colour of each category, for the website and the app

The logo is in `public/icons.svg`. Its colours for the light and dark theme are set in `public/css/style.css`. Browser tabs use a simpler drawing of it, `public/wallet-icon.svg`. The pictures in `public/images/` are shared with the app, except the turning wallet, which the app keeps in `mobile/assets/` as two smaller files.

## License

ISC
