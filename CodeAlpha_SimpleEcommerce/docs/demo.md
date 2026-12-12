# ShopSphere Demo Guide

Ye file demo dene se pehle padh lo. Isme start commands, login details, exact demo flow, validation proof, troubleshooting aur kal ke pending kaam sab likha hai.

> Important: Is file me demo credentials hain. Isliye ise `.gitignore` me add kar diya gaya hai. Public repo me commit mat karna.

## 1. Current Status

- Project: ShopSphere MERN e-commerce platform
- Status: Feature complete, live MongoDB Atlas ke saath validated
- Local demo: ready
- Public deployment: pending
- Validation: 51 integration checks + 26 smoke checks passed
- Database: 18 products, 6 categories, 2 demo customers, 36 reviews
- Payments: Cash on Delivery only
- Admin account: created and working

**Short answer:** Demo ke liye project ready hai. Bas backend, frontend aur MongoDB Atlas connection working hona chahiye.

## 2. Demo Se Pehle Checklist

1. Internet connection on hona chahiye, kyunki demo product images Unsplash se load hoti hain.
2. MongoDB Atlas cluster active hona chahiye.
3. Do terminals kholo: ek backend ke liye, ek frontend ke liye.
4. Backend pehle start karo, phir frontend.
5. Browser me `http://localhost:5173` kholo.
6. Agar products/categories missing dikhen to `npm run seed` chalao.
7. Demo ke time `server/.env` ko screen par open mat karo.
8. Browser zoom 100% rakho. Presentation ke liye Chrome/Edge use karo.

## 3. Login Details

### Admin

- URL: `http://localhost:5173/login`
- Email: `admin@shopsphere.dev`
- Password: `Admin@12345`
- Login ke baad admin dashboard: `http://localhost:5173/admin`

### Demo Customers

| Customer | Email | Password |
| --- | --- | --- |
| Aarav Sharma | `aarav@shopsphere.dev` | `Demo@12345` |
| Meera Patel | `meera@shopsphere.dev` | `Demo@12345` |

### Demo Review/Order Ke Liye Better Option

Review aur checkout ke liye ek naya customer register karo:

- Name: `Demo Student`
- Email: `demo.student@shopsphere.dev`
- Password: `Demo@12345`

Agar email already registered kahe, to login kar lo. Ya har demo ke liye naya email use karo, jaise `demo.<date>@shopsphere.dev`.

## 4. Project Start Karne Ke Commands

PowerShell me project root se:

### Terminal 1: Backend

```powershell
cd D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\server
npm run dev
```

Expected output:

```text
ShopSphere API running on http://localhost:5000
MongoDB connected: ...
```

Health check:

```text
http://localhost:5000/api/health
```

### Terminal 2: Frontend

```powershell
cd D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\client
npm run dev
```

Open:

```text
http://localhost:5173
```

## 5. Demo Flow

Ye flow 8-12 minute ka hai. Har step ke saath kya bolna hai wo bhi likha hai.

### Step 1: Home Page

Open `http://localhost:5173`.

Dikhao:

- Modern indigo/amber design
- Hero section
- Category shortcuts
- Featured products
- Fresh arrivals
- Responsive navigation

Bol sakte ho:

> Ye ShopSphere ka customer storefront hai. Design modern indigo aur amber palette par based hai. Home page par categories, featured products aur latest arrivals dikh rahe hain.

### Step 2: Shop aur Product Search

Open `http://localhost:5173/shop`.

Dikhao:

- Search box me `Aurora` type karo
- Category filter: `Electronics`
- Price filter
- Sorting
- Pagination
- Product cards

Bol sakte ho:

> Product catalogue me search, category filter, price range, sorting aur pagination sab server-side API se handle hota hai.

### Step 3: Product Details

`Aurora Wireless Headphones` open karo.

Dikhao:

- Image gallery
- Discounted price
- Stock status
- Description/specifications
- Reviews
- Related products
- Add to cart button

Bol sakte ho:

> Product details page par pricing, stock, reviews aur related products sab database se aa rahe hain.

### Step 4: Cart

`Aurora Wireless Headphones` cart me add karo.

Phir `Steel Insulated Bottle` bhi add karo.

Open `http://localhost:5173/cart`.

Dikhao:

- Quantity update
- Remove item
- Subtotal
- Shipping fee
- Free shipping threshold INR 999

Bol sakte ho:

> Cart totals server par calculate hote hain. INR 999 se zyada order par shipping free hai, warna INR 79 charge lagta hai.

### Step 5: Customer Registration

Open `http://localhost:5173/register`.

Register karo:

- Name: `Demo Student`
- Email: `demo.student@shopsphere.dev`
- Password: `Demo@12345`

