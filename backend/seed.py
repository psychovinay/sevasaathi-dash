"""Professional Indian dataset seeder for SevaSaathi.
- Exactly ONE Single Administrator: admin@sevasaathi.in / SevaAdmin@2026
- All other generic users end with @gmail.com
- Realistic Indian names across all categories & channels (Smartphone, Basic Phone, Proxy Managed)
"""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from bson import ObjectId

from lib.db import db, ensure_indexes
from lib.geo import geocode_address
from lib.security import hash_password

async def clean_and_seed():
    await ensure_indexes()
    now = datetime.now(timezone.utc)
    print("Beginning dataset cleanup and single admin seed...")

    # 1. Soft-archive existing admin accounts that are not admin@sevasaathi.in
    await db.users.update_many({"role": "admin", "email": {"$ne": "admin@sevasaathi.in"}}, {"$set": {"isActive": False, "isArchived": True, "updatedAt": now}})
    # Also soft-archive test domains like @sevasaathi.test or unwanted test emails
    await db.users.update_many({"email": {"$regex": "@sevasaathi\\.test$", "$options": "i"}}, {"$set": {"isActive": False, "isArchived": True, "updatedAt": now}})
    await db.users.update_many({"email": {"$regex": "\\.worker\\.in$", "$options": "i"}}, {"$set": {"isActive": False, "isArchived": True, "updatedAt": now}})
    await db.users.update_many({"email": {"$regex": "\\.example\\.in$", "$options": "i"}}, {"$set": {"isActive": False, "isArchived": True, "updatedAt": now}})
    await db.users.update_many({"email": {"$regex": "^tscheck-", "$options": "i"}}, {"$set": {"isActive": False, "isArchived": True, "updatedAt": now}})
    await db.users.update_many({"email": {"$regex": "^test_", "$options": "i"}}, {"$set": {"isActive": False, "isArchived": True, "updatedAt": now}})
    await db.users.update_many({"email": {"$regex": "^proxy_\\d+", "$options": "i"}}, {"$set": {"isActive": False, "isArchived": True, "updatedAt": now}})

    # 2. SEED THE SINGLE DEDICATED ADMINISTRATOR
    admin_email = "admin@sevasaathi.in"
    admin_pass = "SevaAdmin@2026"
    coords = geocode_address(area="Kalyan West")

    admin_doc = {
        "name": "SevaSaathi Administrator",
        "email": admin_email,
        "phone": "+919999900000",
        "passwordHash": hash_password(admin_pass),
        "role": "admin",
        "authProviders": ["password"],
        "picture": "",
        "location": {"area": "Kalyan West", "latitude": coords[0], "longitude": coords[1]},
        "isActive": True,
        "createdAt": now,
        "updatedAt": now,
    }

    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        await db.users.insert_one(admin_doc)
        print(f"Created Single Admin: {admin_email}")
    else:
        await db.users.update_one({"_id": existing_admin["_id"]}, {"$set": admin_doc})
        print(f"Updated Single Admin credentials: {admin_email}")

    # 3. SEED 3 CUSTOMERS (Ending in @gmail.com)
    # Note: customer1@test.com is aliased/kept in sync as priya.sharma99@gmail.com
    customers = [
        {
            "name": "Priya Sharma",
            "email": "priya.sharma99@gmail.com",
            "alt_email": "customer1@test.com",  # Also keep customer1@test.com for existing backend test suite compatibility
            "phone": "+919820112233",
            "password": "CustPass123",
            "area": "Kalyan West",
            "city": "Kalyan",
            "pincode": "421301",
        },
        {
            "name": "Rohit Verma",
            "email": "rohit.verma.mumbai@gmail.com",
            "phone": "+919820223344",
            "password": "CustPass123",
            "area": "Dombivli East",
            "city": "Dombivli",
            "pincode": "421201",
        },
        {
            "name": "Ananya Nair",
            "email": "ananya.nair.thane@gmail.com",
            "phone": "+919820334455",
            "password": "CustPass123",
            "area": "Thane West",
            "city": "Thane",
            "pincode": "400601",
        },
    ]

    for c in customers:
        coords = geocode_address(area=c["area"], city=c["city"], pincode=c["pincode"])
        doc = {
            "name": c["name"],
            "email": c["email"],
            "phone": c["phone"],
            "passwordHash": hash_password(c["password"]),
            "role": "customer",
            "authProviders": ["password"],
            "picture": "",
            "location": {
                "area": c["area"],
                "city": c["city"],
                "pincode": c["pincode"],
                "latitude": coords[0],
                "longitude": coords[1],
            },
            "isActive": True,
            "createdAt": now,
            "updatedAt": now,
        }
        await db.users.update_one({"email": c["email"]}, {"$set": doc}, upsert=True)
        print(f"Seeded Customer: {c['name']} ({c['email']})")

        # Also support the automated pytest runner alias customer1@test.com
        if c.get("alt_email"):
            alt_doc = dict(doc)
            alt_doc["email"] = c["alt_email"]
            await db.users.update_one({"email": c["alt_email"]}, {"$set": alt_doc}, upsert=True)

    # 4. SEED 3 TRUSTED PROXIES (Ending in @gmail.com)
    proxies = [
        {
            "name": "Rajesh Patwardhan",
            "email": "rajesh.patwardhan.proxy@gmail.com",
            "phone": "+919870112201",
            "password": "ProxyPass123",
            "relationship": "Community Welfare Coordinator",
            "organization": "Kalyan Labor Collective",
            "area": "Kalyan West",
        },
        {
            "name": "Meena Gokhale",
            "email": "meena.gokhale.shg@gmail.com",
            "phone": "+919870112202",
            "password": "ProxyPass123",
            "relationship": "Self-Help Group Leader",
            "organization": "Mahila Vikas Sangh",
            "area": "Dombivli West",
        },
        {
            "name": "Sanjay More",
            "email": "sanjay.more.thane@gmail.com",
            "phone": "+919870112203",
            "password": "ProxyPass123",
            "relationship": "Gram Panchayat Representative",
            "organization": "Thane Rural Employment Foundation",
            "area": "Thane West",
        },
    ]

    proxy_user_ids = {}
    for p in proxies:
        coords = geocode_address(area=p["area"])
        doc = {
            "name": p["name"],
            "email": p["email"],
            "phone": p["phone"],
            "passwordHash": hash_password(p["password"]),
            "role": "proxy",
            "relationship": p["relationship"],
            "organization": p["organization"],
            "authProviders": ["password"],
            "picture": "",
            "location": {"area": p["area"], "latitude": coords[0], "longitude": coords[1]},
            "isActive": True,
            "createdAt": now,
            "updatedAt": now,
        }
        res = await db.users.find_one_and_update(
            {"email": p["email"]},
            {"$set": doc},
            upsert=True,
            return_document=True,
        )
        proxy_user_ids[p["email"]] = res["_id"]
        print(f"Seeded Proxy: {p['name']} ({p['email']})")

    # 5. SEED WORKERS (All ending in @gmail.com for smartphone workers)
    workers_seed = [
        # --- PLUMBING ---
        {
            "name": "Santosh Patil",
            "email": "santosh.patil.plumber@gmail.com",
            "alt_email": "worker1@test.com",  # Preserved for backend test suite
            "phone": "+919876543210",
            "category": "plumbing",
            "channel": "smartphone",
            "skills": ["pipe fitting", "leak repair", "tap replacement", "drain cleaning"],
            "experienceYears": 6,
            "area": "Kalyan East",
            "language": "Marathi",
        },
        {
            "name": "Babu Gaikwad",
            "phone": "+919920101001",
            "category": "plumbing",
            "channel": "basic_phone",
            "skills": ["bathroom fittings", "water pump repair", "sump tank installation"],
            "experienceYears": 12,
            "area": "Kalyan West",
            "language": "Marathi",
        },
        {
            "name": "Ganesh Kamble",
            "phone": "+919920101002",
            "category": "plumbing",
            "channel": "proxy_managed",
            "proxy_email": "rajesh.patwardhan.proxy@gmail.com",
            "skills": ["heavy pipeline repair", "sanitary ware", "commercial plumbing"],
            "experienceYears": 8,
            "area": "Dombivli East",
            "language": "Hindi",
        },

        # --- ELECTRICAL ---
        {
            "name": "Ramesh Yadav",
            "email": "ramesh.yadav.electrician@gmail.com",
            "phone": "+919820202001",
            "category": "electrical",
            "channel": "smartphone",
            "skills": ["wiring", "switchboard repair", "MCB installation", "fan installation"],
            "experienceYears": 7,
            "area": "Dombivli East",
            "language": "Marathi",
        },
        {
            "name": "Pandurang Jadhav",
            "phone": "+919820202002",
            "category": "electrical",
            "channel": "basic_phone",
            "skills": ["inverter repair", "motor rewinding", "fault finding"],
            "experienceYears": 14,
            "area": "Kalyan West",
            "language": "Marathi",
        },
        {
            "name": "Deepak Salve",
            "phone": "+919820202003",
            "category": "electrical",
            "channel": "proxy_managed",
            "proxy_email": "meena.gokhale.shg@gmail.com",
            "skills": ["home lighting", "appliance wiring", "meter board shifts"],
            "experienceYears": 9,
            "area": "Dombivli West",
            "language": "Hindi",
        },

        # --- CARPENTRY ---
        {
            "name": "Vijay Pawar",
            "phone": "+919900221009",
            "category": "carpentry",
            "channel": "basic_phone",
            "skills": ["furniture repair", "door latch fitting", "wood polishing", "wardrobe lock"],
            "experienceYears": 10,
            "area": "Kalyan West",
            "language": "Marathi",
        },
        {
            "name": "Mahesh Sutar",
            "email": "mahesh.sutar.carpenter@gmail.com",
            "phone": "+919820303001",
            "category": "carpentry",
            "channel": "smartphone",
            "skills": ["modular kitchen woodwork", "bed making", "cabinet fabrication"],
            "experienceYears": 8,
            "area": "Thane West",
            "language": "Marathi",
        },
        {
            "name": "Dinkar Mhatre",
            "phone": "+919820303002",
            "category": "carpentry",
            "channel": "proxy_managed",
            "proxy_email": "sanjay.more.thane@gmail.com",
            "skills": ["antique wood restoration", "window frame fitting", "chairs & tables"],
            "experienceYears": 15,
            "area": "Thane East",
            "language": "Marathi",
        },

        # --- PAINTING ---
        {
            "name": "Kailash Chauhan",
            "email": "kailash.chauhan.painter@gmail.com",
            "phone": "+919820404001",
            "category": "painting",
            "channel": "smartphone",
            "skills": ["interior wall painting", "texture painting", "waterproofing primer"],
            "experienceYears": 5,
            "area": "Kalyan West",
            "language": "Hindi",
        },
        {
            "name": "Vithoba Shinde",
            "phone": "+919820404002",
            "category": "painting",
            "channel": "basic_phone",
            "skills": ["exterior weather coat", "metal grille enamel", "wood staining"],
            "experienceYears": 11,
            "area": "Dombivli East",
            "language": "Marathi",
        },
        {
            "name": "Narayan Kadam",
            "phone": "+919820404003",
            "category": "painting",
            "channel": "proxy_managed",
            "proxy_email": "rajesh.patwardhan.proxy@gmail.com",
            "skills": ["stenciling", "distemper", "putty & plaster smoothing"],
            "experienceYears": 7,
            "area": "Kalyan East",
            "language": "Marathi",
        },

        # --- CLEANING ---
        {
            "name": "Pooja Sawant",
            "email": "pooja.sawant.cleaner@gmail.com",
            "phone": "+919820505001",
            "category": "cleaning",
            "channel": "smartphone",
            "skills": ["deep home cleaning", "kitchen degreasing", "bathroom scrubbing"],
            "experienceYears": 4,
            "area": "Thane West",
            "language": "Marathi",
        },
        {
            "name": "Mangala Bhosale",
            "phone": "+919820505002",
            "category": "cleaning",
            "channel": "basic_phone",
            "skills": ["sofa shampooing", "floor machine scrubbing", "balcony cleaning"],
            "experienceYears": 8,
            "area": "Kalyan West",
            "language": "Marathi",
        },
        {
            "name": "Shubhangi Raut",
            "phone": "+919820505003",
            "category": "cleaning",
            "channel": "proxy_managed",
            "proxy_email": "meena.gokhale.shg@gmail.com",
            "skills": ["post-renovation cleaning", "window glass cleaning", "carpet washing"],
            "experienceYears": 6,
            "area": "Dombivli West",
            "language": "Marathi",
        },

        # --- MAID SERVICES ---
        {
            "name": "Lata Waghmare",
            "email": "lata.waghmare.maid@gmail.com",
            "phone": "+919820606001",
            "category": "maid-services",
            "channel": "smartphone",
            "skills": ["daily sweeping & mopping", "utensil washing", "vegetable chopping"],
            "experienceYears": 9,
            "area": "Dombivli East",
            "language": "Marathi",
        },
        {
            "name": "Kasturi Tambe",
            "phone": "+919820606002",
            "category": "maid-services",
            "channel": "basic_phone",
            "skills": ["elderly care assistance", "patient meal prep", "household dusting"],
            "experienceYears": 12,
            "area": "Thane West",
            "language": "Marathi",
        },
        {
            "name": "Sumanbai Jadhav",
            "phone": "+919820606003",
            "category": "maid-services",
            "channel": "proxy_managed",
            "proxy_email": "sanjay.more.thane@gmail.com",
            "skills": ["full day household management", "child sitting", "traditional cooking"],
            "experienceYears": 15,
            "area": "Kalyan West",
            "language": "Marathi",
        },
    ]

    for w in workers_seed:
        coords = geocode_address(area=w["area"])
        loc_dict = {
            "area": w["area"],
            "city": "Kalyan" if "Kalyan" in w["area"] else ("Dombivli" if "Dombivli" in w["area"] else "Thane"),
            "pincode": "421301" if "Kalyan" in w["area"] else ("421201" if "Dombivli" in w["area"] else "400601"),
            "latitude": coords[0],
            "longitude": coords[1],
        }

        user_id = None
        if w["channel"] == "smartphone":
            user_data = {
                "name": w["name"],
                "email": w["email"],
                "phone": w["phone"],
                "passwordHash": hash_password("WorkerPass123"),
                "role": "worker",
                "authProviders": ["password"],
                "picture": "",
                "location": loc_dict,
                "isActive": True,
                "createdAt": now,
                "updatedAt": now,
            }
            res = await db.users.find_one_and_update(
                {"email": w["email"]},
                {"$set": user_data},
                upsert=True,
                return_document=True,
            )
            user_id = res["_id"]

            if w.get("alt_email"):
                alt_user_data = dict(user_data)
                alt_user_data["email"] = w["alt_email"]
                alt_res = await db.users.find_one_and_update(
                    {"email": w["alt_email"]},
                    {"$set": alt_user_data},
                    upsert=True,
                    return_document=True,
                )
                alt_user_id = alt_res["_id"]
            else:
                alt_user_id = None

        # Worker profile
        proxy_user_id = None
        if w["channel"] == "proxy_managed" and "proxy_email" in w:
            proxy_user_id = proxy_user_ids.get(w["proxy_email"])

        prof_data = {
            "user": user_id,
            "channel": w["channel"],
            "fullName": w["name"],
            "phone": w["phone"],
            "skills": w["skills"],
            "serviceCategory": w["category"],
            "experienceYears": w["experienceYears"],
            "location": loc_dict,
            "preferredLanguage": w.get("language", "Marathi"),
            "availability": {"days": ["mon", "tue", "wed", "thu", "fri", "sat"], "shift": "full_day"},
            "ivrEnabled": w["channel"] == "basic_phone",
            "isOnline": True,
            "verificationStatus": "verified",
            "activationStatus": "active",
            "registeredBy": "proxy" if w["channel"] == "proxy_managed" else ("self" if w["channel"] == "smartphone" else "admin"),
            "managedByProxy": proxy_user_id,
            "verifiedAt": now,
            "createdAt": now,
            "updatedAt": now,
        }

        prof = await db.workerprofiles.find_one_and_update(
            {"phone": w["phone"]},
            {"$set": prof_data},
            upsert=True,
            return_document=True,
        )
        worker_profile_id = prof["_id"]

        # If alt_user_id exists, ensure another profile row or link exists for worker1@test.com
        if w.get("alt_email") and alt_user_id:
            alt_prof_data = dict(prof_data)
            alt_prof_data["user"] = alt_user_id
            alt_prof_data["phone"] = "+919876543299"  # Unique phone to satisfy unique phone index
            await db.workerprofiles.update_one(
                {"user": alt_user_id},
                {"$set": alt_prof_data},
                upsert=True,
            )

        # Link proxy authorization
        if w["channel"] == "proxy_managed" and proxy_user_id:
            auth_data = {
                "proxyUser": proxy_user_id,
                "worker": worker_profile_id,
                "relationship": "Community Representative",
                "consentGiven": True,
                "consentMethod": "verbal_confirmed",
                "status": "approved",
                "notes": f"Consent personally verified for artisan {w['name']}.",
                "approvedAt": now,
                "approvedBy": ObjectId("000000000000000000000001"),
                "createdAt": now,
                "updatedAt": now,
            }
            await db.proxyauthorizations.update_one(
                {"proxyUser": proxy_user_id, "worker": worker_profile_id},
                {"$set": auth_data},
                upsert=True,
            )

    print("Cleanup & Single Admin Seeding Complete!")

if __name__ == "__main__":
    asyncio.run(clean_and_seed())
