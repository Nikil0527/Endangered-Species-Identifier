import { useState } from "react";

export default function ImageUpload({ onSubmit, loading }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  function handleFileChange(e) {
    const selected = e.target.files[0];
    if (!selected) return;
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (file) onSubmit(file);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="file" accept="image/*" onChange={handleFileChange} />
      {previewUrl && (
        <img src={previewUrl} alt="preview" style={{ maxWidth: "300px" }} />
      )}
      <button type="submit" disabled={!file || loading}>
        {loading ? "Identifying..." : "Identify"}
      </button>
    </form>
  );
}
