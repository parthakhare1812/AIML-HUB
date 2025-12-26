import React, { useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const App = () => {
  const [activeTab, setActiveTab] = useState('challenge'); // challenge, roadmap, review
  const [items, setItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState(null);

  // --- STORAGE ---
  const [completedDays, setCompletedDays] = useState(() => JSON.parse(localStorage.getItem('aiml-progress') || '[]'));
  const [notes, setNotes] = useState(() => JSON.parse(localStorage.getItem('aiml-notes') || '{}'));

  useEffect(() => localStorage.setItem('aiml-progress', JSON.stringify(completedDays)), [completedDays]);
  useEffect(() => localStorage.setItem('aiml-notes', JSON.stringify(notes)), [notes]);

  const handleNoteChange = (content) => {
    const key = selected.day ? `day-${selected.day}` : `roadmap-${selected.title}`;
    setNotes(prev => ({ ...prev, [key]: content }));
  };

  // --- PDF EXPORT ---
  const downloadPDF = () => {
    const input = document.getElementById('report-area');
    html2canvas(input, { scale: 2 }).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      pdf.addImage(imgData, 'PNG', 0, 0, 210, (canvas.height * 210) / canvas.width);
      pdf.save("AIML_Summary.pdf");
    });
  };

  useEffect(() => {
    if (activeTab === 'review') return;
    const api = activeTab === 'challenge' ? 'challenge/grid' : 'roadmap';
    fetch(`http://localhost:8000/api/${api}`).then(res => res.json()).then(data => {
      setItems(data);
      setFilteredItems(data);
    });
  }, [activeTab]);

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-slate-800 font-sans">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col">
        <div className="flex items-center gap-2 mb-10 px-2 font-black text-xl">
          <div className="w-8 h-8 bg-blue-600 rounded-lg" /> AI<span className="text-blue-600">HUB</span>
        </div>
        <nav className="space-y-1">
          {['challenge', 'roadmap', 'review'].map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} 
              className={`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold capitalize transition-all ${activeTab === tab ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-slate-500 hover:bg-slate-50'}`}>
              {tab === 'challenge' ? '100 Day Sprint' : tab === 'roadmap' ? 'Curriculum' : '📝 Review Notes'}
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between">
          <h2 className="font-bold text-lg capitalize">{activeTab} Mode</h2>
          <button onClick={downloadPDF} className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold">Export PDF</button>
        </header>

        <div className="flex-1 p-8 overflow-y-auto" id="report-area">
          {activeTab === 'review' ? (
            /* --- REVIEW MODE VIEW --- */
            <div className="max-w-4xl mx-auto space-y-6 animate-in">
              <div className="bg-blue-600 p-8 rounded-3xl text-white mb-10 shadow-xl">
                <h1 className="text-3xl font-black mb-2">Knowledge Summary</h1>
                <p className="opacity-80">Reviewing {Object.keys(notes).length} documented modules.</p>
              </div>
              
              {Object.keys(notes).length > 0 ? (
                Object.entries(notes).map(([key, text]) => (
                  <div key={key} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{key.replace('-', ' ')}</span>
                    <p className="mt-3 text-slate-700 leading-relaxed font-medium italic">"{text}"</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-20 text-slate-400">No notes found. Start documenting in the modules!</div>
              )}
            </div>
          ) : (
            /* --- STANDARD DASHBOARD VIEW --- */
            <div className="grid grid-cols-12 gap-6 h-full">
              {/* Selector Widget */}
              <section className="col-span-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit">
                <div className="grid grid-cols-5 gap-2">
                  {activeTab === 'challenge' ? items.map(i => (
                    <button key={i.day} onClick={() => fetch(`http://localhost:8000/api/details/challenge/${i.day}`).then(r=>r.json()).then(setSelected)} 
                      className={`aspect-square rounded-lg font-bold text-xs border ${completedDays.includes(i.day) ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>{i.day}</button>
                  )) : items.map((i, idx) => (
                    <button key={idx} onClick={() => fetch(`http://localhost:8000/api/details/roadmap/${i.title}`).then(r=>r.json()).then(setSelected)} 
                      className="col-span-5 text-left p-3 rounded-xl border border-slate-100 bg-slate-50 text-xs font-bold text-slate-600 mb-1">{i.title}</button>
                  ))}
                </div>
              </section>

              {/* Detail & Note-Taking Widget */}
              <section className="col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-8 flex flex-col">
                {selected ? (
                  <>
                    <h1 className="text-2xl font-black mb-4">{selected.title}</h1>
                    <div className="grid grid-cols-2 gap-6 flex-1">
                      <div className="space-y-4">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase">Description</h4>
                        <p className="text-sm text-slate-600 leading-relaxed">{selected.description}</p>
                        {selected.code_snippets?.map((code, i) => (
                          <pre key={i} className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-[10px]"><code>{code}</code></pre>
                        ))}
                      </div>
                      <div className="flex flex-col border-l border-slate-100 pl-6">
                        <h4 className="text-[10px] font-bold text-blue-600 uppercase mb-4">Your Notes</h4>
                        <textarea 
                          value={selected.day ? (notes[`day-${selected.day}`] || '') : (notes[`roadmap-${selected.title}`] || '')}
                          onChange={(e) => handleNoteChange(e.target.value)}
                          className="flex-1 w-full p-4 bg-blue-50/30 rounded-xl text-sm focus:outline-none resize-none"
                          placeholder="Document your findings..."
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="m-auto text-slate-300 italic">Select a module to view and edit notes</div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;