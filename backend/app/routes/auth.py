from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.core.database import get_database
from app.core.security import create_access_token, get_current_user, hash_password, verify_password
from app.models.schemas import AuthResponse, UserLoginRequest, UserPublic, UserSignupRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def signup(payload: UserSignupRequest) -> AuthResponse:
    db = get_database()
    email = payload.email.lower().strip()
    user_doc = {
        "full_name": payload.full_name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await db["users"].insert_one(user_doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    user_id = str(result.inserted_id)
    token = create_access_token(subject=user_id, email=email)
    return AuthResponse(
        access_token=token,
        user=UserPublic(id=user_id, full_name=user_doc["full_name"], email=email),
    )


@router.post("/login", response_model=AuthResponse)
async def login(payload: UserLoginRequest) -> AuthResponse:
    db = get_database()
    email = payload.email.lower().strip()
    user = await db["users"].find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user_id = str(user["_id"])
    token = create_access_token(subject=user_id, email=email)
    return AuthResponse(
        access_token=token,
        user=UserPublic(id=user_id, full_name=user["full_name"], email=email),
    )


@router.get("/me", response_model=UserPublic)
async def get_me(current_user: dict[str, str] = Depends(get_current_user)) -> UserPublic:
    db = get_database()
    user = await db["users"].find_one({"_id": ObjectId(current_user["user_id"])})
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return UserPublic(
        id=str(user["_id"]),
        full_name=user["full_name"],
        email=user["email"],
    )
