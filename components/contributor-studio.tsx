"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
} from "react";
import {
  cardAsPng,
  cardFormats,
  loadCardAssets,
  loadImage,
  renderCard,
  type CardFormat,
  type Crop,
} from "@/lib/card-renderer";
import { Icon, SectionLabel } from "./ui";

const initialCrop: Crop = { x: 0, y: 0, zoom: 1 };
const formats = Object.entries(cardFormats) as [
  CardFormat,
  (typeof cardFormats)[CardFormat],
][];
const clamp = (value: number) => Math.min(100, Math.max(-100, value));

type Export = { file: File; url: string };

export function ContributorStudio() {
  const [name, setName] = useState("");
  const [format, setFormat] = useState<CardFormat>("post");
  const [photo, setPhoto] = useState<
    HTMLImageElement | HTMLCanvasElement | null
  >(null);
  const [crop, setCrop] = useState<Crop>(initialCrop);
  const [status, setStatus] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<Export | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);

  const canvas = useRef<HTMLCanvasElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const studio = useRef<HTMLElement>(null);
  const cameraTrigger = useRef<HTMLButtonElement>(null);
  const cameraStream = useRef<MediaStream | null>(null);
  const cameraRequest = useRef(0);
  const imageRequest = useRef(0);
  const generation = useRef(0);
  const animationFrame = useRef(0);
  const drag = useRef<{ x: number; y: number; crop: Crop } | null>(null);
  const cardData = { name, format, photo, crop };
  const layout = cardFormats[format];

  useEffect(() => {
    const element = studio.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "260px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible && !photo && !name) return;
    const surface = canvas.current;
    if (!surface) return;
    let cancelled = false;
    loadCardAssets()
      .then((assets) => {
        if (cancelled) return;
        renderCard(surface, assets, { name, format, photo, crop });
        setReady(true);
      })
      .catch(() => {
        if (!cancelled)
          setStatus(
            "The card artwork could not load. Refresh the page and try again.",
          );
      });
    return () => {
      cancelled = true;
    };
  }, [name, format, photo, crop, visible]);

  useEffect(() => {
    const url = generated?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [generated]);

  useEffect(
    () => () => {
      cameraRequest.current++;
      imageRequest.current++;
      generation.current++;
      cancelAnimationFrame(animationFrame.current);
      cameraStream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (cameraOpen && !modal.open) modal.showModal();
    if (!cameraOpen && modal.open) modal.close();
    if (cameraOpen && cameraReady && video.current && cameraStream.current) {
      video.current.srcObject = cameraStream.current;
      void video.current.play().catch(() => {});
    }
  }, [cameraOpen, cameraReady]);

  function invalidate() {
    generation.current++;
    cancelAnimationFrame(animationFrame.current);
    setGenerating(false);
    setGenerated(null);
    setStatus("");
  }

  function changeCrop(next: Crop) {
    invalidate();
    setCrop(next);
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    invalidate();
    const request = ++imageRequest.current;
    setPhotoBusy(true);
    const url = URL.createObjectURL(file);
    try {
      const image = await loadImage(url);
      if (request !== imageRequest.current) return;
      const ratio = Math.min(
        1,
        2600 / Math.max(image.naturalWidth, image.naturalHeight),
      );
      const bitmap = document.createElement("canvas");
      bitmap.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      bitmap.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      const ctx = bitmap.getContext("2d");
      if (!ctx) throw new Error("Image canvas unavailable");
      ctx.drawImage(image, 0, 0, bitmap.width, bitmap.height);
      setPhoto(bitmap);
      setCrop(initialCrop);
      setStatus("Photo ready. Drag it or adjust the crop controls.");
    } catch {
      if (request === imageRequest.current)
        setStatus(
          "This photo could not be opened. Try a JPEG, PNG or WebP image.",
        );
    } finally {
      URL.revokeObjectURL(url);
      if (request === imageRequest.current) setPhotoBusy(false);
    }
  }

  function closeCamera(returnFocus = true) {
    cameraRequest.current++;
    cameraStream.current?.getTracks().forEach((track) => track.stop());
    cameraStream.current = null;
    if (video.current) video.current.srcObject = null;
    setCameraReady(false);
    setCameraOpen(false);
    if (returnFocus)
      requestAnimationFrame(() => cameraTrigger.current?.focus());
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus(
        "Camera access is unavailable on this device. You can upload a photo instead.",
      );
      return;
    }
    const request = ++cameraRequest.current;
    setCameraOpen(true);
    setCameraReady(false);
    setStatus("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1440 },
          height: { ideal: 1440 },
        },
      });
      if (request !== cameraRequest.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      cameraStream.current = stream;
      setCameraReady(true);
    } catch {
      if (request !== cameraRequest.current) return;
      closeCamera();
      setStatus(
        "The camera could not open. Check camera permissions or upload a photo.",
      );
    }
  }

  function capture() {
    const streamVideo = video.current;
    if (!streamVideo?.videoWidth) return;
    imageRequest.current++;
    setPhotoBusy(false);
    const portrait = document.createElement("canvas");
    portrait.width = streamVideo.videoWidth;
    portrait.height = streamVideo.videoHeight;
    const ctx = portrait.getContext("2d");
    if (!ctx) {
      closeCamera();
      setStatus(
        "The photo could not be captured. You can upload a photo instead.",
      );
      return;
    }
    ctx.translate(portrait.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(streamVideo, 0, 0);
    invalidate();
    setPhoto(portrait);
    setCrop(initialCrop);
    closeCamera();
    setStatus("Photo captured. Drag it or adjust the crop controls.");
  }

  function handleDrag(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !photo) return;
    const origin = drag.current;
    const diameter = e.currentTarget.getBoundingClientRect().width;
    const width =
      photo instanceof HTMLImageElement ? photo.naturalWidth : photo.width;
    const height =
      photo instanceof HTMLImageElement ? photo.naturalHeight : photo.height;
    const scale = (diameter / Math.min(width, height)) * origin.crop.zoom;
    const overflowX = width * scale - diameter;
    const overflowY = height * scale - diameter;
    if (Math.abs(e.clientX - origin.x) + Math.abs(e.clientY - origin.y) < 1)
      return;
    changeCrop({
      zoom: origin.crop.zoom,
      x:
        overflowX > 0.1
          ? clamp(origin.crop.x + ((e.clientX - origin.x) * 200) / overflowX)
          : origin.crop.x,
      y:
        overflowY > 0.1
          ? clamp(origin.crop.y + ((e.clientY - origin.y) * 200) / overflowY)
          : origin.crop.y,
    });
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canvas.current) return;
    if (!name.trim()) {
      setStatus("Enter your name to create a card.");
      return;
    }
    if (!photo) {
      setStatus("Add a photo to create your card.");
      return;
    }
    const current = ++generation.current;
    setGenerated(null);
    setStatus("");
    setGenerating(true);
    try {
      const assets = await loadCardAssets();
      if (current !== generation.current || !canvas.current) return;
      const preview = canvas.current;
      const final = document.createElement("canvas");
      renderCard(final, assets, cardData);
      const blob = await cardAsPng(final);
      if (current !== generation.current) return;
      const finish = () => {
        renderCard(preview, assets, cardData);
        const file = new File([blob], `build15-contributor-${format}.png`, {
          type: "image/png",
        });
        setGenerated({ file, url: URL.createObjectURL(file) });
        setGenerating(false);
        setStatus("Your card is ready to download.");
      };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        finish();
      } else {
        let begin: number | null = null;
        let last = 0;
        const animate = (time: number) => {
          if (current !== generation.current) return;
          begin ??= time;
          const progress = (time - begin) / 1050;
          if (progress >= 1) {
            finish();
            return;
          }
          if (!last || time - last > 33) {
            renderCard(preview, assets, cardData, progress);
            last = time;
          }
          animationFrame.current = requestAnimationFrame(animate);
        };
        animationFrame.current = requestAnimationFrame(animate);
      }
    } catch {
      if (current !== generation.current) return;
      setGenerating(false);
      setStatus("The PNG could not be created. Please try again.");
    }
  }

  function canShare(result: Export | null) {
    if (
      !result ||
      typeof navigator === "undefined" ||
      !navigator.share ||
      !navigator.canShare
    )
      return false;
    try {
      return navigator.canShare({ files: [result.file] });
    } catch {
      return false;
    }
  }

  async function share() {
    if (!generated || !canShare(generated)) return;
    try {
      await navigator.share({
        files: [generated.file],
        title: "My BUILD/15 Contributor Card",
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setStatus("Sharing is unavailable. You can still download your PNG.");
    }
  }

  return (
    <section
      className="section wrap studio"
      id="contributor-card"
      tabIndex={-1}
      ref={studio}
    >
      <SectionLabel>Contributor Card Studio</SectionLabel>
      <div className="section-heading split-heading">
        <h2>Make it yours.</h2>
        <p>Create your personalised BUILD/15 Contributor Card.</p>
      </div>
      <div className="studio-panel">
        <div className="studio-preview-area">
          <div className="preview-meta">
            <span>Live preview</span>
            <span>
              {layout.width} × {layout.height}
            </span>
          </div>
          <div
            className={`card-frame ${generating ? "card-generating" : ""}`}
            style={
              {
                "--card-ratio": `${layout.width} / ${layout.height}`,
              } as React.CSSProperties
            }
          >
            <canvas
              ref={canvas}
              width={layout.width}
              height={layout.height}
              aria-label="Your live Contributor Card preview"
              role="img"
              data-ready={ready}
            />
            {photo && (
              <div
                className="portrait-drag"
                aria-hidden="true"
                style={{
                  width: `${(layout.radius * 200) / layout.width}%`,
                  top: `${(layout.portraitY * 100) / layout.height}%`,
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drag.current = { x: e.clientX, y: e.clientY, crop };
                }}
                onPointerMove={handleDrag}
                onPointerUp={() => {
                  drag.current = null;
                }}
                onPointerCancel={() => {
                  drag.current = null;
                }}
              />
            )}
            {!ready && (
              <div className="card-preview-fallback" aria-hidden="true">
                <strong>BUILD/15</strong>
                <span>Agentic AI Edition</span>
                <Icon name="user" />
                <p>I AM A CONTRIBUTOR.</p>
                <b>Your name</b>
              </div>
            )}
            {generating && (
              <svg
                aria-hidden="true"
                className="card-trace"
                viewBox={`0 0 ${layout.width} ${layout.height}`}
              >
                <rect
                  x="3"
                  y="3"
                  width={layout.width - 6}
                  height={layout.height - 6}
                  rx="12"
                  pathLength="1"
                />
              </svg>
            )}
          </div>
        </div>
        <form className="studio-form" onSubmit={create}>
          <div className="field">
            <label htmlFor="contributor-name">Your name</label>
            <input
              id="contributor-name"
              name="name"
              value={name}
              required
              maxLength={80}
              placeholder="Enter your name"
              autoComplete="name"
              onChange={(e) => {
                invalidate();
                setName(e.target.value);
              }}
            />
          </div>
          <fieldset className="field photo-field">
            <legend>Photograph</legend>
            <input
              hidden
              ref={fileInput}
              id="contributor-photo"
              type="file"
              accept="image/*"
              aria-label="Contributor photograph"
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="photo-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => fileInput.current?.click()}
              >
                <Icon name="upload" />
                {photo ? "Replace photo" : "Upload photo"}
              </button>
              <button
                type="button"
                ref={cameraTrigger}
                className="button button-secondary"
                onClick={startCamera}
              >
                <Icon name="camera" />
                Use camera
              </button>
            </div>
            {photo && (
              <div className="crop-fields">
                <div className="crop-heading">
                  <span>
                    <Icon name="move" /> Adjust crop
                  </span>
                  <button
                    type="button"
                    className="reset-crop"
                    onClick={() => changeCrop(initialCrop)}
                  >
                    <Icon name="reset" />
                    Reset
                  </button>
                </div>
                <label>
                  Zoom
                  <input
                    type="range"
                    aria-label="Photo zoom"
                    min="1"
                    max="3"
                    step=".01"
                    value={crop.zoom}
                    onChange={(e) =>
                      changeCrop({ ...crop, zoom: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Horizontal
                  <input
                    type="range"
                    aria-label="Horizontal photo position"
                    min="-100"
                    max="100"
                    step="1"
                    value={crop.x}
                    onChange={(e) =>
                      changeCrop({ ...crop, x: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Vertical
                  <input
                    type="range"
                    aria-label="Vertical photo position"
                    min="-100"
                    max="100"
                    step="1"
                    value={crop.y}
                    onChange={(e) =>
                      changeCrop({ ...crop, y: Number(e.target.value) })
                    }
                  />
                </label>
              </div>
            )}
          </fieldset>
          <fieldset className="field format-field">
            <legend>Export format</legend>
            <div className="format-options">
              {formats.map(([key, option]) => (
                <label key={key}>
                  <input
                    type="radio"
                    name="format"
                    checked={format === key}
                    value={key}
                    onChange={() => {
                      invalidate();
                      setFormat(key);
                    }}
                  />
                  <span>
                    <strong>{option.label}</strong>
                    <small>
                      {option.width} × {option.height}
                    </small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <button
            className="button button-primary create-card"
            type="submit"
            disabled={generating || photoBusy}
          >
            {generating ? "Creating card…" : "Create My Card"}
            <Icon name="spark" />
          </button>
          {generated && (
            <div className="export-actions">
              <a
                className="button button-secondary"
                href={generated.url}
                download={generated.file.name}
              >
                <Icon name="download" />
                Download PNG
              </a>
              {canShare(generated) && (
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={share}
                >
                  <Icon name="share" />
                  Share card
                </button>
              )}
            </div>
          )}
          <p className="studio-status" role="status">
            {status}
          </p>
          <p className="studio-privacy">
            <Icon name="lock" /> Your photo stays on your device. The card is
            for sharing. Registration takes place on Commudle.
          </p>
        </form>
      </div>
      <dialog
        ref={dialog}
        className="camera-dialog"
        aria-labelledby="camera-title"
        onCancel={(e) => {
          e.preventDefault();
          closeCamera();
        }}
      >
        <div className="camera-header">
          <h3 id="camera-title">Take a photo</h3>
          <button
            type="button"
            className="icon-button"
            onClick={() => closeCamera()}
            aria-label="Close camera"
          >
            <Icon name="close" />
          </button>
        </div>
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          aria-label="Live camera preview"
        />
        {!cameraReady && <p role="status">Waiting for camera access…</p>}
        <div className="camera-actions">
          <button
            type="button"
            onClick={() => closeCamera()}
            className="button button-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!cameraReady}
            className="button button-primary"
            onClick={capture}
          >
            <Icon name="camera" />
            Capture photo
          </button>
        </div>
      </dialog>
    </section>
  );
}
