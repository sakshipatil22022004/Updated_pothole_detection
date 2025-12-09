import { useRef, useState } from "react";
import axios from "axios";

function LiveDetection() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [liveSessionId, setLiveSessionId] = useState(null);
  const frameIntervalRef = useRef(null);

  const getLocation = (callback) => {
    navigator.geolocation.getCurrentPosition(
      pos => callback(pos.coords.latitude, pos.coords.longitude),
      err => alert("Location access denied")
    );
  };

  const startSession = () => {
    getLocation((lat, lng) => {
      axios.post("/start-session", {
        start_lat: lat,
        start_lng: lng
      }).then(res => {
        const sid = res.data.session_id;
        setLiveSessionId(sid);

        navigator.mediaDevices.getUserMedia({ video: true })
          .then(stream => {
            videoRef.current.srcObject = stream;
            videoRef.current.play();

            frameIntervalRef.current = setInterval(() => {
              sendFrame(sid);
            }, 1200);
          });
      });
    }); 
  };

  const sendFrame = (sid) => {
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoRef.current, 0, 0);
    const base64Image = canvas.toDataURL("image/jpeg").split(",")[1];

    getLocation((lat, lng) => {
      axios.post("/live-frame", {
        session_id: sid,
        latitude: lat,
        longitude: lng,
        image: base64Image
      }).then(res => {
        drawBoxes(res.data.boxes || []);
      });
    });
  };

  // ✅ DRAW BOUNDING BOXES WITH CONFIDENCE
  const drawBoxes = (boxes) => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    boxes.forEach(b => {
      ctx.strokeStyle = "red";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x1, b.y1, b.x2 - b.x1, b.y2 - b.y1);

      // ✅ Confidence Label
      ctx.fillStyle = "red";
      ctx.font = "16px Arial";
      ctx.fillText(
        `Pothole ${Math.round(b.confidence * 100)}%`,
        b.x1,
        b.y1 - 5
      );
    });
  };

  const endSession = () => {
    clearInterval(frameIntervalRef.current);
    axios.post("/end-session", { session_id: liveSessionId });
    alert("✅ Session Saved. View on Map below.");
    setLiveSessionId(null);
  };

  return (
    <div style={{ textAlign: "center", padding: "10px" }}>
      <h2>Live Pothole Detection</h2>

      <div style={{ position: "relative" }}>
        <video ref={videoRef} width="100%" />
        <canvas
          ref={canvasRef}
          width="640"
          height="480"
          style={{
            position: "absolute",
            top: 0,
            left: 0
          }}
        />
      </div>

      <div style={{ marginTop: "10px" }}>
        <button onClick={startSession} disabled={liveSessionId}>
          ▶️ Start Recording
        </button>

        <button onClick={endSession} disabled={!liveSessionId} style={{ marginLeft: "10px" }}>
          ⏹️ Stop Recording
        </button>
      </div>
    </div>
  );
}

export default LiveDetection;
