from decimal import Decimal

from sqlmodel import Session, create_engine, select

from app import crud
from app.core.config import settings
from app.models import Category, CategoryCreate, Product, ProductCreate, User, UserCreate

engine = create_engine(str(settings.SQLALCHEMY_DATABASE_URI))


# make sure all SQLModel models are imported (app.models) before initializing DB
# otherwise, SQLModel might fail to initialize relationships properly
# for more details: https://github.com/fastapi/full-stack-fastapi-template/issues/28


def init_db(session: Session) -> None:
    # Tables should be created with Alembic migrations
    # But if you don't want to use migrations, create
    # the tables un-commenting the next lines
    # from sqlmodel import SQLModel

    # This works because the models are already imported and registered from app.models
    # SQLModel.metadata.create_all(engine)

    user = session.exec(
        select(User).where(User.email == settings.FIRST_SUPERUSER)
    ).first()
    if not user:
        user_in = UserCreate(
            email=settings.FIRST_SUPERUSER,
            password=settings.FIRST_SUPERUSER_PASSWORD,
            is_superuser=True,
        )
        user = crud.create_user(session=session, user_create=user_in)

    # Seed demo categories and products
    existing_cat = session.exec(select(Category).where(Category.slug == "electronics")).first()
    if not existing_cat:
        _seed_demo_data(session)


def _seed_demo_data(session: Session) -> None:
    CATEGORIES = [
        ("Electronics", "electronics", "Gadgets and devices"),
        ("Clothing", "clothing", "Fashion and apparel"),
        ("Books", "books", "Books and literature"),
        ("Home & Garden", "home-garden", "Home improvement and garden supplies"),
        ("Sports", "sports", "Sports and outdoor equipment"),
    ]
    cats: dict[str, Category] = {}
    for name, slug, desc in CATEGORIES:
        cat = crud.create_category(
            session=session,
            category_in=CategoryCreate(name=name, slug=slug, description=desc),
        )
        cats[slug] = cat

    PRODUCTS = [
        ("Wireless Headphones", "electronics", "299.99", 50, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400", "Premium noise-cancelling wireless headphones with 30h battery"),
        ("Laptop Pro 15", "electronics", "1299.99", 20, "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400", "High-performance laptop with M3 chip and Retina display"),
        ("Smart Watch", "electronics", "199.99", 75, "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400", "Track fitness, notifications, and more"),
        ("Running Shoes", "sports", "89.99", 100, "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400", "Lightweight running shoes with superior cushioning"),
        ("Classic T-Shirt", "clothing", "29.99", 200, "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=400", "100% cotton premium quality t-shirt"),
        ("Denim Jacket", "clothing", "79.99", 60, "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400", "Vintage style denim jacket"),
        ("Clean Code Book", "books", "39.99", 150, "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400", "A handbook of agile software craftsmanship by Robert Martin"),
        ("The Pragmatic Programmer", "books", "44.99", 120, "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400", "Your journey to mastery"),
        ("Plant Pot Set", "home-garden", "24.99", 80, "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=400", "Set of 3 ceramic plant pots for indoor plants"),
        ("Yoga Mat", "sports", "34.99", 90, "https://images.unsplash.com/photo-1601925228186-0fc3d1cf52a4?w=400", "Non-slip premium yoga mat with carrying strap"),
        ("Mechanical Keyboard", "electronics", "149.99", 40, "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=400", "RGB mechanical keyboard with Cherry MX switches"),
        ("Coffee Table", "home-garden", "199.99", 15, "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400", "Modern minimalist coffee table in walnut finish"),
    ]

    for name, cat_slug, price, stock, img, desc in PRODUCTS:
        cat = cats.get(cat_slug)
        crud.create_product(
            session=session,
            product_in=ProductCreate(
                name=name,
                description=desc,
                price=Decimal(price),
                stock=stock,
                image_url=img,
                category_id=cat.id if cat else None,
            ),
        )
