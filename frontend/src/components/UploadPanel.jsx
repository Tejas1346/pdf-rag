import { useRef, useState } from 'react';
import { uploadPDF } from '../api/client';
import { FileText as DocumentIcon, CheckCircle2 as CheckIcon, AlertCircle as AlertIcon } from 'lucide-react';

const STATUS = {
  IDLE: 'idle',
  UPLOADING: 'uploading',
  PROCESSING: 'processing',
  DONE: 'done',
  ERROR: 'error',
};

export default function UploadPanel({ onReady }) {
  const inputRef = useRef(null);
  const [status, setStatus] = useState(STATUS.IDLE);
  const [progress, setProgress] = useState(0);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  async function handleFile(file) {
    if (!file || file.type !== 'application/pdf') {
      setError('Please upload a valid PDF file.');
      setStatus(STATUS.ERROR);
      return;
    }

    setError('');
    setStatus(STATUS.UPLOADING);
    setProgress(0);

    try {
      setStatus(STATUS.PROCESSING);
      const result = await uploadPDF(file, setProgress);
      setInfo(result);
      setStatus(STATUS.DONE);
      onReady(result.filename);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Upload failed.');
      setStatus(STATUS.ERROR);
    }
  }

  function onInputChange(e) {
    if (e.target.files[0]) handleFile(e.target.files[0]);
  }

  function onDrop(e) {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  }

  const isLoading = status === STATUS.UPLOADING || status === STATUS.PROCESSING;

  return (
    <div className="w-full max-w-xl mx-auto">
      {/* Drop Zone */}
      <div
        onClick={() => !isLoading && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`
          relative flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-10 transition-all cursor-pointer select-none
          ${dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'}
          ${status === STATUS.DONE ? 'border-emerald-400 bg-emerald-50' : ''}
          ${status === STATUS.ERROR ? 'border-red-400 bg-red-50' : ''}
          ${isLoading ? 'cursor-not-allowed opacity-70' : ''}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={onInputChange}
          disabled={isLoading}
        />

        {/* Icon */}
        <div className={status === STATUS.DONE ? 'text-emerald-500' : status === STATUS.ERROR ? 'text-red-400' : 'text-blue-400'}>
          {status === STATUS.DONE
            ? <CheckIcon className="w-10 h-10" />
            : status === STATUS.ERROR
            ? <AlertIcon className="w-10 h-10" />
            : <DocumentIcon className="w-10 h-10" />}
        </div>

        {/* Label */}
        {status === STATUS.IDLE && (
          <>
            <p className="text-base font-semibold text-gray-700">Drop your PDF here or click to browse</p>
            <p className="text-sm text-gray-400">Only PDF files are accepted</p>
          </>
        )}

        {status === STATUS.UPLOADING && (
          <p className="text-sm font-medium text-blue-600 animate-pulse">Uploading… {progress}%</p>
        )}

        {status === STATUS.PROCESSING && (
          <div className="flex flex-col items-center gap-2 text-blue-700">
            <Spinner />
            <p className="text-sm font-medium animate-pulse">Extracting text & generating embeddings…</p>
            <p className="text-xs text-gray-500">This may take a minute — Ollama is working locally</p>
          </div>
        )}

        {status === STATUS.DONE && info && (
          <div className="text-center">
            <p className="font-semibold text-emerald-700">{info.filename}</p>
            <p className="text-sm text-gray-500 mt-1">{info.chunks} chunks stored in MongoDB</p>
            <p className="text-xs text-emerald-600 mt-1">Ready — you can now ask questions below</p>
          </div>
        )}

        {status === STATUS.ERROR && (
          <p className="text-sm font-medium text-red-600">{error}</p>
        )}
      </div>

      {/* Re-upload button when done */}
      {status === STATUS.DONE && (
        <button
          onClick={() => { setStatus(STATUS.IDLE); setInfo(null); inputRef.current?.click(); }}
          className="mt-3 w-full text-sm text-gray-500 hover:text-blue-600 underline"
        >
          Upload a different PDF
        </button>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-8 w-8 text-blue-500" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
}
