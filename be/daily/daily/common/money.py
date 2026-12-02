from __future__ import annotations

from decimal import Decimal
from decimal import InvalidOperation
from decimal import ROUND_HALF_UP

TWOPLACES = Decimal("0.01")
ZERO = Decimal("0.00")


def quantize_money(value: Decimal | str | int | float) -> Decimal:
    """Return a Decimal quantized to 2 places. Rejects float inputs."""
    if isinstance(value, float):
        msg = "Floating-point money values are not allowed."
        raise TypeError(msg)
    try:
        amount = value if isinstance(value, Decimal) else Decimal(str(value))
    except (InvalidOperation, ValueError) as exc:
        msg = "Invalid monetary amount."
        raise ValueError(msg) from exc
    return amount.quantize(TWOPLACES, rounding=ROUND_HALF_UP)


def money_to_str(value: Decimal | None) -> str:
    if value is None:
        return "0.00"
    return str(quantize_money(value))


def ensure_positive_amount(value: Decimal | str | int) -> Decimal:
    amount = quantize_money(value)
    if amount <= ZERO:
        msg = "Amount must be greater than zero."
        raise ValueError(msg)
    return amount
