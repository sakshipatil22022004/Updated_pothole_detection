from pymongo import MongoClient

MONGO_URL = "mongodb://localhost:27017"

client = MongoClient(MONGO_URL)
db = client["pothole_db"]
collection = db["potholes"]
sessions_col = db["sessions"] # new drive sessions
path_points_col = db["path_points"]# new path points
