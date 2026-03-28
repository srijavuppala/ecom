import uuid
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, HTTPException
from sqlmodel import select

from app.api.deps import CurrentUser, SessionDep
from app.crud import create_category, create_product, get_categories, get_products, update_product
from app.models import (
    CategoriesPublic,
    Category,
    CategoryCreate,
    CategoryPublic,
    Message,
    Product,
    ProductCreate,
    ProductPublic,
    ProductsPublic,
    ProductUpdate,
    Review,
    ReviewCreate,
    ReviewPublic,
    ReviewsPublic,
)

router = APIRouter(prefix="/products", tags=["products"])


# ─── Categories ──────────────────────────────────────────────────────────────

@router.get("/categories", response_model=CategoriesPublic)
def list_categories(session: SessionDep) -> Any:
    cats = get_categories(session=session)
    return CategoriesPublic(data=cats, count=len(cats))


@router.post("/categories", response_model=CategoryPublic)
def add_category(
    *, session: SessionDep, current_user: CurrentUser, cat_in: CategoryCreate
) -> Any:
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    return create_category(session=session, category_in=cat_in)


# ─── Products ────────────────────────────────────────────────────────────────

@router.get("/", response_model=ProductsPublic)
def list_products(
    session: SessionDep,
    skip: int = 0,
    limit: int = 20,
    search: str | None = None,
    category_id: uuid.UUID | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
) -> Any:
    products, count = get_products(
        session=session,
        skip=skip,
        limit=limit,
        search=search,
        category_id=category_id,
        min_price=min_price,
        max_price=max_price,
    )
    return ProductsPublic(data=products, count=count)


@router.get("/{product_id}", response_model=ProductPublic)
def get_product(session: SessionDep, product_id: uuid.UUID) -> Any:
    product = session.get(Product, product_id)
    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("/", response_model=ProductPublic)
def add_product(
    *, session: SessionDep, current_user: CurrentUser, product_in: ProductCreate
) -> Any:
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    return create_product(session=session, product_in=product_in)


@router.put("/{product_id}", response_model=ProductPublic)
def edit_product(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    product_id: uuid.UUID,
    product_in: ProductUpdate,
) -> Any:
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return update_product(session=session, db_product=product, product_in=product_in)


@router.delete("/{product_id}", response_model=Message)
def remove_product(
    *, session: SessionDep, current_user: CurrentUser, product_id: uuid.UUID
) -> Any:
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    session.delete(product)
    session.commit()
    return Message(message="Product deleted successfully")


# ─── Reviews ─────────────────────────────────────────────────────────────────

@router.get("/{product_id}/reviews", response_model=ReviewsPublic)
def list_reviews(session: SessionDep, product_id: uuid.UUID) -> Any:
    reviews = session.exec(
        select(Review).where(Review.product_id == product_id)
    ).all()
    return ReviewsPublic(data=list(reviews), count=len(reviews))


@router.post("/{product_id}/reviews", response_model=ReviewPublic)
def add_review(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    product_id: uuid.UUID,
    review_in: ReviewCreate,
) -> Any:
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    # One review per user per product
    existing = session.exec(
        select(Review)
        .where(Review.product_id == product_id)
        .where(Review.user_id == current_user.id)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already reviewed this product")
    from app.crud import create_review
    return create_review(
        session=session,
        review_in=ReviewCreate(
            product_id=product_id,
            rating=review_in.rating,
            comment=review_in.comment,
        ),
        user_id=current_user.id,
    )
