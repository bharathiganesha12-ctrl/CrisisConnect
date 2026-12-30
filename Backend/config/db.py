from pymongo import MongoClient

# Connect to MongoDB
client = MongoClient("mongodb://localhost:27017/", serverSelectionTimeoutMS=5000)

# Database
db = client["crisis_db"]

# ── Existing collections 
users_collection       = db["users"]
predictions_collection = db["predictions"]
chat_collection        = db["chats"]

# ── New collections 
incidents_collection          = db["incidents"]           
alerts_collection             = db["alerts"]             
resource_allocations_collection = db["resource_allocations"] 
reports_collection            = db["reports"]             

# Indexes for fast time-based queries
predictions_collection.create_index("created_at")
incidents_collection.create_index("created_at")
alerts_collection.create_index("created_at")
resource_allocations_collection.create_index("created_at")
reports_collection.create_index("created_at")
