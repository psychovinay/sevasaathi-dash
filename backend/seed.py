"""Professional Indian dataset seeder for SevaSaathi.
Cleans up temporary 'tscheck-' and test-generated records (preserving core test accounts),
and seeds realistic Indian users across all roles:
- 3 Dedicated Administrators
- 3 Verified Customers across Kalyan, Dombivli, Thane
- 3 Dedicated Proxies (Community Leaders/Representatives)
- 18+ Mixed Workers across all 6 service categories:
  (plumbing, electrical, carpentry, painting, cleaning, maid-services)
  with a realistic mix of channels: Smartphone, Basic Phone (IVR), and Proxy-Managed.
  All workers have accurate coordinates for the 25 KM radius discovery.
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
    print("Beginning professional dataset cleanup and seed...")

    # 1. Soft-deactivate transient test users with tscheck- or random test emails
    test_email_patterns = [
        {"email": {"$regex": "^tscheck-", "$options": "i"}},
        {"email": {"$regex": "^test_", "$options": "i"}},
        {"email": {"$regex": "^proxy_\\d+", "$options": "i"}},
    ]
    for pattern in test_email_patterns:
        await db.users.update_many(pattern, {"$set": {"isActive": False, "isArchived": True, "updatedAt": now}})
    print("Archived and deactivated transient automated test accounts.")

    # 2. SEED 3 ADMINISTRATORS
    admins = [
        {
            "name": "Aarav Deshmukh",
            "email": "admin@sevasaathi.test",  # Preserved for tests & primary admin
            "phone": "+919999900000",
            "password": "AdminPass123",
            "area": "Kalyan West",
        },
        {
            "name": "Sunita Kulkarni",
            "email": "sunita.kulkarni@sevasaathi.in",
            "phone": "+919999900001",
            "password": "AdminPass123",
            "area": "Thane West",
        },
        {
            "name": "Vikramaditya Joshi",
            "email": "vikram.joshi@sevasaathi.in",
            "phone": "+919999900002",
            "password": "AdminPass123",
            "area": "Dombivli East",
        },
    ]

    for a in admins:
        coords = geocode_address(area=a["area"])
        user = await db.users.find_one({"email": a["email"]})
        doc = {
            "name": a["name"],
            "email": a["email"],
            "phone": a["phone"],
            "passwordHash": hash_password(a["password"]),
            "role": "admin",
            "authProviders": ["password"],
            "picture": "",
            "location": {"area": a["area"], "latitude": coords[0], "longitude": coords[1]},
            "isActive": True,
            "createdAt": now,
            "updatedAt": now,
        }
        if not user:
            await db.users.insert_one(doc)
            print(f"Created Admin: {a['name']} ({a['email']})")
        else:
            await db.users.update_one({"_id": user["_id"]}, {"$set": doc})

    # 3. SEED 3 CUSTOMERS
    customers = [
        {
            "name": "Priya Sharma",
            "email": "customer1@test.com",  # Preserved for automated suite
            "phone": "+919820112233",
            "password": "CustPass123",
            "area": "Kalyan West",
            "city": "Kalyan",
            "pincode": "421301",
        },
        {
            "name": "Rohit Verma",
            "email": "rohit.verma@example.in",
            "phone": "+919820223344",
            "password": "CustPass123",
            "area": "Dombivli East",
            "city": "Dombivli",
            "pincode": "421201",
        },
        {
            "name": "Ananya Nair",
            "email": "ananya.nair@example.in",
            "phone": "+919820334455",
            "password": "CustPass123",
            "area": "Thane West",
            "city": "Thane",
            "pincode": "400601",
        },
    ]

    customer_ids = {}
    for c in customers:
        coords = geocode_address(area=c["area"], city=c["city"], pincode=c["pincode"])
        user = await db.users.find_one({"email": c["email"]})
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
        if not user:
            res = await db.users.insert_one(doc)
            customer_ids[c["email"]] = res.inserted_id
            print(f"Created Customer: {c['name']} ({c['email']})")
        else:
            await db.users.update_one({"_id": user["_id"]}, {"$set": doc})
            customer_ids[c["email"]] = user["_id"]

    # 4. SEED 3 TRUSTED PROXIES (Representatives)
    proxies = [
        {
            "name": "Rajesh Patwardhan",
            "email": "rajesh.proxy@sevasaathi.test",
            "phone": "+919870112201",
            "password": "ProxyPass123",
            "relationship": "Community Welfare Coordinator",
            "organization": "Kalyan Labor Collective",
            "area": "Kalyan West",
        },
        {
            "name": "Meena Gokhale",
            "email": "meena.gokhale@sevasaathi.test",
            "phone": "+919870112202",
            "password": "ProxyPass123",
            "relationship": "Self-Help Group Leader",
            "organization": "Mahila Vikas Sangh",
            "area": "Dombivli West",
        },
        {
            "name": "Sanjay More",
            "email": "sanjay.more@sevasaathi.test",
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
        user = await db.users.find_one({"email": p["email"]})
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
        if not user:
            res = await db.users.insert_one(doc)
            proxy_user_ids[p["email"]] = res.inserted_id
            print(f"Created Proxy: {p['name']} ({p['email']})")
        else:
            await db.users.update_one({"_id": user["_id"]}, {"$set": doc})
            proxy_user_ids[p["email"]] = user["_id"]

    # 5. SEED WORKERS ACROSS ALL 6 CATEGORIES WITH MIXED CHANNELS
    # Mix includes:
    # - Smartphone workers (direct app login)
    # - Basic phone workers (IVR / voice calls)
    # - Proxy-managed workers (represented by one of the 3 proxies with approved authorization)
    workers_seed = [
        # --- PLUMBING ---
        {
            "name": "Santosh Patil",
            "email": "worker1@test.com",  # Preserved for automated pytest suite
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
            "proxy_email": "rajesh.proxy@sevasaathi.test",
            "skills": ["heavy pipeline repair", "sanitary ware", "commercial plumbing"],
            "experienceYears": 8,
            "area": "Dombivli East",
            "language": "Hindi",
        },

        # --- ELECTRICAL ---
        {
            "name": "Ramesh Yadav",
            "email": "ramesh.yadav@worker.in",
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
            "proxy_email": "meena.gokhale@sevasaathi.test",
            "skills": ["home lighting", "appliance wiring", "meter board shifts"],
            "experienceYears": 9,
            "area": "Dombivli West",
            "language": "Hindi",
        },

        # --- CARPENTRY ---
        {
            "name": "Vijay Pawar",
            "phone": "+919900221009",  # Preserved for basic-phone automated tests
            "category": "carpentry",
            "channel": "basic_phone",
            "skills": ["furniture repair", "door latch fitting", "wood polishing", "wardrobe lock"],
            "experienceYears": 10,
            "area": "Kalyan West",
            "language": "Marathi",
        },
        {
            "name": "Mahesh Sutar",
            "email": "mahesh.sutar@worker.in",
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
            "proxy_email": "sanjay.more@sevasaathi.test",
            "skills": ["antique wood restoration", "window frame fitting", "chairs & tables"],
            "experienceYears": 15,
            "area": "Thane East",
            "language": "Marathi",
        },

        # --- PAINTING ---
        {
            "name": "Kailash Chauhan",
            "email": "kailash.painter@worker.in",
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
            "proxy_email": "rajesh.proxy@sevasaathi.test",
            "skills": ["stenciling", "distemper", "putty & plaster smoothing"],
            "experienceYears": 7,
            "area": "Kalyan East",
            "language": "Marathi",
        },

        # --- CLEANING ---
        {
            "name": "Pooja Sawant",
            "email": "pooja.sawant@worker.in",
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
            "proxy_email": "meena.gokhale@sevasaathi.test",
            "skills": ["post-renovation cleaning", "window glass cleaning", "carpet washing"],
            "experienceYears": 6,
            "area": "Dombivli West",
            "language": "Marathi",
        },

        # --- MAID SERVICES ---
        {
            "name": "Lata Waghmare",
            "email": "lata.maid@worker.in",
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
            "proxy_email": "sanjay.more@sevasaathi.test",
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
            user = await db.users.find_one({"email": w["email"]})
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
            if not user:
                res = await db.users.insert_one(user_data)
                user_id = res.inserted_id
                print(f"Created Smartphone Worker user: {w['name']}")
            else:
                await db.users.update_one({"_id": user["_id"]}, {"$set": user_data})
                user_id = user["_id"]

        # Worker profile
        proxy_user_id = None
        if w["channel"] == "proxy_managed" and "proxy_email" in w:
            proxy_user_id = proxy_user_ids.get(w["proxy_email"])

        prof = await db.workerprofiles.find_one({"phone": w["phone"]})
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

        if not prof:
            res = await db.workerprofiles.insert_one(prof_data)
            worker_profile_id = res.inserted_id
            print(f"Created Worker profile: {w['name']} ({w['category']} - {w['channel']})")
        else:
            await db.workerprofiles.update_one({"_id": prof["_id"]}, {"$set": prof_data})
            worker_profile_id = prof["_id"]

        # If proxy-managed, create approved authorization
        if w["channel"] == "proxy_managed" and proxy_user_id:
            auth = await db.proxyauthorizations.find_one({"proxyUser": proxy_user_id, "worker": worker_profile_id})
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
            if not auth:
                await db.proxyauthorizations.insert_one(auth_data)
            else:
                await db.proxyauthorizations.update_one({"_id": auth["_id"]}, {"$set": auth_data})

    # 6. Seed sample completed bookings and ratings to establish verified track record
    worker1 = await db.workerprofiles.find_one({"phone": "+919876543210"})
    cust1 = await db.users.find_one({"email": "customer1@test.com"})
    if worker1 and cust1:
        # Check existing booking
        b = await db.bookings.find_one({"worker": worker1["_id"], "status": "completed"})
        if not b:
            b_doc = {
                "customer": cust1["_id"],
                "worker": worker1["_id"],
                "serviceCategory": "plumbing",
                "area": "Kalyan East",
                "notes": "Emergency kitchen pipe repair and tap leakage fix.",
                "offeredPrice": 650,
                "status": "completed",
                "round": 1,
                "lastOfferBy": "customer",
                "negotiationHistory": [{"by": "customer", "price": 650, "note": "Kitchen pipe repair", "at": now}],
                "rating": {"stars": 5, "comment": "Punctual, professional, and fair pricing!", "createdAt": now},
                "completedAt": now,
                "createdAt": now,
                "updatedAt": now,
            }
            await db.bookings.insert_one(b_doc)
            print("Seeded baseline verified booking with 5-star rating.")

    print("\nDatabase successfully cleaned and populated with realistic Indian records!")

if __name__ == "__main__":
    asyncio.run(clean_and_seed())
