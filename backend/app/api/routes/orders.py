import uuid
from typing import Any

from fastapi import APIRouter, HTTPException
from sqlmodel import col, func, select

from app.api.deps import CurrentUser, SessionDep
from app.crud import create_order_from_cart, get_or_create_cart
from app.models import (
    Message,
    Order,
    OrderCreate,
    OrderPublic,
    OrdersPublic,
    OrderStatus,
    OrderStatusUpdate,
)

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("/", response_model=OrderPublic)
def place_order(
    *, session: SessionDep, current_user: CurrentUser, order_in: OrderCreate
) -> Any:
    cart = get_or_create_cart(session=session, user_id=current_user.id)
    try:
        order = create_order_from_cart(
            session=session,
            cart=cart,
            order_in=order_in,
            user_id=current_user.id,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return order


@router.get("/", response_model=OrdersPublic)
def list_orders(
    session: SessionDep,
    current_user: CurrentUser,
    skip: int = 0,
    limit: int = 20,
) -> Any:
    if current_user.is_superuser:
        count = session.exec(select(func.count()).select_from(Order)).one()
        orders = session.exec(
            select(Order).order_by(col(Order.created_at).desc()).offset(skip).limit(limit)
        ).all()
    else:
        count = session.exec(
            select(func.count()).select_from(Order).where(Order.user_id == current_user.id)
        ).one()
        orders = session.exec(
            select(Order)
            .where(Order.user_id == current_user.id)
            .order_by(col(Order.created_at).desc())
            .offset(skip)
            .limit(limit)
        ).all()
    return OrdersPublic(data=list(orders), count=count)


@router.get("/{order_id}", response_model=OrderPublic)
def get_order(
    session: SessionDep, current_user: CurrentUser, order_id: uuid.UUID
) -> Any:
    order = session.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if not current_user.is_superuser and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    return order


@router.put("/{order_id}/status", response_model=OrderPublic)
def update_order_status(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    order_id: uuid.UUID,
    status_in: OrderStatusUpdate,
) -> Any:
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    order = session.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = status_in.status
    session.add(order)
    session.commit()
    session.refresh(order)
    return order


@router.delete("/{order_id}", response_model=Message)
def cancel_order(
    *, session: SessionDep, current_user: CurrentUser, order_id: uuid.UUID
) -> Any:
    order = session.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if not current_user.is_superuser and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    if order.status not in (OrderStatus.pending, OrderStatus.processing):
        raise HTTPException(status_code=400, detail="Cannot cancel order in current status")
    order.status = OrderStatus.cancelled
    session.add(order)
    session.commit()
    return Message(message="Order cancelled")
