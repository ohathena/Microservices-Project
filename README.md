## Running the project

The project contains a React frontend and backend services for customers and
products. The customer service uses Neon PostgreSQL; the products service uses
MongoDB; RabbitMQ is used for service events.

1. Start Docker Desktop.
2. From `backend`, start the services:

   ```powershell
   docker compose up --build
   ```

3. In a second terminal, start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

The frontend is available at `http://localhost:5173`. Health endpoints are:

- `http://localhost/customer/whoami`
- `http://localhost/products/whoami`

The products API is available through Nginx at `/products` and directly on
port `8002`.

## Admin catalog access

Open `/admin` and sign in with an existing staff account. New accounts are
customers by default. Promote an account deliberately in the customer
PostgreSQL database:

```sql
UPDATE customers SET role = 'admin'
WHERE LOWER(email) = LOWER('staff@your-company.example');
```

The admin API checks the current database role for every write, so changing it
back to `customer` revokes admin access immediately. Sign in again after
promotion to receive a fresh, 8-hour admin token. Configure the same strong,
random `APP_SECRET` (at least 32 characters) in the customer and products
services; admin verification is disabled if the customer service still uses
the development default. Set `CUSTOMER_SERVICE_URL` for products when the
customer service is not reachable at its Docker service name. Use HTTPS in
production; IP/VPN restrictions belong at the deployment proxy or network
boundary, not in frontend routing. Production builds use the same-origin
`/customer` and `/products` proxy paths by default; set
`VITE_ADMIN_CUSTOMER_API_URL` or `VITE_ADMIN_PRODUCTS_API_URL` only when those
services are intentionally hosted on separate trusted origins.