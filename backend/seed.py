"""Idempotent seed script for SevaSaathi test & demo accounts.
Can be executed with: cd /app/backend && python seed.py
"""
import asyncio
from datetime import datetime, timezone
from bson import ObjectId

from lib.db import db, ensure_indexes
from lib.security import hash_password

async def seed():
    await ensure_indexes()
    now = datetime.now(timezone.utc)

    # 1. Admin account
    admin_email = "admin@sevasaathi.test"
    admin_user = await db.users.find_one({"email": admin_email})
    if not admin_user:
        await db.users.insert_one({
            "name": "Admin User",
            "email": admin_email,
            "phone": "+919999900000",
            "passwordHash": hash_password("AdminPass123"),
            "role": "admin",
            "authProviders": ["password"],
            "isActive": True,
            "createdAt": now,
            "updatedAt": now,
        })
        print(f"Created admin: {admin_email}")
    else:
        await db.users.update_one(
            {"_id": admin_user["_id"]},
            {"$set": {"passwordHash": hash_password("AdminPass123"), "isActive": True, "role": "admin"}}
        )
        print(f"Updated admin password: {admin_email}")

    # 2. Customer accounts
    customers = [
        {"name": "Customer One", "email": "customer1@test.com", "phone": "+919900112233", "area": "Kalyan West"},
        {"name": "Priya Sharma", "email": "priya.sharma@example.com", "phone": "+919900112234", "area": "Kalyan West"},
    ]
    for c in customers:
        user = await db.users.find_one({"email": c["email"]})
        if not user:
            await db.users.insert_one({
                "name": c["name"],
                "email": c["email"],
                "phone": c["phone"],
                "passwordHash": hash_password("CustPass123"),
                "role": "customer",
                "authProviders": ["password"],
                "location": {"area": c["area"]},
                "isActive": True,
                "createdAt": now,
                "updatedAt": now,
            })
            print(f"Created customer: {c['email']}")
        else:
            await db.users.update_one(
                {"_id": user["_id"]},
                {"$set": {"passwordHash": hash_password("CustPass123"), "isActive": True, "role": "customer"}}
            )

    # 3. Test Worker for Pytest test_tscheck suite:
    # Uses email "worker1@test.com" and phone "+919876543210" in Kalyan East
    worker1_email = "worker1@test.com"
    worker1_phone = "+919876543210"

    worker1_user = await db.users.find_one({"email": worker1_email})
    if not worker1_user:
        res = await db.users.insert_one({
            "name": "Test Worker",
            "email": worker1_email,
            "phone": worker1_phone,
            "passwordHash": hash_password("WorkerPass123"),
            "role": "worker",
            "authProviders": ["password"],
            "location": {"area": "Kalyan East"},
            "isActive": True,
            "createdAt": now,
            "updatedAt": now,
        })
        worker1_user_id = res.inserted_id
        print(f"Created worker user: {worker1_email}")
    else:
        worker1_user_id = worker1_user["_id"]
        await db.users.update_one(
            {"_id": worker1_user_id},
            {"$set": {"phone": worker1_phone, "passwordHash": hash_password("WorkerPass123"), "isActive": True, "role": "worker"}}
        )

    # Upsert test worker profile for worker1_phone without hard deletion
    existing_prof = await db.workerprofiles.find_one({"phone": worker1_phone})
    if not existing_prof:
        await db.workerprofiles.insert_one({
            "user": worker1_user_id,
            "channel": "smartphone",
            "fullName": "Test Worker",
            "phone": worker1_phone,
            "skills": ["pipe fitting", "leak repair"],
            "serviceCategory": "plumbing",
            "experienceYears": 5,
            "location": {"area": "Kalyan East", "city": "Kalyan", "pincode": "421301"},
            "preferredLanguage": "Marathi",
            "availability": {"days": ["mon", "tue", "wed", "thu", "fri", "sat"], "shift": "full_day"},
            "ivrEnabled": False,
            "verificationStatus": "verified",
            "activationStatus": "active",
            "registeredBy": "admin",
            "isOnline": True,
            "verifiedAt": now,
            "createdAt": now,
            "updatedAt": now,
        })
        print(f"Created test workerprofile: {worker1_phone}")
    else:
        await db.workerprofiles.update_one(
            {"_id": existing_prof["_id"]},
            {"$set": {
                "user": worker1_user_id,
                "fullName": "Test Worker",
                "verificationStatus": "verified",
                "activationStatus": "active",
                "serviceCategory": "plumbing",
                "location": {"area": "Kalyan East", "city": "Kalyan", "pincode": "421301"},
                "isOnline": True,
                "channel": "smartphone",
                "verifiedAt": now,
            }}
        )
        print(f"Updated test workerprofile: {worker1_phone}")

    # Additional basic_phone worker for basic phone tests
    bp_phone = "+919900221009"
    bp_profile = await db.workerprofiles.find_one({"phone": bp_phone})
    if not bp_profile:
        await db.workerprofiles.insert_one({
            "user": None,
            "channel": "basic_phone",
            "fullName": "Vijay Pawar",
            "phone": bp_phone,
            "skills": ["furniture repair"],
            "serviceCategory": "carpentry",
            "experienceYears": 10,
            "location": {"area": "Kalyan West", "city": "Kalyan", "pincode": "421301"},
            "preferredLanguage": "Marathi",
            "availability": {"days": ["mon", "tue", "wed", "thu", "fri", "sat"], "shift": "full_day"},
            "ivrEnabled": True,
            "verificationStatus": "verified",
            "activationStatus": "active",
            "registeredBy": "admin",
            "isOnline": True,
            "verifiedAt": now,
            "createdAt": now,
            "updatedAt": now,
        })
        print(f"Created basic_phone worker profile: {bp_phone}")
    else:
        await db.workerprofiles.update_one(
            {"_id": bp_profile["_id"]},
            {"$set": {
                "channel": "basic_phone",
                "verificationStatus": "verified",
                "activationStatus": "active",
                "ivrEnabled": True,
                "isOnline": True,
            }}
        )

    # 4. Ensure at least one initial booking exists for Admin reports baseline
    booking = await db.bookings.find_one({})
    if not booking:
        cust = await db.users.find_one({"email": "customer1@test.com"})
        worker_prof = await db.workerprofiles.find_one({"phone": worker1_phone})
        if cust and worker_prof:
            await db.bookings.insert_one({
                "customer": cust["_id"],
                "worker": worker_prof["_id"],
                "serviceCategory": "plumbing",
                "area": "Kalyan East",
                "notes": "Initial plumbing check",
                "offeredPrice": 500,
                "status": "completed",
                "round": 1,
                "lastOfferBy": "customer",
                "negotiationHistory": [{"by": "customer", "price": 500, "note": "Initial plumbing check", "at": now}],
                "respondedAt": now,
                "completedAt": now,
                "createdAt": now,
                "updatedAt": now,
            })
            print("Seeded baseline completed booking for reports.")

    print("Seed complete!")

if __name__ == "__main__":
    asyncio.run(seed())
