import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { livePhotoAngles } from '../../utils/applicationData.js';

export default function IdentityPhotos({ documents = [] }) {
  const [preview, setPreview] = useState(null);
  const photos = livePhotoAngles.map((angle) => ({
    ...angle,
    document: documents.find((d) => d.category === angle.category),
  }));
  return (
    <>
      <section className="panel identity-photos">
        <div className="section-title">
          <div>
            <h2>Identity & Live Verification Photos</h2>
            <p>Captured during the student application submission.</p>
          </div>
          <ShieldCheck size={18} />
        </div>
        <div className="identity-photo-grid">
          {photos.map((photo) => (
            <div className="identity-photo" key={photo.key}>
              <button
                type="button"
                className="identity-photo-preview"
                disabled={!photo.document}
                onClick={() =>
                  photo.document &&
                  setPreview({
                    src: "/api/documents/" + photo.document.id + "/download",
                    title: photo.label,
                  })
                }
              >
                {photo.document ? (
                  <img
                    src={"/api/documents/" + photo.document.id + "/download"}
                    alt={photo.label + " live verification"}
                  />
                ) : (
                  <span>Photo not available</span>
                )}
                <i>View</i>
              </button>
              <b>{photo.label}</b>
            </div>
          ))}
        </div>
      </section>
      {preview && (
        <div
          className="photo-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={preview.title + " photo preview"}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreview(null);
          }}
        >
          <button
            type="button"
            className="photo-lightbox-close"
            onClick={() => setPreview(null)}
            aria-label="Close preview"
          >
            ×
          </button>
          <img src={preview.src} alt={preview.title + " live verification"} />
          <b>{preview.title}</b>
        </div>
      )}
    </>
  );
}
