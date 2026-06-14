import { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import AuthPage from './components/AuthPage';
import UploadPanel from './components/UploadPanel';
import ChatWindow from './components/ChatWindow';
import { fetchDocuments, deleteDocument } from './api/client';
import { FileText as DocumentIcon, MessageSquare as ChatIcon, FileSearch as LogoMark } from 'lucide-react';

export default function App() {
  const { isAuthenticated, user, logout } = useAuth();

  if (!isAuthenticated) return <AuthPage />;

  return <MainApp user={user} logout={logout} />;
}

function MainApp({ user, logout }) {
  const [documents, setDocuments] = useState([]);
  const [activeDoc, setActiveDoc] = useState(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  async function loadDocuments() {
    try {
      const docs = await fetchDocuments();
      setDocuments(docs);
      if (docs.length > 0 && !activeDoc) setActiveDoc(docs[0].name);
    } catch {
      // silently fail — user may not have any docs yet
    }
  }

  function handleUploaded(filename) {
    loadDocuments();
    setActiveDoc(filename);
  }

  async function handleDelete(name) {
    await deleteDocument(name);
    const remaining = documents.filter((d) => d.name !== name);
    setDocuments(remaining);
    if (activeDoc === name) setActiveDoc(remaining[0]?.name || null);
  }

  return (
    <div className="min-h-screen bg-slate-800 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <LogoMark className="w-7 h-7 text-blue-400" />
          <div>
            <h1 className="text-lg font-bold text-white leading-none">PDF Q&amp;A</h1>
            <p className="text-xs text-blue-300 mt-0.5">Powered by Llama 3 · Runs 100% locally</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-400 hidden sm:block">{user.email}</span>
          <button
            onClick={logout}
            className="text-xs text-slate-400 hover:text-white border border-slate-600 hover:border-slate-500 px-3 py-1.5 rounded-lg transition"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Main layout */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden" style={{ maxHeight: 'calc(100vh - 64px)' }}>

        {/* Left panel */}
        <section className="lg:w-[380px] shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-700 overflow-y-auto">

          {/* Upload */}
          <div className="p-5 border-b border-slate-700">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Upload PDF</h2>
            <UploadPanel onReady={handleUploaded} />
          </div>

          {/* Document Library */}
          <div className="p-5 flex-1">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">
              Your Documents
              {documents.length > 0 && (
                <span className="ml-2 text-xs bg-blue-600 text-white px-1.5 py-0.5 rounded-full">
                  {documents.length}
                </span>
              )}
            </h2>

            {documents.length === 0 ? (
              <p className="text-xs text-slate-500 mt-2">No documents yet. Upload a PDF above.</p>
            ) : (
              <ul className="space-y-2">
                {documents.map((doc) => (
                  <li key={doc.name}>
                    <div
                      onClick={() => setActiveDoc(doc.name)}
                      className={`flex items-center gap-3 rounded-md px-3 py-2.5 cursor-pointer group transition ${
                        activeDoc === doc.name
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                      }`}
                    >
                      <DocumentIcon className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-medium truncate flex-1">{doc.name}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(doc.name); }}
                        className={`opacity-0 group-hover:opacity-100 text-xs px-1.5 py-0.5 rounded transition ${
                          activeDoc === doc.name
                            ? 'hover:bg-blue-700 text-slate-300 hover:text-white'
                            : 'hover:bg-slate-600 text-slate-500 hover:text-white'
                        }`}
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Right panel: Chat */}
        <section className="flex-1 flex flex-col bg-gray-50 overflow-hidden">
          {activeDoc ? (
            <ChatWindow source={activeDoc} key={activeDoc} />
          ) : (
            <EmptyChat />
          )}
        </section>
      </main>
    </div>
  );
}

function EmptyChat() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center p-8">
      <ChatIcon className="w-12 h-12 text-gray-300" />
      <h3 className="text-xl font-semibold text-gray-700">No document selected</h3>
      <p className="text-sm text-gray-400 max-w-xs">
        Upload a PDF or select one from your library on the left to start chatting.
      </p>
    </div>
  );
}
