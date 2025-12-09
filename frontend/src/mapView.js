import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline
} from "react-leaflet";
import { useState, useRef } from "react";
import axios from "axios";

function MapView() {

  const [liveSessionId, setLiveSessionId] = useState(null);
  const [viewMode, setViewMode] = useState("live");

  const [path, setPath] = useState([]);
  const [potholes, setPotholes] = useState([]);

  const [detecting, setDetecting] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [totalPotholes, setTotalPotholes] = useState(0);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const frameIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);

  // ============================
  // ✅ FORMAT TIMER
  // ============================
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  // ============================
  // ✅ GET LOCATION
  // ============================
  const getLocation = (callback) => {
    navigator.geolocation.getCurrentPosition(
      pos => callback(pos.coords.latitude, pos.coords.longitude),
      () => alert("Location access denied")
    );
  };

  // ============================
  // ✅ DRAW BOUNDING BOXES (MOBILE SAFE)
  // ============================
  const drawBoxes = (boxes) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video || boxes.length === 0) return;

    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    canvas.width = videoWidth;
    canvas.height = videoHeight;

    canvas.style.width = video.clientWidth + "px";
    canvas.style.height = video.clientHeight + "px";

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const scaleX = video.clientWidth / videoWidth;
    const scaleY = video.clientHeight / videoHeight;

    boxes.forEach(box => {
      const x = box.x1 * scaleX;
      const y = box.y1 * scaleY;
      const w = (box.x2 - box.x1) * scaleX;
      const h = (box.y2 - box.y1) * scaleY;

      ctx.strokeStyle = "#00ff00";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = "#00ff00";
      ctx.font = "16px Arial";
      ctx.fillText(
        `Pothole ${box.confidence.toFixed(2)}`,
        x,
        Math.max(20, y - 8)
      );
    });
  };

  // ============================
  // ✅ SEND LIVE FRAME
  // ============================
  const sendLiveFrame = (sessionId) => {
    const tempCanvas = document.createElement("canvas");
    const video = videoRef.current;

    if (!video || video.videoWidth === 0) return;

    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;

    const ctx = tempCanvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    const base64Image = tempCanvas.toDataURL("image/jpeg").split(",")[1];

    getLocation((lat, lng) => {
      axios.post("/live-frame", {
        session_id: sessionId,
        latitude: lat,
        longitude: lng,
        image: base64Image
      }).then(res => {

        if (res.data.boxes && res.data.boxes.length > 0) {
          setDetecting(true);
          drawBoxes(res.data.boxes);
        } else {
          setDetecting(false);
          const c = canvasRef.current;
          if (c) {
            const ctx = c.getContext("2d");
            ctx.clearRect(0, 0, c.width, c.height);
          }
        }

      });
    });
  };

  // ============================
  // ✅ START DRIVE
  // ============================
  const startSession = () => {

    setViewMode("live");
    setPotholes([]);
    setPath([]);
    setElapsedTime(0);
    setDetecting(false);
    setTotalPotholes(0);
    setLiveSessionId(null);

    timerIntervalRef.current = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

    getLocation((lat, lng) => {
      axios.post("/start-session", {
        start_lat: lat,
        start_lng: lng
      }).then(res => {

        const sid = res.data.session_id;
        setLiveSessionId(sid);

        navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false
        }).then(stream => {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
          videoRef.current.play();

          frameIntervalRef.current = setInterval(() => {
            sendLiveFrame(sid);
          }, 1500);
        });
      });
    });
  };

  // ============================
  // ✅ END DRIVE
  // ============================
  const endSession = () => {

    clearInterval(frameIntervalRef.current);
    clearInterval(timerIntervalRef.current);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }

    setDetecting(false);

    getLocation((lat, lng) => {
      axios.post("/end-session", {
        session_id: liveSessionId,
        end_lat: lat,
        end_lng: lng
      }).then(() => {

        axios.get(`/sessions/${liveSessionId}/summary`).then(res => {
          setPath(res.data.path);
          setPotholes(res.data.potholes);
          setTotalPotholes(res.data.potholes.length);
          setViewMode("map");
        });

      });
    });
  };

  // ============================
  // ✅ CSV REPORT (TIME FIXED)
  // ============================
  const downloadCSV = () => {

    let csv = "Type,Latitude,Longitude,Confidence,Date-Time\n";

    potholes.forEach(p => {
      csv += `Pothole,${p.lat},${p.lng},${p.confidence},${p.timestamp}\n`;
    });

    path.forEach(p => {
      csv += `Path,${p.lat},${p.lng},,${p.timestamp}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `pothole_report_${Date.now()}.csv`;
    a.click();
  };

  // ============================
  // ✅ UI
  // ============================
  return (
    <div style={{ maxWidth: "520px", margin: "auto", textAlign: "center" }}>

      <h2>🛣️ Pothole Detection System</h2>

      <div style={{ marginBottom: 10 }}>
        <span style={{
          padding: "6px 12px",
          background: detecting ? "green" : "red",
          color: "white",
          borderRadius: 6
        }}>
          {detecting ? "🟢 Detecting..." : "🔴 Idle"}
        </span>

        <span style={{ marginLeft: 15 }}>
          ⏱ {formatTime(elapsedTime)}
        </span>
      </div>

      <button onClick={startSession} disabled={liveSessionId}>
        ▶ Start Drive
      </button>

      <button onClick={endSession} disabled={!liveSessionId} style={{ marginLeft: 10 }}>
        ⏹ End Drive
      </button>

      <div style={{
        marginTop: 15,
        padding: 10,
        border: "1px solid #ccc",
        borderRadius: 8
      }}>
        📊 Total Potholes: <b>{totalPotholes}</b>
      </div>

      {/* ✅ LIVE CAMERA */}
      {viewMode === "live" && (
        <div style={{
          width: "100%",
          margin: "15px auto",
          border: "2px solid black",
          borderRadius: 10,
          overflow: "hidden",
          position: "relative",
          background: "#000"
        }}>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline   // ✅ REQUIRED FOR MOBILE
            style={{ width: "100%" }}
          />
          <canvas
            ref={canvasRef}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              zIndex: 10
            }}
          />
        </div>
      )}

      {/* ✅ MAP + REPORT */}
      {viewMode === "map" && path.length > 0 && (
        <>
          <button onClick={downloadCSV}>📥 Download Report</button>

          <div style={{
            width: "100%",
            height: "340px",
            marginTop: 12,
            border: "2px solid black"
          }}>
            <MapContainer
              center={[path[0].lat, path[0].lng]}
              zoom={15}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Polyline positions={path.map(p => [p.lat, p.lng])} />

              {potholes.map((p, i) => (
                <Marker key={i} position={[p.lat, p.lng]}>
                  <Popup>
                    <b>Pothole</b><br />
                    Lat: {p.lat}<br />
                    Lng: {p.lng}<br />
                    Confidence: {p.confidence}
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </>
      )}

    </div>
  );
}

export default MapView;