Dikhao:

- Validation messages
- Successful registration
- Automatic login/session

Bol sakte ho:

> Authentication JWT aur HTTP-only cookie se handle hoti hai. Password bcrypt se hash hota hai.

### Step 6: Checkout

Cart open karo aur `Proceed to Checkout` par jao.

Address example:

```text
Full Name: Demo Student
Phone: 9876543210
Street: 12 MG Road
City: Bengaluru
State: Karnataka
Postal Code: 560001
Country: India
```

Order notes:

```text
Please deliver between 10 AM and 6 PM.
```

Payment method: `Cash on Delivery`.

Place order karo.

Dikhao:

- Order success
- Order details page
- Tracking/status timeline
- Order total
- Stock decrement

Bol sakte ho:

> Checkout par server dobara price validate karta hai, stock check karta hai, stock decrement karta hai aur COD order create karta hai.

### Step 7: Customer Order History

Open:

```text
http://localhost:5173/orders
```

Dikhao:

- New order list me hai
- Order details open karo
- Pending order cancel kar sakte ho

Note: Demo me order cancel tabhi karo jab stock restore feature dikhana ho. Warna order admin panel me pending chhod do.

### Step 8: Review Flow

Kisi product par jao, jaise `Aurora Wireless Headphones`.

Naye customer ke roop me review add karo:

- Rating: 5
- Comment: `Excellent sound quality and comfortable fit.`

Dikhao:

- Review list me review aa gaya
- Product rating update
- Ek customer ek product par sirf ek review de sakta hai

Bol sakte ho:

> Review create hone par product ka average rating recalculate hota hai. Ek customer ek product par sirf ek review de sakta hai.

### Step 9: Admin Dashboard

Logout karo aur admin se login karo:

```text
Email: admin@shopsphere.dev
Password: Admin@12345
```

Open:

```text
http://localhost:5173/admin
```

Dikhao:

- Revenue/orders/customers/products metrics
- Low stock products
- Recent orders

Bol sakte ho:

> Admin dashboard real database se metrics calculate karta hai.

### Step 10: Admin Products

Open:

```text
http://localhost:5173/admin/products
```

Dikhao:

- Product list
- Create product
- Edit product
- Feature/unfeature product
- Activate/deactivate product
- Image upload

Agar product create karna ho:

- Name: `Demo Wireless Speaker`
- Category: `Electronics`
- Price: `1499`
- Discount Price: `1299`
- Stock: `10`
- Upload image: JPEG/PNG/WEBP, max 5 MB

Bol sakte ho:

> Admin product create, update, image upload, featured status aur active/inactive status manage kar sakta hai. Inactive products sirf admin ko dikhte hain.

### Step 11: Admin Categories

Open:

```text
http://localhost:5173/admin/categories
```

Dikhao:

- Category create
- Category edit
- Product count
- Safe delete

Important demo:

1. `Electronics` delete karne ki koshish karo.
2. Error aayega kyunki us category me products hain.
3. Ek nayi category `Demo Category` banao.
4. Use delete karo.

Bol sakte ho:

> Products wali category delete nahi hoti. Isse accidental data loss prevent hota hai.

### Step 12: Admin Orders

Open:

```text
http://localhost:5173/admin/orders
```

Dikhao:

- Customer ka naya order
- Order detail page
- Status update dropdown
- Status flow: Pending -> Confirmed -> Processing -> Shipped -> Delivered
- Cancel option
- Cancelled order par stock restore

Agar stock restore dikhana ho:

1. Product ka stock note karo.
2. Customer order pending rakho.
3. Admin se order cancel karo.
4. Product stock dubara check karo; stock increase ho jayega.

Bol sakte ho:

> Order cancellation par stock server-side restore hota hai. Delivered aur Cancelled orders final hain, unka status change nahi hota. Shipped order cancel nahi ho sakta.

### Step 13: Admin Customers

Open:

```text
http://localhost:5173/admin/users
```

Dikhao:

- Customer search
- Role change
- Enable/disable account
- Delete user

Bol sakte ho:

> Admin customer accounts manage kar sakta hai. Admin-only APIs role-based middleware se protected hain.

### Step 14: Responsive Demo

DevTools open karo, mobile view select karo.

Dikhao:

- Mobile navigation
- Responsive product grid
- Cart/checkout layout

Bol sakte ho:

> Layout mobile, tablet aur desktop par responsive hai.

## 6. Short 5-Minute Demo Version

Agar time kam ho to ye flow follow karo:

1. Home page design dikhao.
2. Shop me search/filter/sort dikhao.
3. Product details open karo.
4. Customer login karo.
5. Cart me 2 products add karo.
6. Checkout COD order place karo.
7. Admin login karo.
8. Admin orders me naya order dikhao.
9. Admin categories me safe delete error dikhao.
10. Mobile responsive view dikhao.

