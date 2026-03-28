import uuid
from decimal import Decimal
from typing import Any

from sqlmodel import Session, col, func, select

from app.core.security import get_password_hash, verify_password
from app.models import (
    Cart,
    CartItem,
    CartItemAdd,
    Category,
    CategoryCreate,
    Item,
    ItemCreate,
    Order,
    OrderCreate,
    OrderItem,
    OrderStatus,
    Product,
    ProductCreate,
    ProductUpdate,
    Review,
    ReviewCreate,
    User,
    UserCreate,
    UserUpdate,
)


# ─── User ────────────────────────────────────────────────────────────────────

def create_user(*, session: Session, user_create: UserCreate) -> User:
    db_obj = User.model_validate(
        user_create, update={"hashed_password": get_password_hash(user_create.password)}
    )
    session.add(db_obj)
    session.commit()
    session.refresh(db_obj)
    return db_obj


def update_user(*, session: Session, db_user: User, user_in: UserUpdate) -> Any:
    user_data = user_in.model_dump(exclude_unset=True)
    extra_data = {}
    if "password" in user_data:
        password = user_data["password"]
        hashed_password = get_password_hash(password)
        extra_data["hashed_password"] = hashed_password
    db_user.sqlmodel_update(user_data, update=extra_data)
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user


def get_user_by_email(*, session: Session, email: str) -> User | None:
    statement = select(User).where(User.email == email)
    session_user = session.exec(statement).first()
    return session_user


DUMMY_HASH = "$argon2id$v=19$m=65536,t=3,p=4$MjQyZWE1MzBjYjJlZTI0Yw$YTU4NGM5ZTZmYjE2NzZlZjY0ZWY3ZGRkY2U2OWFjNjk"


def authenticate(*, session: Session, email: str, password: str) -> User | None:
    db_user = get_user_by_email(session=session, email=email)
    if not db_user:
        verify_password(password, DUMMY_HASH)
        return None
    verified, updated_password_hash = verify_password(password, db_user.hashed_password)
    if not verified:
        return None
    if updated_password_hash:
        db_user.hashed_password = updated_password_hash
        session.add(db_user)
        session.commit()
        session.refresh(db_user)
    return db_user


# ─── Category ────────────────────────────────────────────────────────────────

def create_category(*, session: Session, category_in: CategoryCreate) -> Category:
    db_obj = Category.model_validate(category_in)
    session.add(db_obj)
    session.commit()
    session.refresh(db_obj)
    return db_obj


def get_categories(*, session: Session) -> list[Category]:
    return list(session.exec(select(Category).order_by(Category.name)).all())


# ─── Product ─────────────────────────────────────────────────────────────────

def create_product(*, session: Session, product_in: ProductCreate) -> Product:
    db_obj = Product.model_validate(product_in)
    session.add(db_obj)
    session.commit()
    session.refresh(db_obj)
    return db_obj


def get_products(
    *,
    session: Session,
    skip: int = 0,
    limit: int = 20,
    search: str | None = None,
    category_id: uuid.UUID | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
) -> tuple[list[Product], int]:
    query = select(Product).where(Product.is_active == True)  # noqa: E712

    if search:
        query = query.where(col(Product.name).ilike(f"%{search}%"))
    if category_id:
        query = query.where(Product.category_id == category_id)
    if min_price is not None:
        query = query.where(Product.price >= min_price)
    if max_price is not None:
        query = query.where(Product.price <= max_price)

    count_query = select(func.count()).select_from(query.subquery())
    count = session.exec(count_query).one()

    products = session.exec(
        query.order_by(col(Product.created_at).desc()).offset(skip).limit(limit)
    ).all()

    return list(products), count


def update_product(
    *, session: Session, db_product: Product, product_in: ProductUpdate
) -> Product:
    update_dict = product_in.model_dump(exclude_unset=True)
    db_product.sqlmodel_update(update_dict)
    session.add(db_product)
    session.commit()
    session.refresh(db_product)
    return db_product


# ─── Review ──────────────────────────────────────────────────────────────────

def create_review(
    *, session: Session, review_in: ReviewCreate, user_id: uuid.UUID
) -> Review:
    db_obj = Review.model_validate(review_in, update={"user_id": user_id})
    session.add(db_obj)
    session.commit()

    # Recalculate product rating
    product = session.get(Product, review_in.product_id)
    if product:
        reviews = session.exec(
            select(Review).where(Review.product_id == product.id)
        ).all()
        product.num_reviews = len(reviews)
        product.rating = sum(r.rating for r in reviews) / len(reviews) if reviews else 0.0
        session.add(product)
        session.commit()
        session.refresh(db_obj)

    return db_obj


# ─── Cart ────────────────────────────────────────────────────────────────────

def get_or_create_cart(*, session: Session, user_id: uuid.UUID) -> Cart:
    cart = session.exec(select(Cart).where(Cart.user_id == user_id)).first()
    if not cart:
        cart = Cart(user_id=user_id)
        session.add(cart)
        session.commit()
        session.refresh(cart)
    return cart


def add_to_cart(
    *, session: Session, cart: Cart, item_in: CartItemAdd
) -> CartItem:
    existing = session.exec(
        select(CartItem)
        .where(CartItem.cart_id == cart.id)
        .where(CartItem.product_id == item_in.product_id)
    ).first()

    if existing:
        existing.quantity += item_in.quantity
        session.add(existing)
        session.commit()
        session.refresh(existing)
        return existing

    cart_item = CartItem(
        cart_id=cart.id,
        product_id=item_in.product_id,
        quantity=item_in.quantity,
    )
    session.add(cart_item)
    session.commit()
    session.refresh(cart_item)
    return cart_item


def remove_from_cart(*, session: Session, cart_item: CartItem) -> None:
    session.delete(cart_item)
    session.commit()


def clear_cart(*, session: Session, cart: Cart) -> None:
    for item in cart.items:
        session.delete(item)
    session.commit()


# ─── Order ───────────────────────────────────────────────────────────────────

def create_order_from_cart(
    *, session: Session, cart: Cart, order_in: OrderCreate, user_id: uuid.UUID
) -> Order:
    # Load cart items with products
    cart_items = session.exec(
        select(CartItem).where(CartItem.cart_id == cart.id)
    ).all()

    if not cart_items:
        raise ValueError("Cart is empty")

    total = Decimal("0.00")
    order_items = []

    for ci in cart_items:
        product = session.get(Product, ci.product_id)
        if not product or not product.is_active:
            continue
        if product.stock < ci.quantity:
            raise ValueError(f"Insufficient stock for {product.name}")
        line_total = product.price * ci.quantity
        total += line_total
        order_items.append(
            OrderItem(
                product_id=product.id,
                quantity=ci.quantity,
                price=product.price,
            )
        )
        product.stock -= ci.quantity
        session.add(product)

    order = Order(
        user_id=user_id,
        shipping_address=order_in.shipping_address,
        payment_method=order_in.payment_method,
        total_price=total,
        status=OrderStatus.processing,
    )
    session.add(order)
    session.flush()  # get order.id

    for oi in order_items:
        oi.order_id = order.id
        session.add(oi)

    session.commit()
    session.refresh(order)

    # Clear cart
    clear_cart(session=session, cart=cart)

    return order


def create_item(*, session: Session, item_in: ItemCreate, owner_id: uuid.UUID) -> Item:
    db_item = Item.model_validate(item_in, update={"owner_id": owner_id})
    session.add(db_item)
    session.commit()
    session.refresh(db_item)
    return db_item
