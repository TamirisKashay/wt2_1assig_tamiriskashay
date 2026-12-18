# WT2 — Variant 5: Event Ticketing Calculator (Assignment 1)

- **Student:** Tamiris Kashay
- **Student ID:** 255870
- **Course:** Web Technologies 2 (Back End) — WT (B) 1208
- **Variant:** Variant 5 — Event Ticketing

## How to Install and Run

1. Clone the repository and enter the project folder:

   ```bash
   git clone https://github.com/TamirisKashay/wt2_1assig_tamiriskashay.git
   cd wt2_1assig_tamiriskashay
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Run unit tests:

   ```bash
   npm test
   ```

4. Start the server:

   ```bash
   npm start
   ```

   For development mode (if configured in `package.json`):

   ```bash
   npm run dev
   ```

Once running, open <http://localhost:3000> in your browser.

## Environment Variables

Copy `.env.example` to `.env` if you want to customize settings such as `PORT` (defaults to `3000`). Do not commit `.env` to Git.

## Routes and Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/` | Renders the event ticketing calculator form |
| `GET` | `/style.css` | Serves the stylesheet |
| `GET` | `/about` | Renders the informational/about page |
| `POST` | `/calculate` | Validates input, calculates ticket pricing and discounts, saves calculation history, and returns the result view |
| `GET` | `/api/calculate` | Returns calculation result/status in JSON format |
| `GET` | `/api/history` | Returns stored calculation history |
| `DELETE` | `/api/history` | Clears stored calculation history |

## Pricing & Discount Rules (Variant 5)

- Ticket pricing is based on buyer category, days before the event (`daysBefore`), and ticket `quantity`.
- Eligible discounts are applied:
  - student;
  - senior;
  - early bird (30+ days before the event);
  - group (10+ tickets).
- A 5% service fee is included where applicable.

## Screenshots

### Calculator Form

![Calculator form](docs/form.png)

### Calculation Result

![Calculation result](docs/result.png)

### Validation Error (400)

![Validation error 400](docs/error-400.png)

### About Page

![About page](docs/about.png)

### Postman — Calculate (200 OK)

![Postman Calculate](docs/postman-calculate.png)

### Postman — Validation Error (400)

![Postman Error 400](docs/postman-error-400.png)

### Postman — History (GET /api/history)

![Postman History](docs/postman-history.png)

### Postman — DELETE (DELETE /api/history)

![Postman DELETE](docs/postman-delete.png)

## Architecture & Notes

- **Modular structure:** business logic is separated into `lib/calculator.js`, `lib/validate.js`, `lib/http-utils.js`, and `lib/storage.js`, with HTTP routing in `server.js`, UI templates/styles in `public/`, and unit tests in `tests/calculator.test.js`.
- **Testing:** uses Node's built-in test runner (`node --test`) to verify typical cases, boundary conditions (`daysBefore` 29 vs. 30, `quantity` 9 vs. 10), single discounts, and multi-discount combinations.
- **AI Usage:** see [`AI_USAGE.md`](AI_USAGE.md) for disclosure on how AI tools were used during development.