# ShopSphere

A full-stack e-commerce store built for **CodeAlpha - Full Stack Development Internship, Task 1 (Simple E-commerce Store)**.

ShopSphere gives customers a storefront (product listings, product details, cart,
wishlist, Cash-on-Delivery checkout and order tracking) and admins a dashboard for
products, categories, orders and customers.

## Live demo / screenshots

No public deployment is included. Add screenshots to [`docs/`](docs/README.md) before
submitting — `docs/README.md` lists the suggested screens and file names.

## Features (mapped to the CodeAlpha task)

| Task requirement | Status | Where |
| --- | --- | --- |
| Product listings | Done | `server/controllers/productController.js`, `client/src/pages/Shop.jsx`, `Home.jsx` |
| Product details page | Done | `client/src/pages/ProductDetails.jsx`, `GET /api/products/:id` |
| Shopping cart | Done | `server/controllers/cartController.js`, `client/src/pages/Cart.jsx` |
| Order processing | Done (Cash on Delivery) | `server/controllers/orderController.js`, `Checkout.jsx`, `MyOrders.jsx`, `OrderDetails.jsx` |
| User registration / login | Done | `server/controllers/authController.js`, bcrypt + JWT cookie |
| Database for products / users / orders | Done | MongoDB models in `server/models/` |
| Frontend in HTML/CSS/JS | Done | React + Vite + Tailwind CSS |
| Backend in Express | Done | Express + Mongoose REST API |

Extras that are also working: wishlist, product reviews and ratings, categories,
search/filter/sort/pagination, user profile and password change, an admin dashboard,
and seeded demo data.

## Tech stack

- **Frontend:** React 19, React Router, Vite, Tailwind CSS, Axios, lucide-react
- **Backend:** Node.js, Express, Mongoose (MongoDB), JWT, bcryptjs, express-validator,
  helmet, express-rate-limit, multer
- **Database:** MongoDB (MongoDB Atlas free tier works)

## Project structure

```text
CodeAlpha_SimpleEcommerce/
├── client/                 # React + Vite storefront and admin UI
│   ├── src/
│   │   ├── components/     # shared UI (navbar, product cards, etc.)
│   │   ├── context/        # auth, cart, wishlist, toast
│   │   ├── pages/          # storefront, checkout, orders, admin pages
│   │   └── services/       # API clients
│   └── package.json
├── server/                 # Express + Mongoose REST API
│   ├── controllers/        # auth, products, cart, orders, reviews, admin
│   ├── models/             # User, Product, Category, Cart, Order, Review, Wishlist
│   ├── routes/             # /api/* route definitions
│   ├── scripts/            # seed, create-admin, smoke/integration tests
│   └── package.json
├── docs/                   # screenshots + demo notes (see docs/demo.md)
├── .env.example            # copy to server/.env
├── .gitignore
├── package.json            # root scripts (install, dev, seed, build)
└── README.md
```

## Setup and run (tested on Windows PowerShell, Node 18+)

```powershell
# 1. Install everything (root + server + client)
npm install

# 2. Create the backend environment file and edit MONGO_URI / JWT_SECRET
Copy-Item .env.example server/.env
notepad server/.env

# 3. Seed demo categories, products, customers and reviews
npm run seed

# 4. Start API (http://localhost:5000) and client (http://localhost:5173) together
npm run dev
```

Open <http://localhost:5173>. API health: <http://localhost:5000/api/health>.

Useful single-purpose commands:

```powershell
npm run dev:server      # API only
npm run dev:client      # Vite client only
npm run seed            # re-seed demo data
npm run build           # production build of the client
npm run test:api        # API smoke test (start the API first)
npm run create-admin -- "Admin Name" admin@example.com "StrongPass123"
```

> `npm install` runs a `postinstall` step that also installs `server/` and `client/`,
> so one command installs the whole project.

## Environment variables

All backend variables live in `server/.env` (see [`.env.example`](.env.example)):

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port (default `5000`) |
| `NODE_ENV` | No | `development` or `production` |
| `MONGO_URI` | **Yes** | MongoDB connection string (Atlas or local) |
| `JWT_SECRET` | **Yes** | Long random signing secret |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) |
| `CLIENT_URL` | No | Allowed frontend origin (default `http://localhost:5173`) |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | No | Used only by `npm run create-admin` |
| `SEED_USER_PASSWORD` | No | Password for seeded customers (default `Demo@12345`) |
| `SMOKE_*` | No | Used only by the smoke test |

`client/.env.example` documents `VITE_API_URL` (leave empty in development to use the
Vite proxy).

