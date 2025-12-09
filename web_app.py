from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from datetime import datetime
from pymongo import MongoClient
from ultralytics import YOLO
import base64
import cv2
import numpy as np
from bson.objectid import ObjectId
import os
import math
from datetime import timedelta



app = FastAPI()

# ==============================
# ✅ CORS
# ==============================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==============================
# ✅ DATABASE
# ==============================
client = MongoClient("mongodb://localhost:27017")
db = client["pothole_db"]

potholes_col = db["potholes"]
sessions_col = db["sessions"]
path_points_col = db["path_points"]

# ==============================
# ✅ YOLO MODEL
# ==============================
model = YOLO("best.pt")

# ==============================
# ✅ SCHEMAS
# ==============================
class StartSessionInput(BaseModel):
    start_lat: float
    start_lng: float

class EndSessionInput(BaseModel):
    session_id: str
    end_lat: float
    end_lng: float

class LiveFrameInput(BaseModel):
    session_id: str
    latitude: float
    longitude: float
    image: str

# ==============================
# ✅ START SESSION (SAVE ONLY START POINT)
# ==============================
@app.post("/start-session")
def start_session(data: StartSessionInput):
    doc = {
        "start_lat": data.start_lat,
        "start_lng": data.start_lng,
        "end_lat": None,
        "end_lng": None,
        "started_at": datetime.now(),
        "ended_at": None
    }

    result = sessions_col.insert_one(doc)

    # ✅ Save ONLY ONE start path point
    path_points_col.insert_one({
        "session_id": result.inserted_id,
        "latitude": data.start_lat,
        "longitude": data.start_lng,
        "timestamp": datetime.now(),
        "type": "start"
    })

    return {"session_id": str(result.inserted_id)}

# ==============================
# ✅ END SESSION (SAVE ONLY END POINT)
# ==============================
@app.post("/end-session")
def end_session(data: EndSessionInput):
    sid = ObjectId(data.session_id)

    sessions_col.update_one(
        {"_id": sid},
        {"$set": {
            "end_lat": data.end_lat,
            "end_lng": data.end_lng,
            "ended_at": datetime.now()
        }}
    )

    # ✅ Save ONLY ONE end path point
    path_points_col.insert_one({
        "session_id": sid,
        "latitude": data.end_lat,
        "longitude": data.end_lng,
        "timestamp": datetime.now(),
        "type": "end"
    })

    return {"message": "Session ended successfully"}

# ==============================
# ✅ DISTANCE CHECK (PREVENT DUPLICATE POTHOLES)
# ==============================
def is_same_location(lat1, lng1, lat2, lng2, threshold=0.00005):
    return abs(lat1 - lat2) < threshold and abs(lng1 - lng2) < threshold

# ==============================
# ✅ LIVE FRAME DETECTION
# ==============================
@app.post("/live-frame")
def live_frame(data: LiveFrameInput):

    img_bytes = base64.b64decode(data.image)
    np_img = np.frombuffer(img_bytes, np.uint8)
    img = cv2.imdecode(np_img, cv2.IMREAD_COLOR)

    results = model(img, conf=0.25)

    pothole_detected = False
    boxes_data = []

    for r in results:
        for box in r.boxes:
            pothole_detected = True
            confidence = float(box.conf[0])
            x1, y1, x2, y2 = map(int, box.xyxy[0])

            boxes_data.append({
                "x1": x1,
                "y1": y1,
                "x2": x2,
                "y2": y2,
                "confidence": confidence
            })

    # ✅ SAVE PATH ONLY IF USER MOVED
    last_point = path_points_col.find_one(
        {"session_id": ObjectId(data.session_id)},
        sort=[("timestamp", -1)]
    )

    should_save_path = True
    if last_point:
        lat_diff = abs(data.latitude - last_point["latitude"])
        lng_diff = abs(data.longitude - last_point["longitude"])
        if lat_diff < 0.00005 and lng_diff < 0.00005:
            should_save_path = False

    if should_save_path:
        path_points_col.insert_one({
            "session_id": ObjectId(data.session_id),
            "latitude": data.latitude,
            "longitude": data.longitude,
            "timestamp": datetime.now()
        })

    # ✅ SAVE EACH POTHOLE (TIME-BASED DUPLICATE PREVENTION)
    if pothole_detected:
        for box in boxes_data:

            recent_duplicate = potholes_col.find_one({
                "session_id": ObjectId(data.session_id),
                "timestamp": {
                    "$gte": datetime.now() - timedelta(seconds=3)
                }
            })

            if not recent_duplicate:
                potholes_col.insert_one({
                    "session_id": ObjectId(data.session_id),
                    "latitude": data.latitude,
                    "longitude": data.longitude,
                    "confidence": box["confidence"],
                    "timestamp": datetime.now()
                })

    return {
        "pothole_detected": pothole_detected,
        "boxes": boxes_data
    }



# ==============================
# ✅ CLEAN SESSION SUMMARY
# ==============================
@app.get("/sessions/{session_id}/summary")
def session_summary(session_id: str):

    sid = ObjectId(session_id)

    path = []
    for p in path_points_col.find({"session_id": sid}).sort("timestamp", 1):
        path.append({
            "lat": p["latitude"],
            "lng": p["longitude"],
            "timestamp": p["timestamp"]
        })

    potholes = []
    for ph in potholes_col.find({"session_id": sid}):
        potholes.append({
            "lat": ph["latitude"],
            "lng": ph["longitude"],
            "confidence": ph["confidence"],
            "timestamp": ph["timestamp"]
        })

    return {
        "path": path,
        "potholes": potholes
    }

# ==============================
# ✅ SERVE REACT BUILD (LAST)
# ==============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BUILD_DIR = os.path.join(BASE_DIR, "build")
STATIC_DIR = os.path.join(BUILD_DIR, "static")

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/")
def serve_index():
    return FileResponse(os.path.join(BUILD_DIR, "index.html"))

@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    return FileResponse(os.path.join(BUILD_DIR, "index.html"))
