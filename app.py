from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import base64
import numpy as np
import cv2
from datetime import datetime
from pymongo import MongoClient
from ultralytics import YOLO

# -----------------------------
# MongoDB Connection
# -----------------------------
client = MongoClient("mongodb://localhost:27017")
db = client["pothole_db"]
collection = db["potholes"]

# -----------------------------
# Load YOLO Model
# -----------------------------
model = YOLO("best.pt")

# -----------------------------
# FastAPI App
# -----------------------------
app = FastAPI()

# ✅ CORS FIX (VERY IMPORTANT)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Allow all origins
    allow_credentials=True,
    allow_methods=["*"],   # Allow all HTTP methods
    allow_headers=["*"],   # Allow all headers
)

# -----------------------------
# Input Schema
# -----------------------------
class DetectionInput(BaseModel):
    latitude: float
    longitude: float
    image: str

# -----------------------------
# Detect API
# -----------------------------
@app.post("/detect")
def detect_pothole(data: DetectionInput):

    try:
        # Decode base64 image
        img_bytes = base64.b64decode(data.image)
        np_img = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(np_img, cv2.IMREAD_COLOR)

        # Run YOLO model
        results = model(img)

        pothole_detected = False
        confidence = 0.0

        for r in results:
            for box in r.boxes:
                pothole_detected = True
                confidence = float(box.conf[0])

        # Store ONLY if pothole is detected
        if pothole_detected:
            record = {
                "latitude": data.latitude,
                "longitude": data.longitude,
                "confidence": confidence,
                "timestamp": datetime.now()
            }
            collection.insert_one(record)

        return {
            "pothole_detected": pothole_detected,
            "confidence": confidence
        }

    except Exception as e:
        return {"error": str(e)}

# -----------------------------
# Fetch All Potholes
# -----------------------------
@app.get("/potholes")
def get_potholes():
    data = []
    for item in collection.find():
        data.append({
            "lat": item["latitude"],
            "lng": item["longitude"],
            "confidence": item["confidence"]
        })
    return data

# -----------------------------
# Clear All Data
# -----------------------------
@app.delete("/potholes")
def clear_potholes():
    collection.delete_many({})
    return {"message": "All potholes deleted"}
