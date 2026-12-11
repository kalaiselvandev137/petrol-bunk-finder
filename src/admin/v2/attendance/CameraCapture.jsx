import React, { useCallback, useEffect, useRef, useState } from "react";
import { X, Camera, Loader2, ScanFace, CheckCircle, AlertTriangle } from "lucide-react";
import { loadFaceEngine, detectFace } from "./faceEngine";

// Full-screen camera with a live "face in the oval" guide.
// Returns { blob } on capture; the face match itself is done by the server (AWS Rekognition).
export default function CameraCapture({ open, title = "Take a selfie", requireFace = false, onCancel, onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timer = useRef(null);
  const [camError, setCamError] = useState("");
  const [engine, setEngine] = useState("loading"); // loading | ready | failed
  const [hasFace, setHasFace] = useState(false);
  const [busy, setBusy] = useState(false);

  const stop = useCallback(() => {
    clearInterval(timer.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setHasFace(false);
    setCamError("");
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        if (!alive) return stream.getTracks().forEach((t) => t.stop());
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (e) {
        setCamError(e?.name === "NotAllowedError" ? "Camera permission denied — allow it in the browser address bar." : "No camera found on this device.");
      }
    })();
    loadFaceEngine()
      .then(() => alive && setEngine("ready"))
      .catch(() => alive && setEngine("failed"));
    return () => { alive = false; stop(); };
  }, [open, stop]);

  // look for a face every 700 ms
  useEffect(() => {
    if (!open || engine !== "ready") return;
    timer.current = setInterval(async () => {
      const v = videoRef.current;
      if (!v || v.readyState < 2 || document.hidden) return;
      try {
        setHasFace(!!(await detectFace(v)));
      } catch { /* ignore a bad frame */ }
    }, 700);
    return () => clearInterval(timer.current);
  }, [open, engine]);

  const capture = async () => {
    const v = videoRef.current;
    if (!v) return;
    setBusy(true);
    try {
      const c = document.createElement("canvas");
      c.width = v.videoWidth || 640;
      c.height = v.videoHeight || 480;
      const ctx = c.getContext("2d");
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1); // un-mirror
      ctx.drawImage(v, 0, 0, c.width, c.height);
      const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
      stop();
      onCapture({ blob });
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;
  // if the guide can't load we still allow capture — the server does the real verification
  const canCapture = !camError && (!requireFace || engine === "failed" || (engine === "ready" && hasFace));

  let status;
  if (camError) status = { tone: "rose", icon: AlertTriangle, text: camError };
  else if (engine === "loading") status = { tone: "slate", icon: Loader2, text: "Loading face guide…", spin: true };
  else if (engine === "failed") status = { tone: "amber", icon: AlertTriangle, text: "Face guide unavailable — the server will verify your photo." };
  else if (!hasFace) status = { tone: "amber", icon: ScanFace, text: "Look straight at the camera" };
  else status = { tone: "emerald", icon: CheckCircle, text: "Face detected — hold still and capture" };
  const tones = { rose: "bg-rose-500", amber: "bg-amber-500", emerald: "bg-emerald-500", slate: "bg-slate-700" };

  return (
    <div className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-between mb-3 text-white">
          <p className="font-semibold">{title}</p>
          <button onClick={() => { stop(); onCancel(); }} className="p-2 rounded-full hover:bg-white/10"><X className="w-5 h-5" /></button>
        </div>
        <div className="relative rounded-3xl overflow-hidden bg-black aspect-[4/3]">
          <video ref={videoRef} playsInline muted className="w-full h-full object-cover -scale-x-100" />
          {/* face guide */}
          <div className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[55%] aspect-[3/4] rounded-[50%] border-4 transition-colors ${hasFace ? "border-emerald-400" : "border-white/50"}`} />
          <div className={`absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full text-white text-sm font-medium flex items-center gap-1.5 ${tones[status.tone]}`}>
            <status.icon className={`w-4 h-4 ${status.spin ? "animate-spin" : ""}`} /> {status.text}
          </div>
        </div>
        <div className="flex gap-3 mt-4">
          <button onClick={() => { stop(); onCancel(); }} className="flex-1 py-3 rounded-2xl bg-white/10 text-white font-medium hover:bg-white/20">Cancel</button>
          <button onClick={capture} disabled={!canCapture || busy} className="flex-[2] py-3 rounded-2xl bg-white text-slate-900 font-semibold flex items-center justify-center gap-2 disabled:opacity-40">
            {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />} Capture
          </button>
        </div>
        <p className="text-center text-xs text-white/70 mt-3">Good light, no cap or mask. Your photo is matched on the server.</p>
      </div>
    </div>
  );
}
