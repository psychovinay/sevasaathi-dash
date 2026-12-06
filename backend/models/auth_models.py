"""Request body models — the Python equivalent of backend/src/validators/schemas.js.
Each mirrors a zod schema 1:1 (same normalisation + the same validation errors become a 422
with field-level details, via the RequestValidationError handler in server.py).
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

from models.constants import normalize_email, normalize_phone, normalize_pincode


class LocationFields(BaseModel):
    area: str = Field(min_length=2, max_length=200)
    city: str = ""
    pincode: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    @field_validator("area")
    @classmethod
    def _trim_area(cls, v: str) -> str:
        return v.strip()

    @field_validator("city")
    @classmethod
    def _trim_city(cls, v: str) -> str:
        return (v or "").strip()[:80]

    @field_validator("pincode")
    @classmethod
    def _norm_pincode(cls, v: str) -> str:
        return normalize_pincode(v)


class RegisterProxyInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=8, max_length=128)
    phone: str
    relationship: str = Field(default="Community Representative", max_length=100)
    organization: Optional[str] = Field(default="", max_length=120)
    area: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    @field_validator("name")
    @classmethod
    def _trim_name(cls, v: str) -> str:
        return v.strip()

    @field_validator("email")
    @classmethod
    def _norm_email(cls, v: str) -> str:
        return normalize_email(v)

    @field_validator("phone")
    @classmethod
    def _norm_phone(cls, v: str) -> str:
        return normalize_phone(v)


class RequestWorkerRepresentationInput(BaseModel):
    workerPhone: str
    workerName: str = Field(min_length=2, max_length=120)
    serviceCategory: str = Field(min_length=1)
    skills: list[str] = []
    experienceYears: int = Field(ge=0, le=60)
    preferredLanguage: Literal["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali"] = "Marathi"
    area: str = Field(min_length=2, max_length=200)
    city: str = ""
    pincode: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    consentGiven: bool = True
    consentMethod: Literal["verbal_confirmed", "written_form", "phone_verified"] = "verbal_confirmed"
    notes: Optional[str] = ""

    @field_validator("workerPhone")
    @classmethod
    def _norm_phone(cls, v: str) -> str:
        return normalize_phone(v)

    @field_validator("serviceCategory")
    @classmethod
    def _lower_category(cls, v: str) -> str:
        return v.strip().lower()


class AvailabilityFields(BaseModel):
    days: list[Literal["mon", "tue", "wed", "thu", "fri", "sat", "sun"]] = Field(min_length=1)
    shift: Literal["morning", "afternoon", "evening", "full_day", "flexible"]


class WorkerProfileFields(BaseModel):
    phone: str
    skills: list[str] = []
    serviceCategory: str = Field(min_length=1)
    experienceYears: int = Field(ge=0, le=60)
    location: LocationFields
    preferredLanguage: Literal["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali"]
    availability: AvailabilityFields

    @field_validator("phone")
    @classmethod
    def _norm_phone(cls, v: str) -> str:
        return normalize_phone(v)

    @field_validator("serviceCategory")
    @classmethod
    def _lower_category(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("skills")
    @classmethod
    def _clean_skills(cls, v: list[str]) -> list[str]:
        return [s.strip() for s in (v or []) if s.strip()][:15]


class RegisterCustomerInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=8, max_length=128)
    phone: Optional[str] = None
    area: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    @field_validator("name")
    @classmethod
    def _trim_name(cls, v: str) -> str:
        return v.strip()

    @field_validator("email")
    @classmethod
    def _norm_email(cls, v: str) -> str:
        return normalize_email(v)

    @field_validator("phone")
    @classmethod
    def _norm_phone(cls, v):
        return normalize_phone(v) if v else v

    @field_validator("area")
    @classmethod
    def _trim_area(cls, v: str) -> str:
        return (v or "").strip()[:80]


class RegisterWorkerInput(WorkerProfileFields):
    name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def _trim_name(cls, v: str) -> str:
        return v.strip()

    @field_validator("email")
    @classmethod
    def _norm_email(cls, v: str) -> str:
        return normalize_email(v)


class LoginInput(BaseModel):
    email: str
    password: str = Field(min_length=1)

    @field_validator("email")
    @classmethod
    def _norm_email(cls, v: str) -> str:
        return normalize_email(v)


class GoogleSessionInput(BaseModel):
    session_id: str = Field(min_length=1)
    role: Literal["customer", "worker"] = "customer"


class UpdateMeInput(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = None
    area: Optional[str] = Field(default=None, max_length=80)
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    @field_validator("phone")
    @classmethod
    def _norm_phone(cls, v):
        return normalize_phone(v) if v else v


class ChangePasswordInput(BaseModel):
    currentPassword: str = Field(min_length=1)
    newPassword: str = Field(min_length=8, max_length=128)


class CompleteWorkerProfileInput(WorkerProfileFields):
    pass


class UpdateWorkerProfileInput(BaseModel):
    fullName: Optional[str] = Field(default=None, min_length=2, max_length=120)
    skills: Optional[list[str]] = None
    experienceYears: Optional[int] = Field(default=None, ge=0, le=60)
    location: Optional[LocationFields] = None
    preferredLanguage: Optional[Literal["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali"]] = None
    availability: Optional[AvailabilityFields] = None

    @field_validator("skills")
    @classmethod
    def _clean_skills(cls, v):
        if v is None:
            return v
        return [s.strip() for s in v if s.strip()][:15]


class UpdateAvailabilityInput(BaseModel):
    isOnline: bool
