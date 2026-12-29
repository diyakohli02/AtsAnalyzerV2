from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.core.config import settings


class Database:
    """Manages the Motor MongoDB client and database instance."""

    client: AsyncIOMotorClient | None = None
    db: AsyncIOMotorDatabase | None = None


db_manager = Database()


async def connect_to_mongo() -> None:
    """Initialize MongoDB connection and ensure indexes."""
    db_manager.client = AsyncIOMotorClient(settings.MONGODB_URI)
    db_manager.db = db_manager.client[settings.MONGODB_DB_NAME]
    await db_manager.db["users"].create_index("email", unique=True)
    await db_manager.db["resumes"].create_index("user_id")
    await db_manager.db["analyses"].create_index([("user_id", 1), ("created_at", -1)])


async def close_mongo_connection() -> None:
    """Close MongoDB client connection."""
    if db_manager.client is not None:
        db_manager.client.close()
        db_manager.client = None
        db_manager.db = None


def get_database() -> AsyncIOMotorDatabase:
    """Return the active database instance."""
    if db_manager.db is None:
        raise RuntimeError("Database is not initialized.")
    return db_manager.db
