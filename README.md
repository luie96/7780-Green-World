## Green World E-shop (COMP7780)

This project implements the requirements:

- **R1**: E-shop website to display and sell products  
- **R2**: `comp7780_home.html` includes heading + company info + footing (company information)  
- **R3**: `comp7780_product.html` includes heading + company info + product info + footing (product information)  
- **R4**: Pay with **PayPal**  
- **R5**: Product page allows users to place orders (creates order in MySQL)  
- **R6**: Student information at bottom is in **table format**  
- **ITR1**: Node.js web server  
- **ITR2**: MySQL database stores transaction data

### Project structure

- `frontend/comp7780_home.html`
- `frontend/comp7780_product.html`
- `server/index.js` (Express server + API)
- `sql/init.sql` (MySQL tables)
- `.env.example` (environment variable template)

### 1) Setup MySQL

Create database and tables:

```sql
CREATE DATABASE greenworld CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE greenworld;
SOURCE sql/init.sql;
```

Tables:
- `orders`
- `order_items`
- `products` (product catalog)

### 2) Setup Node.js server

From the project root:

```bash
npm install
```

Create `.env` by copying `.env.example` and filling values:

- **DB\_***: your MySQL connection
- **PAYPAL\_***: your PayPal credentials (Sandbox recommended)

Start server:

```bash
npm start
```

Open in browser:

- Home: `http://localhost:3000/comp7780_home.html`
- Product/Order/PayPal: `http://localhost:3000/comp7780_product.html`

### 3) PayPal Sandbox notes

- Default API base url is Sandbox: `PAYPAL_BASE_URL=https://api-m.sandbox.paypal.com`
- You need **PAYPAL_CLIENT_ID** and **PAYPAL_CLIENT_SECRET** from a PayPal Developer sandbox app.

### API endpoints

- `GET /api/health` (checks DB connectivity)
- `GET /api/products` (load product catalog from MySQL)
- `POST /api/orders` (create order in MySQL)
- `POST /api/paypal/create-order` (create PayPal order for an existing MySQL order)
- `POST /api/paypal/capture-order` (capture PayPal payment and mark order PAID)