## 7. Validation Proof

Ye commands demo se pehle ya evaluator ke poochhne par chala sakte ho.

### Full Integration Test

```powershell
cd D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\server
npm run test:integration
```

Last verified result:

```text
51 integration checks passed.
```

Ye test registration, auth, profile/password update, cart, wishlist, reviews, checkout, stock decrement, cancellation, admin category/product/image/order flows test karta hai aur temporary records clean up karta hai.

### API Smoke Test

Server running hone ke baad:

```powershell
cd D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\server
npm run test:api
```

Last verified result:

```text
26 checks passed.
```

### Lint aur Build

Backend:

```powershell
cd D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\server
npm run lint
```

Frontend:

```powershell
cd D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\client
npm run lint
npm run build
```

Last verified: server lint pass, client lint pass, client production build pass.

## 8. Troubleshooting

### Website open nahi ho rahi

- Check karo frontend terminal me `npm run dev` chal raha hai.
- `http://localhost:5173` open karo.
- Port 5173 busy ho to Vite naya port dega; terminal me diya URL open karo.

### API/database error aa raha hai

- Backend terminal check karo.
- `http://localhost:5000/api/health` open karo.
- MongoDB Atlas cluster active hai ya nahi check karo.
- Agar Atlas me current IP whitelisted nahi hai, Atlas Network Access me current IP add karo.

### Products/categories empty hain

```powershell
cd D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\server
npm run seed
```

### Admin login nahi ho raha

Pehle `admin@shopsphere.dev` / `Admin@12345` try karo.

Agar password reset karna ho:

```powershell
cd D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\server
$env:ADMIN_RESET_PASSWORD='true'
npm run create-admin -- "ShopSphere Admin" "admin@shopsphere.dev" "Admin@12345"
Remove-Item Env:\ADMIN_RESET_PASSWORD
```

### Images load nahi ho rahi hain

- Internet connection check karo.
- Demo product images Unsplash se load hoti hain.
- Admin-uploaded images `server/uploads` se serve hoti hain.

### Cart/login ke baad session nahi reh raha

- Confirm karo backend `http://localhost:5000` par chal raha hai.
- Frontend ko `http://localhost:5173` se open karo.
- `client/.env` me `VITE_API_URL` empty hona chahiye for local development.

## 9. Known Limitations

- Public deployment abhi pending hai.
- Payment method sirf COD hai; online payment intentionally disabled hai.
- Admin image uploads local filesystem me store hoti hain. Production me persistent disk ya cloud storage chahiye.
- Email notifications/password-reset email flow nahi hai.
- MongoDB Atlas password chat me expose ho chuka tha; public deployment se pehle rotate karna chahiye.

## 10. Tomorrow Continuation Plan

Kal yahin se continue karna hai.

### Tomorrow first steps

1. MongoDB Atlas database password rotate karo.
2. Naya password `server/.env` ke `MONGO_URI` me update karo.
3. `npm run seed` aur `npm run test:api` se connection verify karo.
4. Deployment option choose karo:
   - Backend: Render ya Railway
   - Frontend: Vercel ya Netlify
5. Backend deploy karo aur production env variables set karo:
   - `NODE_ENV=production`
   - `MONGO_URI`
   - `JWT_SECRET`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://your-frontend-domain`
6. Frontend deploy karo:
   - `VITE_API_URL=https://your-api-domain/api`
7. Backend ka `CLIENT_URL` exact frontend URL par update karo.
8. Production me seed/admin account create karo.
9. Live URL par full demo flow test karo.
10. Optional: README me live URLs aur screenshots add karo.

### Pending items

- Public live URL
- Production CORS/cookie verification over HTTPS
- Persistent upload storage for production
- Atlas password rotation
- Final submission package/screenshots

## 11. Important Project Files

```text
D:\Nova\InternShip\CodeAlpha_SimpleEcommerce\
  README.md                  Full project documentation
  demo.md                    Ye demo guide
  server\                    Express API
  server\scripts\seed.js     Demo data seed
  server\scripts\smokeTest.js
  server\scripts\integrationTest.js
  client\                    React frontend
```

## 12. Final Note

Aaj ka kaam yahan tak complete hai:

- Project feature complete
- Live MongoDB Atlas connected
- Demo data seeded
- Admin account ready
- 51 integration checks passed
- 26 smoke checks passed
- Lint/build pass

Kal isi file ke "Tomorrow Continuation Plan" se start karna hai. Demo ke liye bas Section 4 ke commands chalao aur Section 5 ka flow follow karo.