## API endpoints

Base URL: `http://localhost:5000/api`. Auth uses an HTTP-only JWT cookie (or
`Authorization: Bearer <token>`).

### Auth

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register a customer |
| POST | `/auth/login` | Public | Log in |
| POST | `/auth/logout` | Public | Clear the auth cookie |
| GET | `/auth/me` | User | Current user |
| PUT | `/auth/profile` | User | Update name/phone/address |
| PUT | `/auth/password` | User | Change password |

### Products & categories

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/products` | Public | List/search/filter/sort products |
| GET | `/products/featured` | Public | Featured products |
| GET | `/products/:id` | Public | Product details |
| GET | `/products/:id/related` | Public | Related products |
| GET | `/products/:id/reviews` | Public | Product reviews |
| GET | `/categories` | Public | List categories |
| POST | `/products` | Admin | Create product |
| POST | `/products/upload` | Admin | Upload product image |
| PUT | `/products/:id` | Admin | Update product |
| DELETE | `/products/:id` | Admin | Delete product |
| POST | `/categories` | Admin | Create category |
| PUT | `/categories/:id` | Admin | Update category |
| DELETE | `/categories/:id` | Admin | Delete category |

### Cart, wishlist, orders, reviews

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/cart` | User | Get cart |
| POST | `/cart` | User | Add item |
| PUT | `/cart/:productId` | User | Update quantity |
| DELETE | `/cart/:productId` | User | Remove item |
| DELETE | `/cart` | User | Clear cart |
| GET | `/wishlist` | User | Get wishlist |
| POST | `/wishlist` | User | Add product |
| DELETE | `/wishlist/:productId` | User | Remove product |
| POST | `/orders` | User | Place a COD order |
| GET | `/orders/my-orders` | User | Current user's orders |
| GET | `/orders/:id` | Owner/Admin | Order details |
| PUT | `/orders/:id/cancel` | Owner | Cancel an order |
| GET | `/orders` | Admin | All orders |
| PUT | `/orders/:id/status` | Admin | Update order status |
| POST | `/reviews` | User | Add a review |
| DELETE | `/reviews/:id` | Owner/Admin | Delete a review |

### Admin

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/admin/dashboard` | Admin | Sales/order/product stats |
| GET | `/admin/users` | Admin | List users |
| PUT | `/admin/users/:id/role` | Admin | Change user role |
| PUT | `/admin/users/:id/status` | Admin | Enable/disable a user |
| DELETE | `/admin/users/:id` | Admin | Delete a user |

### Utility

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | API health check |
| GET | `/` | Public | API running message |

## Database schema (summary)

| Collection | Key fields |
| --- | --- |
| **User** | `name`, `email` (unique), `password` (bcrypt hash), `role`, `phone`, `address`, `isActive`, timestamps |
| **Product** | `name`, `slug`, `description`, `brand`, `category` → Category, `price`, `discountPrice`, `images[]`, `stock`, `rating`, `numReviews`, `isFeatured`, `isActive`, `tags[]` |
| **Category** | `name` (unique), `slug`, `description`, `image` |
| **Cart** | `user` (unique) → User, `items[] { product → Product, quantity }` |
| **Wishlist** | `user` (unique) → User, `products[] → Product` |
| **Order** | `user` → User, `orderItems[]`, `shippingAddress`, `itemsPrice`, `shippingPrice`, `totalPrice`, `paymentMethod`, `paymentStatus`, `orderStatus`, `isPaid`, timestamps |
| **Review** | `user` → User, `product` → Product, `rating` 1–5, `comment`; one review per user/product |

## Demo data

`npm run seed` creates demo categories, products, customers and reviews. See
[`docs/demo.md`](docs/demo.md) for the demo walkthrough and seeded login details.
Create or promote an admin with `npm run create-admin -- "Name" email password`.

## Known limitations

- **MongoDB is required.** The project uses MongoDB/Mongoose, not SQLite. It needs no
  locally installed database server, but it does need a reachable `MONGO_URI` (for
  example a free MongoDB Atlas cluster). This is a deliberate deviation from the
  file-based database suggestion and must be set up before the app can store data.
- **Cash on Delivery only.** Online payment (Razorpay) is intentionally disabled;
  choosing it returns a clear error.
- Seeded demo credentials are for local demos only — do not deploy them.
- Product images in the seed data are remote URLs, so an internet connection is needed.
- No automated browser/UI tests; verification is via the API smoke/integration scripts
  and manual checks.
- Single server instance; no real-time features.

## Author

**SAGAR** — CodeAlpha Full Stack Development Intern
