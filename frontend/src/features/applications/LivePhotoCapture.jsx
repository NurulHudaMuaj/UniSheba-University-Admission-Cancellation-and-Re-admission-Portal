import React, { useEffect, useRef, useState } from 'react';
import { Check, Camera } from 'lucide-react';
import { livePhotoAngles } from '../../utils/applicationData.js';

export default function LivePhotoCapture({ photos, onChange }) {
  const videoRef = useRef(null),
    [cameraReady, setCameraReady] = useState(false),
    [cameraError, setCameraError] = useState(""),
    [cameraRun, setCameraRun] = useState(0),
    [previews, setPreviews] = useState({});
  useEffect(() => {
    const urls = {};
    for (const angle of livePhotoAngles)
      if (photos[angle.key])
        urls[angle.key] = URL.createObjectURL(photos[angle.key]);
    setPreviews(urls);
    return () => Object.values(urls).forEach(URL.revokeObjectURL);
  }, [photos]);
  useEffect(() => {
    let cancelled = false,
      stream = null;
    setCameraReady(false);
    setCameraError("");
    async function startCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            "Live camera access is not available in this browser. Open UniSheba on localhost or HTTPS.",
          );
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        if (!cancelled) setCameraReady(true);
      } catch (error) {
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
          stream = null;
        }
        if (!cancelled)
          setCameraError(
            error.message ||
              "Could not access the camera. Check browser camera permission and try again.",
          );
      }
    }
    startCamera();
    return () => {
      cancelled = true;
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraRun]);
  const current = livePhotoAngles.find((angle) => !photos[angle.key]);
  function capture() {
    const video = videoRef.current;
    if (!current || !video || !cameraReady) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const context = canvas.getContext("2d");
    if (!context) {
      setCameraError("Unable to capture a camera frame.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) onChange({ ...photos, [current.key]: blob });
        else setCameraError("Could not save this photo. Please try again.");
      },
      "image/jpeg",
      0.9,
    );
  }
  function retakeAll() {
    onChange({ FACE_FRONT: null, FACE_LEFT: null, FACE_RIGHT: null });
    setCameraReady(false);
    setCameraRun((run) => run + 1);
  }
  return (
    <section className="live-capture panel">
      <div className="live-capture-heading">
        <div>
          <h3>Live camera verification</h3>
          <p>
            Capture three clear photos of your face. Photos are uploaded with
            this application for officer review.
          </p>
        </div>
        <span className="camera-required">Required</span>
      </div>
      <div className="camera-viewport">
        <video ref={videoRef} autoPlay playsInline muted />
        <div className="face-guide" aria-hidden="true" />
        {!cameraReady && !cameraError && (
          <div className="camera-state">Starting camera…</div>
        )}
        {cameraError && (
          <div className="camera-state camera-state-error">{cameraError}</div>
        )}
      </div>
      <div className="capture-controls">
        <div className="capture-instruction">
          {current ? (
            <>
              <b>{current.instruction}</b>
              <small>
                {livePhotoAngles.filter((x) => photos[x.key]).length} of 3
                angles captured
              </small>
            </>
          ) : (
            <>
              <b>All three angles captured</b>
              <small>You can retake an individual photo below.</small>
            </>
          )}
        </div>
        <button
          type="button"
          className="btn primary capture-button"
          disabled={!current || !cameraReady}
          onClick={capture}
        >
          <Camera size={16} />
          {current
            ? "Capture " + current.label.replace(" angle", "")
            : "Captured"}
        </button>
        {cameraError && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              setCameraError("");
              setCameraRun((run) => run + 1);
            }}
          >
            Retry camera
          </button>
        )}
      </div>
      <div className="capture-thumbnails">
        {livePhotoAngles.map((angle) => (
          <article
            className={"capture-thumb " + (photos[angle.key] ? "captured" : "")}
            key={angle.key}
          >
            {photos[angle.key] ? (
              <img
                src={previews[angle.key]}
                alt={angle.label + " captured preview"}
              />
            ) : (
              <div className="capture-thumb-empty">
                <Camera size={18} />
              </div>
            )}
            <div>
              <b>
                {angle.key === "FACE_FRONT" ? "Front photo" : angle.label}
                {photos[angle.key] ? " ✓" : ""}
              </b>
              {photos[angle.key] && (
                <button
                  type="button"
                  onClick={() => onChange({ ...photos, [angle.key]: null })}
                >
                  Retake
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      <button type="button" className="retake-all" onClick={retakeAll}>
        Retake all photos and restart camera
      </button>
    </section>
  );
}
