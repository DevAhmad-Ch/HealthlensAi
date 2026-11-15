import { ImagePlus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

const MAX_FILES = 3;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface FileUploadProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
}

export function FileUpload({ files, onFilesChange }: FileUploadProps) {
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );

  useEffect(
    () => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)),
    [previews],
  );

  function addFiles(selected: FileList | null) {
    if (!selected?.length) return;
    setError(null);
    const next = [...files];
    for (const file of Array.from(selected)) {
      if (!ACCEPTED_TYPES.has(file.type)) {
        setError("Choose a JPEG, PNG, or WebP image.");
        continue;
      }
      if (file.size === 0 || file.size > MAX_FILE_BYTES) {
        setError("Each image must be smaller than 5 MB.");
        continue;
      }
      if (next.length >= MAX_FILES) {
        setError(`You can add up to ${MAX_FILES} images.`);
        break;
      }
      if (!next.some((existing) => existing.name === file.name && existing.size === file.size)) {
        next.push(file);
      }
    }
    onFilesChange(next);
    if (next.length === MAX_FILES && selected.length > MAX_FILES) {
      setError(`You can add up to ${MAX_FILES} images.`);
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeFile(fileToRemove: File) {
    onFilesChange(files.filter((file) => file !== fileToRemove));
    setError(null);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Optional photos</p>
          <p className="mt-1 text-xs text-slate-500">
            JPEG, PNG, or WebP. Up to 3 images, 5 MB each.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50">
          <ImagePlus aria-hidden="true" size={17} />
          Add photos
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) => addFiles(event.target.files)}
            className="sr-only"
          />
        </label>
      </div>

      {previews.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {previews.map(({ file, url }) => (
            <li
              key={`${file.name}-${file.lastModified}-${file.size}`}
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
            >
              <img src={url} alt={`Selected image: ${file.name}`} className="h-32 w-full object-cover" />
              <button
                type="button"
                onClick={() => removeFile(file)}
                aria-label={`Remove ${file.name}`}
                className="absolute right-2 top-2 rounded-full bg-white/95 p-1.5 text-slate-800 shadow hover:bg-white"
              >
                <X aria-hidden="true" size={16} />
              </button>
              <p className="truncate px-2 py-1 text-xs text-slate-600">{file.name}</p>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
