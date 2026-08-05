import { useState } from "react";

export default function ImageUpload({ onSubmit, loading }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  function selectFile(selected) {
    if (!selected || !selected.type.startsWith("image/")) return;
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  function handleFileChange(e) {
    selectFile(e.target.files[0]);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    selectFile(e.dataTransfer.files[0]);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (file) onSubmit(file);
  }

  return (
    <form onSubmit={handleSubmit}>
      <label
        className={`dropzone${isDragging ? " dropzone-active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input type="file" accept="image/*" onChange={handleFileChange} hidden />
        {previewUrl ? (
          <img src={previewUrl} alt="Selected photo to identify" />
        ) : (
          <span className="dropzone-text">
            Drag a photo here, or click to choose a file
          </span>
        )}
      </label>
      <button type="submit" disabled={!file || loading}>
        {loading ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Identifying...
          </>
        ) : (
          "Identify"
        )}
      </button>
    </form>
  );
}
