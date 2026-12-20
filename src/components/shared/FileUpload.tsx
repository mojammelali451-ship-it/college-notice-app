import { useRef, useState } from 'react'
import { Upload, X, FileText, Image as ImageIcon } from 'lucide-react'
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE, MAX_FILES, bytesToReadable } from '@/lib/utils'

interface Props {
  files: File[]
  onChange: (files: File[]) => void
}

export function FileUpload({ files, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const validate = (list: File[]): { ok: File[]; err: string | null } => {
    if (list.length + files.length > MAX_FILES) return { ok: [], err: `Max ${MAX_FILES} files.` }
    const bad = list.find(
      (f) => !ALLOWED_MIME_TYPES.includes(f.type) || f.size > MAX_FILE_SIZE,
    )
    if (bad) return { ok: [], err: `"${bad.name}" is not an allowed type or exceeds 10MB.` }
    return { ok: list, err: null }
  }

  const handleFiles = (incoming: FileList | null) => {
    if (!incoming) return
    const arr = Array.from(incoming)
    const { ok, err } = validate(arr)
    setError(err)
    if (ok.length) onChange([...files, ...ok])
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          handleFiles(e.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 cursor-pointer text-center transition-colors ${
          dragOver ? 'border-primary bg-primary-50' : 'border-line hover:border-primary/50'
        }`}
      >
        <Upload className="size-6 mx-auto text-muted mb-2" />
        <p className="text-sm font-medium text-ink">Drop files here or click to upload</p>
        <p className="text-xs text-muted mt-1">
          PDF, JPG, PNG, DOCX — max 10MB each, up to {MAX_FILES} files
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_MIME_TYPES.join(',')}
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      {error && <p className="text-xs text-danger mt-2">{error}</p>}
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((f, i) => (
            <li
              key={i}
              className="flex items-center justify-between gap-3 p-2 rounded-md border border-line bg-white"
            >
              <div className="flex items-center gap-2 min-w-0">
                {f.type.startsWith('image/') ? (
                  <ImageIcon className="size-4 text-muted shrink-0" />
                ) : (
                  <FileText className="size-4 text-muted shrink-0" />
                )}
                <span className="text-sm truncate">{f.name}</span>
                <span className="text-xs text-muted shrink-0">{bytesToReadable(f.size)}</span>
              </div>
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={(e) => {
                  e.stopPropagation()
                  onChange(files.filter((_, idx) => idx !== i))
                }}
                className="p-1 rounded-md text-muted hover:text-danger hover:bg-bg"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
