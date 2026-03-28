import uuid
from typing import Any

from fastapi import APIRouter, HTTPException
from sqlmodel import select

from app.api.deps import CurrentUser, SessionDep
from app.crud import add_to_cart, clear_cart, get_or_create_cart, remove_from_cart
from app.models import CartItem, CartItemAdd, CartItemPublic, CartItemUpdate, CartPublic, Message

router = APIRouter(prefix="/cart", tags=["cart"])


@router.get("/", response_model=CartPublic)
def get_cart(session: SessionDep, current_user: CurrentUser) -> Any:
    cart = get_or_create_cart(session=session, user_id=current_user.id)
    items = session.exec(select(CartItem).where(CartItem.cart_id == cart.id)).all()
    return CartPublic(
        id=cart.id,
        items=[
            CartItemPublic(
                id=ci.id,
                quantity=ci.quantity,
                product_id=ci.product_id,
                product=ci.product,
            )
            for ci in items
        ],
    )


@router.post("/items", response_model=CartItemPublic)
def add_item(
    *, session: SessionDep, current_user: CurrentUser, item_in: CartItemAdd
) -> Any:
    from app.models import Product
    product = session.get(Product, item_in.product_id)
    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Product not found")
    if product.stock < item_in.quantity:
        raise HTTPException(status_code=400, detail="Not enough stock")
    cart = get_or_create_cart(session=session, user_id=current_user.id)
    ci = add_to_cart(session=session, cart=cart, item_in=item_in)
    return CartItemPublic(
        id=ci.id,
        quantity=ci.quantity,
        product_id=ci.product_id,
        product=ci.product,
    )


@router.put("/items/{item_id}", response_model=CartItemPublic)
def update_item(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    item_id: uuid.UUID,
    item_in: CartItemUpdate,
) -> Any:
    cart = get_or_create_cart(session=session, user_id=current_user.id)
    ci = session.exec(
        select(CartItem)
        .where(CartItem.id == item_id)
        .where(CartItem.cart_id == cart.id)
    ).first()
    if not ci:
        raise HTTPException(status_code=404, detail="Cart item not found")
    ci.quantity = item_in.quantity
    session.add(ci)
    session.commit()
    session.refresh(ci)
    return CartItemPublic(
        id=ci.id,
        quantity=ci.quantity,
        product_id=ci.product_id,
        product=ci.product,
    )


@router.delete("/items/{item_id}", response_model=Message)
def delete_item(
    *, session: SessionDep, current_user: CurrentUser, item_id: uuid.UUID
) -> Any:
    cart = get_or_create_cart(session=session, user_id=current_user.id)
    ci = session.exec(
        select(CartItem)
        .where(CartItem.id == item_id)
        .where(CartItem.cart_id == cart.id)
    ).first()
    if not ci:
        raise HTTPException(status_code=404, detail="Cart item not found")
    remove_from_cart(session=session, cart_item=ci)
    return Message(message="Item removed from cart")


@router.delete("/", response_model=Message)
def empty_cart(*, session: SessionDep, current_user: CurrentUser) -> Any:
    cart = get_or_create_cart(session=session, user_id=current_user.id)
    clear_cart(session=session, cart=cart)
    return Message(message="Cart cleared")
