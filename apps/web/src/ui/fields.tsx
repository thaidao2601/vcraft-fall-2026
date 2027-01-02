import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { mediaUrl } from '@vcraft/contracts';
import { imageProblem, imageTypes } from '../http';

export const ErrorsContext = createContext<Record<string, string>>({});

export function useField(name?: string, problem?: string, hint?: string) {
  const id = useId();
  const fields = useContext(ErrorsContext);
  const error = problem || (name && fields[name]);
  return {
    attributes: {
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error || hint ? id : undefined,
    },
    message: error ? (
      <span className="field-error" role="alert" id={id}>
        {error}
      </span>
    ) : hint ? (
      <small className="muted" id={id}>
        {hint}
      </small>
    ) : null,
  };
}

export function Input({
  label,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const { attributes, message } = useField(props.name, undefined, hint);
  return (
    <div className="field">
      <label>
        <span>{label}</span>
        <input {...attributes} {...props} />
      </label>
      {message}
    </div>
  );
}

export function Select({
  label,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const { attributes, message } = useField(props.name);
  return (
    <div className="field">
      <label>
        <span>{label}</span>
        <select {...attributes} {...props} />
      </label>
      {message}
    </div>
  );
}

export function Textarea({
  label,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const { attributes, message } = useField(props.name);
  return (
    <div className="field">
      <label>
        <span>{label}</span>
        <textarea rows={4} {...attributes} {...props} />
      </label>
      {message}
    </div>
  );
}

function SavedImage({ id, alt }: { id: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <span className="field-error" role="alert">
        Không tải được ảnh. Hãy tải lại trang.
      </span>
    );
  return <img src={mediaUrl(id, 'thumb')} alt={alt} onError={() => setFailed(true)} />;
}

export function ImageFields({
  name = 'photos',
  label = 'Hình ảnh',
  existing = [],
}: {
  name?: string;
  label?: string;
  existing?: string[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [kept, setKept] = useState(existing);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [readError, setReadError] = useState('');
  const problem = imageProblem(files, kept.length);
  const error = problem || readError;
  const reading = !error && files.length > previews.length;
  const { attributes, message } = useField(
    name,
    error,
    'JPEG, PNG hoặc WebP. Tối đa 8 ảnh, 5 MiB và 40 triệu điểm ảnh mỗi ảnh.',
  );

  useEffect(() => {
    const form = input.current?.form;
    function reset() {
      setFiles([]);
      setKept(existing);
    }
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [existing]);

  useEffect(() => {
    setPreviews([]);
    setReadError('');
    if (problem || !files.length) return;
    // Express cho phép data: trong img-src. Chỉ gửi File gốc khi lưu form.
    const readers = files.map(() => new FileReader());
    let cancelled = false;
    const images = files.map(
      (file, i) =>
        new Promise<string>((resolve, reject) => {
          const reader = readers[i];
          reader.onerror = reject;
          reader.onload = () => {
            const image = new Image();
            image.onload = () => {
              if (image.naturalWidth * image.naturalHeight > 40_000_000) reject();
              else resolve(image.src);
            };
            image.onerror = reject;
            image.src = String(reader.result);
          };
          reader.readAsDataURL(file);
        }),
    );
    Promise.all(images)
      .then((urls) => {
        if (!cancelled) setPreviews(urls);
      })
      .catch(() => {
        if (!cancelled)
          setReadError('Không đọc được ảnh. Chọn lại ảnh hợp lệ, tối đa 40 triệu điểm ảnh.');
      });
    return () => {
      cancelled = true;
      readers.forEach((reader) => reader.abort());
    };
  }, [files, problem]);

  useEffect(() => {
    input.current?.setCustomValidity(error || (reading ? 'Hãy chờ ảnh tải xong.' : ''));
  }, [error, reading]);

  return (
    <div className="field image-field">
      <label>
        <span>{label}</span>
        <span className="file-control">
          <input
            {...attributes}
            ref={input}
            type="file"
            name={name}
            multiple
            accept={imageTypes.join(',')}
            onChange={(event) => {
              setPreviews([]);
              setReadError('');
              setFiles(Array.from(event.currentTarget.files ?? []));
            }}
          />
          <span aria-hidden="true">{files.length ? 'Chọn lại' : 'Chọn ảnh'}</span>
          <small aria-hidden="true">
            {files.length
              ? `Đã chọn ${files.length} tệp`
              : existing.length
                ? 'Thêm ảnh mới'
                : 'Chưa chọn ảnh'}
          </small>
        </span>
      </label>
      {message}
      {existing.length > 0 && (
        <>
          <strong>Ảnh đã lưu</strong>
          <div className="image-picker">
            {existing.map((id, i) => (
              <label key={id}>
                <SavedImage id={id} alt={`${label} đã lưu ${i + 1}`} />
                <span>
                  <input
                    name={`${name}Keep`}
                    value={id}
                    type="checkbox"
                    checked={kept.includes(id)}
                    onChange={(event) =>
                      setKept(
                        event.target.checked ? [...kept, id] : kept.filter((value) => value !== id),
                      )
                    }
                  />
                  Giữ ảnh {i + 1}
                </span>
              </label>
            ))}
          </div>
        </>
      )}
      {reading && <span role="status">Đang đọc ảnh…</span>}
      {previews.length > 0 && (
        <>
          <strong role="status">Ảnh mới chọn ({previews.length})</strong>
          <div className="image-picker">
            {previews.map((url, i) => (
              <figure key={i}>
                <img src={url} alt={`${label} mới chọn ${i + 1}`} />
                <figcaption>{files[i]?.name}</figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
      {files.length > 0 && (
        <button
          type="button"
          className="text-button clear-images"
          onClick={() => {
            const picker = input.current!;
            picker.value = '';
            picker.dispatchEvent(new Event('change', { bubbles: true }));
          }}
        >
          Bỏ lựa chọn mới
        </button>
      )}
    </div>
  );
}
