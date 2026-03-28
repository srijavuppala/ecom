# ecom — Full-Stack E-Commerce Platform

A production-ready Mini Amazon clone built with **FastAPI**, **React**, and **PostgreSQL**. Features a complete shopping experience: product catalog, cart, checkout, order management, and an admin dashboard.

**Live Demo:** [ecom-srija.netlify.app](https://ecom-srija.netlify.app)
**GitHub:** [github.com/srijavuppala/ecom](https://github.com/srijavuppala/ecom)

---

## Screenshots

| Shop | Product Detail | Cart | Admin |
|---|---|---|---|
| Product grid with search + filters | Reviews + star ratings + add to cart | Quantity controls + order summary | Full CRUD product management |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | FastAPI (Python 3.12), SQLModel, Alembic |
| **Frontend** | React 18 + TypeScript, TanStack Router, shadcn/ui |
| **Database** | PostgreSQL 14+ |
| **Auth** | JWT (access tokens, role-based: customer / admin) |
| **Styling** | Tailwind CSS, Radix UI primitives |
| **Dev** | uv (Python), Vite, Docker Compose |

---

## Features

### Customer
- Browse products with **search**, **category filter**, and **pagination**
- Product detail pages with **star ratings** and **reviews**
- **Shopping cart** — add, update quantity, remove items
- **Checkout flow** — shipping address + mock card payment
- **Order history** — view all orders, cancel pending orders

### Admin (superuser role)
- Product dashboard — **create, edit, delete** products
- Manage categories, stock, pricing, and visibility
- View and update order statuses

### Technical
- JWT authentication with automatic redirect on expiry
- Seed data — 12 demo products across 5 categories on first run
- Alembic database migrations
- API status banner when backend is unreachable
- Fully typed end-to-end (Python + TypeScript)

---

## Quick Start (Local)

### Prerequisites
- Python 3.12+ with [uv](https://docs.astral.sh/uv/)
- Node.js 20+ with npm
- PostgreSQL 14+

### 1. Clone & setup environment

```bash
git clone https://github.com/srijavuppala/ecom.git
cd ecom
cp .env.example .env   # edit passwords if needed
```

### 2. Database

```bash
# macOS with Homebrew
brew install postgresql@14
brew services start postgresql@14
psql postgres -c "CREATE DATABASE miniamazon;"
psql postgres -c "CREATE USER postgres WITH PASSWORD 'changeme' SUPERUSER;"
```

### 3. Backend

```bash
cd backend
uv sync                           # install Python deps

# Run migrations + seed demo data
POSTGRES_SERVER=localhost POSTGRES_PORT=5432 POSTGRES_DB=miniamazon \
POSTGRES_USER=postgres POSTGRES_PASSWORD=changeme \
SECRET_KEY=your-secret-key-32chars FIRST_SUPERUSER=admin@miniamazon.com \
FIRST_SUPERUSER_PASSWORD=admin123456 ENVIRONMENT=local \
DOMAIN=localhost FRONTEND_HOST=http://localhost:5173 \
uv run alembic upgrade head

# same env vars, then:
uv run python app/initial_data.py  # seeds demo products

# Start API server
uv run fastapi run --reload app/main.py --port 8000
```

Backend runs at **http://localhost:8000** — API docs at **http://localhost:8000/docs**

### 4. Frontend

```bash
cd frontend
npm install
VITE_API_URL=http://localhost:8000 npm run dev
```

Frontend runs at **http://localhost:5173**

### Default admin login
```
Email:    admin@miniamazon.com
Password: admin123456
```

---

## Docker (alternative)

Requires Docker Desktop with both `docker compose` plugin and `buildx` installed.

```bash
# Add to .env:
FRONTEND_HOST=http://localhost:5173
DOCKER_IMAGE_BACKEND=miniamazon-backend
DOCKER_IMAGE_FRONTEND=miniamazon-frontend
TAG=latest

docker-compose build
docker-compose up -d
```

---

## Deployment

### Frontend → Netlify

The frontend is a static SPA — deploy the `frontend/dist/` folder to any static host.

```bash
cd frontend
VITE_API_URL=https://your-backend-url.com npm run build
# drag-and-drop dist/ to netlify.com, or:
netlify deploy --prod --dir=dist
```

Set `VITE_API_URL` to your deployed backend URL in Netlify's environment variables before triggering a new build.

### Backend → Railway (recommended free tier)

```bash
npm install -g @railway/cli
railway login
cd /path/to/ecom

railway init          # create new project
railway add --plugin postgresql   # add Postgres add-on

# set env vars
railway variables set SECRET_KEY="your-secret-key"
railway variables set FIRST_SUPERUSER="admin@miniamazon.com"
railway variables set FIRST_SUPERUSER_PASSWORD="admin123456"
railway variables set ENVIRONMENT="production"

railway up            # deploy backend
```

Railway will auto-detect the `railway.toml` and `backend/Dockerfile`.
After deploy, copy the Railway-assigned URL and update `VITE_API_URL` on Netlify.

### Backend → Render

1. Connect your GitHub repo at [render.com/new](https://render.com/new)
2. Select **Web Service**, root directory `backend/`
3. Build command: `pip install uv && uv sync`
4. Start command: `uv run alembic upgrade head && uv run fastapi run app/main.py`
5. Add a **PostgreSQL** add-on and copy the `DATABASE_URL`
6. Set environment variables (SECRET_KEY, FIRST_SUPERUSER, etc.)

---

## Project Structure

```
ecom/
├── backend/
│   ├── app/
│   │   ├── api/routes/       # products.py, cart.py, orders.py, users.py
│   │   ├── alembic/versions/ # DB migrations
│   │   ├── core/             # config, db, security
│   │   ├── models.py         # SQLModel table definitions
│   │   ├── crud.py           # database operations
│   │   └── main.py           # FastAPI app entry
│   ├── Dockerfile
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── routes/           # shop, cart, checkout, orders, admin
│   │   ├── components/       # UI components
│   │   ├── hooks/            # useCart, useAuth
│   │   └── lib/ecom-api.ts   # typed API client
│   ├── netlify.toml
│   └── package.json
├── compose.yml               # Docker Compose (prod)
├── compose.override.yml      # Docker Compose (local dev)
└── .env                      # environment variables
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/products/` | List products (search, filter, paginate) |
| `GET` | `/api/v1/products/{id}` | Product detail |
| `POST` | `/api/v1/products/` | Create product (admin) |
| `PUT` | `/api/v1/products/{id}` | Update product (admin) |
| `DELETE` | `/api/v1/products/{id}` | Delete product (admin) |
| `GET` | `/api/v1/products/categories` | List categories |
| `GET` | `/api/v1/products/{id}/reviews` | Product reviews |
| `POST` | `/api/v1/products/{id}/reviews` | Add review |
| `GET` | `/api/v1/cart/` | Get user cart |
| `POST` | `/api/v1/cart/items` | Add item to cart |
| `PUT` | `/api/v1/cart/items/{id}` | Update cart item qty |
| `DELETE` | `/api/v1/cart/items/{id}` | Remove cart item |
| `POST` | `/api/v1/orders/` | Place order from cart |
| `GET` | `/api/v1/orders/` | List orders |
| `PUT` | `/api/v1/orders/{id}/status` | Update order status (admin) |
| `POST` | `/api/v1/login/access-token` | Get JWT token |

Full interactive docs at `http://localhost:8000/docs`

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `POSTGRES_SERVER` | Database host | `db` |
| `POSTGRES_DB` | Database name | `miniamazon` |
| `POSTGRES_USER` | DB username | `postgres` |
| `POSTGRES_PASSWORD` | DB password | — |
| `SECRET_KEY` | JWT signing key (32+ chars) | — |
| `FIRST_SUPERUSER` | Admin email | — |
| `FIRST_SUPERUSER_PASSWORD` | Admin password | — |
| `ENVIRONMENT` | `local` / `production` | `local` |
| `DOMAIN` | Site domain | `localhost` |
| `FRONTEND_HOST` | Frontend URL for CORS | — |
| `VITE_API_URL` | Backend URL (frontend) | `http://localhost:8000` |

---

## License

MIT
