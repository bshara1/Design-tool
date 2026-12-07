
import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { DiffViewer } from './components/DiffViewer';
import { AuditReport } from './components/AuditReport';
import { compareImages } from './services/diffService';
import { analyzeDesignDiff } from './services/geminiService';
import { fetchFigmaImage, parseFigmaUrl } from './services/figmaService';
import { ComparisonState, AuditIssue } from './types';

const App: React.FC = () => {
  const [state, setState] = useState<ComparisonState>({
    figmaImage: null,
    figmaToken: localStorage.getItem('figma_token') || '',
    figmaFileUrl: '',
    actualImage: null,
    actualUrl: '',
    useUrl: false,
    useFigmaLive: false,
    targetWidth: 375,
    targetHeight: 812,
    isComparing: false,
    isLoadingFigma: false,
    issues: [],
    diffResult: null,
  });

  useEffect(() => {
    if (state.figmaToken) {
      localStorage.setItem('figma_token', state.figmaToken);
    }
  }, [state.figmaToken]);

  const handleUpload = (type: 'figma' | 'actual', dataUrl: string) => {
    setState(prev => ({
      ...prev,
      [type === 'figma' ? 'figmaImage' : 'actualImage']: dataUrl,
      diffResult: null,
      issues: [],
    }));
  };

  const syncFigma = async () => {
    if (!state.figmaToken) {
      alert("الرجاء إدخال Figma Personal Access Token أولاً.");
      return;
    }

    if (!state.figmaFileUrl) {
      alert("الرجاء إدخال رابط ملف Figma (تأكد من اختيار Frame محدد).");
      return;
    }
    
    const { fileKey, nodeId } = parseFigmaUrl(state.figmaFileUrl);
    
    if (!fileKey) {
      alert("لم نتمكن من العثور على File Key في الرابط. تأكد أنه رابط Figma صحيح.");
      return;
    }

    if (!nodeId) {
      alert("لم نتمكن من العثور على Node ID. يرجى الضغط على الـ Frame المطلوب في Figma ثم نسخ الرابط.");
      return;
    }

    setState(prev => ({ ...prev, isLoadingFigma: true }));
    try {
      const dataUrl = await fetchFigmaImage(state.figmaToken, fileKey, nodeId);
      setState(prev => ({ 
        ...prev, 
        figmaImage: dataUrl, 
        isLoadingFigma: false,
        diffResult: null,
        issues: []
      }));
    } catch (error: any) {
      console.error("Figma Sync Error:", error);
      alert(`خطأ: ${error.message}`);
      setState(prev => ({ ...prev, isLoadingFigma: false }));
    }
  };

  const handleStartComparison = async () => {
    if (!state.figmaImage || !state.actualImage) {
      alert("يرجى التأكد من توفر التصميم (Figma) واللقطة الفعلية (Screenshot).");
      return;
    }

    setState(prev => ({ ...prev, isComparing: true }));

    try {
      const diffData = await compareImages(state.figmaImage, state.actualImage);
      
      const dimensionIssues: AuditIssue[] = [];
      if (diffData.dimensions.actual.width !== state.targetWidth || diffData.dimensions.actual.height !== state.targetHeight) {
        dimensionIssues.push({
          id: 'dim-mismatch',
          title: 'Container Size Mismatch',
          description: `المقاس الفعلي (${diffData.dimensions.actual.width}x${diffData.dimensions.actual.height}) لا يطابق المقاس المستهدف المعرف في الإعدادات.`,
          severity: 'critical',
          category: 'resolution',
          expected: `${state.targetWidth}x${state.targetHeight} px`,
          actual: `${diffData.dimensions.actual.width}x${diffData.dimensions.actual.height} px`,
        });
      }

      const aiIssues = await analyzeDesignDiff(state.figmaImage, state.actualImage, state.targetWidth, state.targetHeight);

      setState(prev => ({
        ...prev,
        isComparing: false,
        diffResult: diffData,
        issues: [...dimensionIssues, ...aiIssues],
      }));
    } catch (error) {
      console.error("Comparison failed:", error);
      setState(prev => ({ ...prev, isComparing: false }));
      alert("فشلت عملية المقارنة. تأكد من أن الصور صالحة.");
    }
  };

  const reset = () => {
    setState(prev => ({
      ...prev,
      figmaImage: null,
      actualImage: null,
      diffResult: null,
      issues: [],
      isComparing: false,
      actualUrl: ''
    }));
  };

  const canCompare = state.figmaImage && state.actualImage;

  return (
    <div className="min-h-screen bg-dark-950 flex flex-col selection:bg-indigo-500/30">
      <Header onReset={reset} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 space-y-8">
        
        <section className="bg-dark-900/50 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/5 shadow-2xl space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-3 h-8 bg-indigo-500 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.5)]"></div>
              <div>
                <h2 className="text-xl font-black text-white uppercase tracking-tighter">Project Config</h2>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Setup your audit environment</p>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-4">
              {!state.figmaToken ? (
                <div className="flex items-center gap-2 bg-dark-800 p-1.5 rounded-2xl border border-gray-700 shadow-inner">
                  <input 
                    type="password" 
                    placeholder="Figma Access Token..."
                    className="bg-transparent px-4 py-2 text-xs text-gray-300 w-56 outline-none"
                    value={state.figmaToken || ''}
                    onChange={(e) => setState(p => ({...p, figmaToken: e.target.value}))}
                  />
                  <a href="https://www.figma.com/settings/developers" target="_blank" className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase px-4 py-2 rounded-xl transition-all">Get Token</a>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-2xl">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">Figma Authorized</span>
                  <button onClick={() => { setState(p => ({...p, figmaToken: ''})); localStorage.removeItem('figma_token'); }} className="text-gray-500 hover:text-red-400 transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2.5}/></svg>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block ml-1">Viewport Width</label>
              <div className="relative">
                <input type="number" value={state.targetWidth} onChange={(e) => setState(p => ({...p, targetWidth: Number(e.target.value)}))}
                  className="w-full bg-dark-800 border border-gray-700 rounded-2xl px-5 py-3.5 font-black text-indigo-400 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all shadow-inner" />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-gray-600">PX</span>
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block ml-1">Viewport Height</label>
              <div className="relative">
                <input type="number" value={state.targetHeight} onChange={(e) => setState(p => ({...p, targetHeight: Number(e.target.value)}))}
                  className="w-full bg-dark-800 border border-gray-700 rounded-2xl px-5 py-3.5 font-black text-indigo-400 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all shadow-inner" />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-gray-600">PX</span>
              </div>
            </div>
            <div className="space-y-3 md:col-span-2">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block ml-1">Build Inspection Method</label>
              <div className="flex bg-dark-800 p-1.5 rounded-2xl border border-gray-700 shadow-inner">
                <button onClick={() => setState(p => ({...p, useUrl: false}))}
                  className={`flex-1 py-3 text-[11px] font-black uppercase tracking-widest rounded-xl transition-all ${!state.useUrl ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}>Upload Screenshot</button>
                <button onClick={() => setState(p => ({...p, useUrl: true}))}
                  className={`flex-1 py-3 text-[11px] font-black uppercase tracking-widest rounded-xl transition-all ${state.useUrl ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}>Live Website Link</button>
              </div>
            </div>
          </div>
        </section>

        {!state.diffResult && !state.isComparing && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black text-white flex items-center gap-3">
                    <span className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center text-lg border border-indigo-500/20 shadow-lg">1</span>
                    Design Target
                  </h2>
                  <div className="bg-dark-900/50 p-1 rounded-xl border border-gray-800 flex shadow-sm">
                    <button onClick={() => setState(p => ({...p, useFigmaLive: false}))} className={`px-4 py-1.5 text-[9px] font-black uppercase rounded-lg transition-all ${!state.useFigmaLive ? 'bg-dark-800 text-indigo-400 border border-gray-700' : 'text-gray-500'}`}>Static PNG</button>
                    <button onClick={() => setState(p => ({...p, useFigmaLive: true}))} className={`px-4 py-1.5 text-[9px] font-black uppercase rounded-lg transition-all ${state.useFigmaLive ? 'bg-dark-800 text-indigo-400 border border-gray-700' : 'text-gray-500'}`}>Figma Live</button>
                  </div>
                </div>

                {state.useFigmaLive ? (
                  <div className="h-[520px] bg-dark-900 border-2 border-dashed border-indigo-500/20 rounded-[3rem] p-10 flex flex-col justify-center transition-all group hover:border-indigo-500/40">
                    {state.figmaImage ? (
                      <div className="relative h-full animate-in fade-in zoom-in duration-500">
                        <img src={state.figmaImage} className="h-full w-full object-contain drop-shadow-2xl" alt="Figma Design" />
                        <button onClick={() => setState(p => ({...p, figmaImage: null}))} className="absolute top-2 right-2 p-3 bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white rounded-2xl transition-all border border-red-500/20 shadow-xl">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeWidth={2}/></svg>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-6 text-center">
                        <div className="w-20 h-20 mx-auto bg-dark-800 rounded-3xl flex items-center justify-center text-indigo-400 shadow-2xl border border-gray-700 group-hover:scale-110 transition-transform duration-500">
                           <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 015.656 0l4 4a4 4 0 01-5.656 5.656l-1.101-1.101" /></svg>
                        </div>
                        <div className="space-y-2">
                          <p className="font-black text-xl text-white tracking-tight">Sync Figma Design</p>
                          <p className="text-xs text-gray-500 px-6 leading-relaxed">أدخل رابط الـ Frame من فيجما لسحب التصميم مباشرة بجودة عالية.</p>
                        </div>
                        <div className="space-y-3">
                          <input type="text" placeholder="https://www.figma.com/design/..." value={state.figmaFileUrl} onChange={(e) => setState(p => ({...p, figmaFileUrl: e.target.value}))} 
                            className="w-full bg-dark-800 border border-gray-700 rounded-2xl px-5 py-4 text-xs text-gray-200 outline-none focus:ring-2 focus:ring-indigo-500/50 shadow-inner" />
                          <button onClick={syncFigma} disabled={state.isLoadingFigma} className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-indigo-900/40 transition-all active:scale-95 disabled:opacity-50">
                            {state.isLoadingFigma ? (
                              <div className="flex items-center justify-center gap-2">
                                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                                Syncing Design...
                              </div>
                            ) : 'Import From Figma'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <ImageUploader id="figma-upload" label="Upload Design PNG" value={state.figmaImage} onUpload={(url) => handleUpload('figma', url)} />
                )}
              </div>

              <div className="space-y-6">
                <h2 className="text-xl font-black text-white flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-purple-500/10 text-purple-400 flex items-center justify-center text-lg border border-purple-500/20 shadow-lg">2</span>
                  Build Implementation
                </h2>
                
                {state.useUrl ? (
                  <div className="flex flex-col h-[520px] space-y-4">
                    <div className="relative">
                      <input 
                        type="url" 
                        placeholder="https://your-website.com" 
                        value={state.actualUrl || ''} 
                        onChange={(e) => setState(p => ({...p, actualUrl: e.target.value}))}
                        className="w-full bg-dark-800 border border-gray-700 rounded-2xl px-6 py-4 text-xs text-gray-200 outline-none focus:ring-2 focus:ring-purple-500/50 shadow-inner" 
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                        <span className="text-[9px] font-black text-purple-400 bg-purple-500/10 px-2 py-1 rounded-md uppercase border border-purple-500/20">Live</span>
                      </div>
                    </div>
                    
                    <div className="flex-1 bg-dark-900 border-2 border-dashed border-purple-500/20 rounded-[3rem] overflow-hidden relative group transition-all hover:border-purple-500/40">
                      {state.actualUrl ? (
                        <div className="w-full h-full flex flex-col">
                           <div className="bg-dark-800/80 backdrop-blur p-2.5 text-[9px] font-black text-gray-400 uppercase text-center border-b border-gray-700/50 flex justify-center items-center gap-3">
                             <div className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                             Rendered Preview: {state.targetWidth}x{state.targetHeight}
                           </div>
                           <div className="flex-1 overflow-auto flex items-start justify-center p-6 bg-dark-950/50 custom-scrollbar">
                             <div style={{ width: state.targetWidth, height: state.targetHeight }} className="bg-white shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] relative overflow-hidden ring-1 ring-white/10 shrink-0">
                               <iframe src={state.actualUrl} className="w-full h-full border-none pointer-events-none select-none" />
                               <div className="absolute inset-0 bg-transparent pointer-events-none"></div>
                             </div>
                           </div>
                           <div className="p-6 bg-dark-900/80 backdrop-blur border-t border-gray-800/50">
                             <p className="text-[10px] text-purple-400 font-black uppercase text-center mb-4 tracking-widest">Verify & Capture for Audit</p>
                             <button 
                               onClick={() => document.getElementById('actual-upload-hidden')?.click()}
                               className={`w-full py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.15em] transition-all flex items-center justify-center gap-3
                                 ${state.actualImage 
                                   ? 'bg-green-600/10 text-green-400 border border-green-500/30' 
                                   : 'bg-purple-600 hover:bg-purple-500 text-white shadow-xl shadow-purple-900/20'}`}
                             >
                               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                               {state.actualImage ? 'Capture Updated' : 'Upload Final Capture'}
                             </button>
                             <input id="actual-upload-hidden" type="file" className="hidden" onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (event) => handleUpload('actual', event.target?.result as string);
                                  reader.readAsDataURL(file);
                                }
                             }} />
                           </div>
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12 space-y-6">
                          <div className="w-24 h-24 bg-dark-800 rounded-[2.5rem] flex items-center justify-center text-purple-500 shadow-2xl border border-gray-700 group-hover:rotate-12 transition-transform duration-700">
                             <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9-3-9" /></svg>
                          </div>
                          <div className="space-y-2">
                             <p className="text-lg font-black text-white tracking-tight">Launch Web Preview</p>
                             <p className="text-sm font-medium text-gray-500 max-w-[240px] leading-relaxed mx-auto uppercase text-[10px] tracking-widest">أدخل رابط الموقع لمعاينة الواجهة قبل المراجعة النهائية.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <ImageUploader id="actual-upload" label="Upload implementation capture" value={state.actualImage} onUpload={(url) => handleUpload('actual', url)} />
                )}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center py-10 space-y-6">
              <button
                onClick={handleStartComparison}
                disabled={!canCompare}
                className={`px-16 py-6 rounded-[2rem] font-black shadow-2xl transition-all transform flex items-center gap-4 text-2xl tracking-tighter
                  ${!canCompare 
                    ? 'bg-dark-800 text-gray-700 cursor-not-allowed border border-gray-700 scale-95 opacity-60' 
                    : 'bg-indigo-600 text-white hover:bg-indigo-500 hover:-translate-y-2 active:translate-y-0 shadow-indigo-900/60 scale-100 ring-4 ring-indigo-500/20'}
                `}
              >
                Run Design Audit
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </button>
            </div>
          </>
        )}

        {state.isComparing && (
          <div className="flex flex-col items-center justify-center py-32 space-y-10 animate-in fade-in duration-700">
             <div className="relative">
              <div className="w-40 h-40 border-[10px] border-dark-800 border-t-indigo-500 rounded-full animate-spin shadow-2xl"></div>
              <div className="absolute inset-0 flex items-center justify-center text-indigo-500">
                <svg className="w-16 h-16 animate-pulse" fill="currentColor" viewBox="0 0 20 20"><path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" /></svg>
              </div>
            </div>
            <h3 className="text-4xl font-black text-white tracking-tighter">Analyzing Visual integrity...</h3>
          </div>
        )}

        {state.diffResult && !state.isComparing && (
          <div className="space-y-16 animate-in fade-in slide-in-from-bottom-10 duration-1000">
            <section className="space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-gray-800 pb-8">
                <div className="space-y-2">
                  <h2 className="text-4xl font-black text-white tracking-tighter">Audit Workspace</h2>
                  <p className="text-gray-500 font-bold uppercase text-[11px] tracking-widest">Targeting {state.targetWidth}x{state.targetHeight} Viewport Resolution</p>
                </div>
                
                <div className="flex items-center gap-8 bg-dark-900/50 backdrop-blur p-6 rounded-[2rem] border border-white/5 shadow-2xl">
                   <div className="flex flex-col gap-1">
                      <span className="text-[10px] text-gray-600 font-black uppercase tracking-widest">Visual Match</span>
                      <span className={`text-4xl font-black ${state.diffResult.matchPercentage > 95 ? 'text-green-500' : 'text-red-500'}`}>
                        {(state.diffResult.matchPercentage).toFixed(1)}%
                      </span>
                   </div>
                   <div className="h-12 w-px bg-gray-800"></div>
                   <div className="flex flex-col gap-1 text-right">
                      <span className="text-[10px] text-gray-600 font-black uppercase tracking-widest">Identified Risks</span>
                      <span className={`text-4xl font-black ${state.issues.length > 0 ? 'text-orange-500' : 'text-green-500'}`}>
                        {state.issues.length}
                      </span>
                   </div>
                </div>
              </div>

              <DiffViewer figmaImage={state.figmaImage!} actualImage={state.actualImage!} diffImage={state.diffResult.diffImageUrl} />
            </section>

            <AuditReport issues={state.issues} figmaImage={state.figmaImage!} actualImage={state.actualImage!} diffImage={state.diffResult.diffImageUrl} />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
