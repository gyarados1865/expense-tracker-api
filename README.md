```markdown
# Expense Tracker API

A backend-first expense tracker API built with Node.js and Express. The project focuses on building a clean REST API for managing expenses, while the small frontend under the `public` folder is only a lightweight demo interface for visual interaction.

## Overview

Expense Tracker API is a practical backend project for handling personal or small-business expense records. It provides a set of REST endpoints for creating, reading, updating, deleting, filtering, and summarizing expenses.

## Features

- Create, view, update, and delete expenses
- Search expenses by title
- Filter expenses by category, payment method, and date
- View expense summaries with totals and averages
- Validate incoming request data
- Persist expenses in a JSON file
- Expose a clean API that can be consumed by frontend apps or other services

## Functionalities

The application supports the following actions:

- Add a new expense with title, amount, category, payment method, and date
- Retrieve all expenses or a single expense by ID
- Filter expenses by category, payment method, or date
- Search expenses by title keyword
- Update existing expense records
- Delete expense records
- Get a summary of total spending, transaction count, highest expense, and average expense

## Tech Stack

- Node.js
- Express.js
- CORS
- JSON file-based storage
- Lightweight HTML/CSS/JavaScript frontend demo

## Project Structure


expense-tracker-api/
├── config/
│   └── constants.js
├── controllers/
│   └── expenseController.js
├── data/
│   └── expenses.json
├── middleware/
│   └── validateExpense.js
├── models/
│   └── expenseModel.js
├── public/
│   ├── index.html
│   ├── css/
│   └── js/
├── routes/
│   └── expenses.js
├── server.js
├── package.json
└── README.md
```

## What Each Folder Does

- **config/** — Stores shared configuration values.
- **controllers/** — Handles request logic and sends responses.
- **data/** — Contains the JSON file used to store expense data persistently.
- **middleware/** — Contains validation logic for incoming requests.
- **models/** — Manages data access and persistence operations.
- **public/** — Contains a small frontend demo for interacting with the API.
- **routes/** — Defines the API routes and connects them to controllers.
- **server.js** — Starts the Express server and mounts the API routes.

## Installation

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open the app in your browser:
   ```
   http://localhost:3000
   ```

For development with auto-reload:
```bash
npm run dev
```

## API Endpoints

Base URL:
```
http://localhost:3000/api
```

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api` | Health check |
| GET | `/api/expenses` | Get all expenses |
| GET | `/api/expenses/:id` | Get one expense by ID |
| POST | `/api/expenses` | Create a new expense |
| PUT | `/api/expenses/:id` | Update an expense |
| DELETE | `/api/expenses/:id` | Delete an expense |
| GET | `/api/expenses/category/:category` | Filter expenses by category |
| GET | `/api/expenses/payment/:method` | Filter expenses by payment method |
| GET | `/api/expenses/date/:date` | Filter expenses by date |
| GET | `/api/expenses/search/:title` | Search expenses by title |
| GET | `/api/expenses/summary` | Get expense summary statistics |

## Example Request

Create an expense:

```bash
curl -X POST http://localhost:3000/api/expenses \
  -H "Content-Type: application/json" \
  -d '{"title":"Groceries","amount":2500,"category":"Food","paymentMethod":"Cash","date":"2026-07-22"}'
```

## Example Response

```json
{
  "id": "1784400889073",
  "title": "Groceries",
  "amount": 2500,
  "category": "Food",
  "paymentMethod": "Cash",
  "date": "2026-07-22"
}
```

## License

This project is licensed under the ISC License.
