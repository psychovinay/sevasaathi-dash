"""Booking / chat / rating request bodies — mirrors the remaining zod schemas."""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator


class CreateBookingInput(BaseModel):
    workerId: str = Field(min_length=1)
    serviceCategory: str = Field(min_length=1)
    area: str = Field(min_length=2)
    notes: str = ""
    offeredPrice: Optional[float] = Field(default=None, ge=0, le=1_000_000)
    scheduledDate: Optional[str] = None

    @field_validator("serviceCategory")
    @classmethod
    def _lower(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("area")
    @classmethod
    def _trim_area(cls, v: str) -> str:
        return v.strip()

    @field_validator("notes")
    @classmethod
    def _trim_notes(cls, v: str) -> str:
        return (v or "").strip()[:500]


class BookingWorkerStatusInput(BaseModel):
    status: Literal["accepted", "rejected", "completed"]


class CounterOfferInput(BaseModel):
    price: float = Field(ge=0, le=1_000_000)
    note: str = ""

    @field_validator("note")
    @classmethod
    def _trim(cls, v: str) -> str:
        return (v or "").strip()[:300]


class RespondToCounterInput(BaseModel):
    action: Literal["accept", "reject", "counter"]
    price: Optional[float] = Field(default=None, ge=0, le=1_000_000)
    note: str = ""

    @field_validator("note")
    @classmethod
    def _trim(cls, v: str) -> str:
        return (v or "").strip()[:300]


class SendMessageInput(BaseModel):
    text: str = Field(min_length=1, max_length=1000)

    @field_validator("text")
    @classmethod
    def _trim(cls, v: str) -> str:
        return v.strip()


class RateBookingInput(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = ""

    @field_validator("comment")
    @classmethod
    def _trim(cls, v: str) -> str:
        return (v or "").strip()[:300]


class ListQueryParams(BaseModel):
    search: str = ""
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=20, ge=1, le=100)
