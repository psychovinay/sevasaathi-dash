"""Admin request bodies — mirrors adminCreateWorkerSchema / workerStatusSchema /
customerStatusSchema / listQuerySchema from backend/src/validators/schemas.js.
"""
from __future__ import annotations

from typing import Literal, Optional, Union

from pydantic import BaseModel, Field, field_validator

from models.auth_models import WorkerProfileFields
from models.constants import normalize_email


class AdminCreateWorkerBasicPhone(WorkerProfileFields):
    channel: Literal["basic_phone"]
    fullName: str = Field(min_length=2, max_length=120)
    verificationStatus: Literal["pending", "verified", "rejected"] = "verified"
    activationStatus: Literal["active", "inactive"] = "active"

    @field_validator("fullName")
    @classmethod
    def _trim(cls, v: str) -> str:
        return v.strip()


class AdminCreateWorkerSmartphone(WorkerProfileFields):
    channel: Literal["smartphone"]
    fullName: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=8, max_length=128)
    verificationStatus: Literal["pending", "verified", "rejected"] = "verified"
    activationStatus: Literal["active", "inactive"] = "active"

    @field_validator("fullName")
    @classmethod
    def _trim(cls, v: str) -> str:
        return v.strip()

    @field_validator("email")
    @classmethod
    def _norm_email(cls, v: str) -> str:
        return normalize_email(v)


AdminCreateWorkerInput = Union[AdminCreateWorkerBasicPhone, AdminCreateWorkerSmartphone]


class WorkerStatusInput(BaseModel):
    verificationStatus: Optional[Literal["pending", "verified", "rejected"]] = None
    activationStatus: Optional[Literal["active", "inactive"]] = None

    @field_validator("activationStatus")
    @classmethod
    def _needs_one(cls, v, info):
        return v


class CustomerStatusInput(BaseModel):
    isActive: bool


class ProxyApprovalInput(BaseModel):
    action: Literal["approve", "reject"]
    notes: Optional[str] = ""
