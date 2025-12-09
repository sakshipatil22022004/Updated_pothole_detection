# 🛣️ Pothole Detection System (Mobile + Web + Map + Reports)

An AI-powered real-time **Pothole Detection System** developed using **YOLO, FastAPI, React, and MongoDB**. The system detects potholes from a live camera feed, stores GPS coordinates, generates downloadable reports, and visualizes potholes on a map.

This system works on:
- ✅ Mobile (rear camera supported)
- ✅ Web browser
- ✅ Cloud deployment

---

## 🚀 Key Features

✅ Real-time pothole detection using YOLO  
✅ Mobile rear camera support  
✅ Live bounding boxes on video frames  
✅ GPS tracking with latitude & longitude  
✅ Session-based drive tracking  
✅ Start / End drive functionality  
✅ Map visualization of detected potholes  
✅ CSV report generation with timestamps  
✅ MongoDB data storage  
✅ Cloud-ready deployment support  

---

## 🧠 System Architecture

Frontend (React + Leaflet)  
⬇ API Requests  
Backend (FastAPI + YOLO)  
⬇ Data Storage  
MongoDB Database  

---

## 📱 Mobile Features

- Rear camera auto-detection  
- Live bounding boxes on detected potholes  
- Real-time detection status indicator  
- Drive timer  
- Total pothole count  
- Interactive map after drive  
- One-click CSV report download  

---

## 🗂️ Project Structure

pothole_detection/
│
├── backend/
│ ├── web_app.py
│ ├── requirements.txt
│ ├── build/ # React Production Build
│
├── frontend/
│ ├── src/
│ │ ├── MapView.js
│ │ ├── App.js
│ ├── package.json
│
├── models/
│ └── best.pt # Trained YOLO Model
│
├── runs/ # YOLO Output (ignored in git)
├── .github/ # GitHub workflows
├── README.md


---

## 🛠️ Technology Stack

| Layer | Technology |
|------|------------|
| Frontend | React.js, Leaflet |
| Backend | FastAPI |
| AI Model | YOLO (Ultralytics) |
| Database | MongoDB |
| Hosting | GitHub, GitLab, Ngrok |
| Languages | Python, JavaScript |

---

## ⚙️ Installation & Setup

### 1️⃣ Clone Repository
```bash
git clone https://github.com/sakshipatil22022004/Updated_pothole_detection.git
cd pothole_detection


2️⃣ Backend Setup
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

Start MongoDB:
mongod

Start Backend:
uvicorn web_app:app --reload --host 0.0.0.0 --port 8000

3️⃣ Frontend Setup
cd frontend
npm install
npm run build


React build is served automatically through FastAPI.

📡 API Endpoints
Endpoint	Method	Description
/start-session	POST	Start new drive
/live-frame	POST	Send live frame for detection
/end-session	POST	End the drive
/sessions/{id}/summary	GET	Fetch path, potholes and report data
🗺️ Map & Report Features

✔️ Blue polyline shows full driven path
✔️ Green markers show pothole locations
✔️ Marker popup shows GPS + confidence
✔️ CSV report includes:

Type (Pothole / Path)

Latitude

Longitude

Confidence

Timestamp

📊 CSV Report Format
Type,Latitude,Longitude,Confidence,Date-Time
Pothole,18.56554,73.80734,0.87,2025-12-09 15:32:21
Path,18.56554,73.80734,,2025-12-09 15:32:19

📱 Mobile Deployment (Ngrok)
ngrok http 8000


Open generated HTTPS URL on your mobile browser to use the rear camera and GPS.

🧪 Database Reset (For Testing)
use pothole_db
db.potholes.deleteMany({})
db.path_points.deleteMany({})
db.sessions.deleteMany({})

🔒 Important .gitignore Entries
runs/
models/
*.npy
node_modules/

🧠 AI Model Information

Model: YOLOv8 Custom Trained

File: best.pt

Input: Live video frame

Output: Bounding boxes with confidence scores

🧑‍💻 Developed By

Sakshi Patil
Final Year Information Technology Engineer
India 🇮🇳

✅ Deployment Ready

This project is fully ready for:

✅ Cloud Hosting

✅ Live Mobile Testing

✅ NGO & Government Demonstrations

✅ College Final Year Project Evaluation

✅ Smart City & Road Safety Applications

📌 License

This project is developed for academic, research, and demonstration purposes only.

⭐ If you like this project, please star the repository and share!


---

✅ You can now safely:
```bash
git add README.md
git commit -m "Updated complete project documentation"
git push origin main
git push gitlab main