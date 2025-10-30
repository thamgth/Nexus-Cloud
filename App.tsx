import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Cloud, Sparkles, Plus, Search, RefreshCw, User, LogOut, Link2, Trash2, ExternalLink, X, Globe, Eye, LayoutGrid, BrainCircuit, Bot, Atom, Stethoscope, Construction, ChevronLeft, ChevronRight } from 'lucide-react';
import { translations, CATEGORY_COLORS } from './constants';
import { findConnectionsWithGemini, findNewContentWithGemini, summarizeContentWithGemini, translateContentWithGemini } from './services/geminiService';
import { Language, User as UserType, ViewType, Resource, Connection, DisplayMode, Category } from './types';
import CloudVisualization from './components/CloudVisualization';

const ITEMS_PER_PAGE = 12;

export default function App() {
  const [user, setUser] = useState<UserType | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [view, setView] = useState<ViewType>('ai');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('grid');
  const [myResources, setMyResources] = useState<Resource[]>([]);
  const [aiResources, setAiResources] = useState<Resource[]>([]);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [newResource, setNewResource] = useState({ title: '', url: '', description: '', category: 'General' as Category });
  const [activeCategory, setActiveCategory] = useState<Category | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // State for Preview Modal
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState<boolean>(false);
  const [modalContent, setModalContent] = useState<string>('');
  const [selectedResourceForPreview, setSelectedResourceForPreview] = useState<Resource | null>(null);

  const t = translations[language];

  const loadUserData = useCallback(() => {
    try {
      const storedUser = localStorage.getItem('knowledge_cloud_user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (err) {
      console.error('Error parsing user data');
    }
  }, []);

  const loadResources = useCallback(() => {
    if (!user) return;
    try {
      const myStored = localStorage.getItem(`kc_my_${user.username}`);
      setMyResources(myStored ? JSON.parse(myStored) : []);
      const aiStored = localStorage.getItem(`kc_ai_${user.username}`);
      setAiResources(aiStored ? JSON.parse(aiStored) : []);
    } catch (err) {
      console.error('Error parsing resources');
    }
  }, [user]);

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  useEffect(() => {
    if (user) {
      loadResources();
    }
  }, [user, loadResources]);

  const handleAuth = (isRegister: boolean) => {
    if (!loginForm.username || !loginForm.password) return;
    if (isRegister) {
      localStorage.setItem(`kc_user_${loginForm.username}`, JSON.stringify({
        username: loginForm.username,
        password: loginForm.password,
      }));
    }
    const userData = { username: loginForm.username };
    localStorage.setItem('knowledge_cloud_user', JSON.stringify(userData));
    setUser(userData);
    setLoginForm({ username: '', password: '' });
  };

  const handleLogout = () => {
    localStorage.removeItem('knowledge_cloud_user');
    setUser(null);
    setMyResources([]);
    setAiResources([]);
  };

  const addResourceHandler = () => {
    if (!newResource.title || !newResource.url) return;
    const resource: Resource = {
      id: Date.now(),
      connections: [],
      ...newResource,
    };
    const updated = [...myResources, resource];
    setMyResources(updated);
    if (user) localStorage.setItem(`kc_my_${user.username}`, JSON.stringify(updated));
    setShowAddModal(false);
    setNewResource({ title: '', url: '', description: '', category: 'General' });
  };

  const deleteResourceHandler = (id: number, type: ViewType) => {
    const resources = type === 'my' ? myResources : aiResources;
    const setResources = type === 'my' ? setMyResources : setAiResources;
    const updated = resources.filter(r => r.id !== id);
    setResources(updated);
    if (user) localStorage.setItem(`kc_${type}_${user.username}`, JSON.stringify(updated));
  };
  
  const linkToMyCloudHandler = (aiResource: Resource) => {
    if (myResources.some(r => r.url === aiResource.url)) return;
    const newRes: Resource = {
      ...aiResource,
      id: Date.now(),
      fromAI: true,
      connections: [],
    };
    const updated = [...myResources, newRes];
    setMyResources(updated);
    if (user) localStorage.setItem(`kc_my_${user.username}`, JSON.stringify(updated));
  };

  const findConnectionsHandler = async () => {
    if (myResources.length < 2) return;
    setIsAnalyzing(true);
    try {
      const connections = await findConnectionsWithGemini(myResources);
      const resourceMap = new Map(myResources.map(r => [r.id, { ...r, connections: [] as Connection[] }]));
      connections.forEach(({ from, to, reason }) => {
        if (resourceMap.has(from) && resourceMap.has(to)) {
          resourceMap.get(from)!.connections.push({ targetId: to, reason });
        }
      });
      const updatedResources = Array.from(resourceMap.values());
      setMyResources(updatedResources);
      if (user) localStorage.setItem(`kc_my_${user.username}`, JSON.stringify(updatedResources));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const refreshAIContentHandler = async () => {
    setIsSearching(true);
    try {
        const newFoundResources = await findNewContentWithGemini();
        
        const resourcesWithSummaries = await Promise.all(
            newFoundResources.map(async (res) => {
                const summary = await summarizeContentWithGemini(res.title, res.description);
                return { ...res, summary };
            })
        );

        const newResourcesWithIds = resourcesWithSummaries.map(r => ({ ...r, id: Date.now() + Math.random(), connections: [] }));
        const existingUrls = new Set(aiResources.map(r => r.url));
        const uniqueNewResources = newResourcesWithIds.filter(r => !existingUrls.has(r.url));
        const combined = [...uniqueNewResources, ...aiResources];
        setAiResources(combined);
        if (user) localStorage.setItem(`kc_ai_${user.username}`, JSON.stringify(combined));
    } finally {
        setIsSearching(false);
    }
  };
  
  const handlePreviewClick = (resource: Resource) => {
    setSelectedResourceForPreview(resource);
    
    const displayData = language !== 'en' && resource.translations?.[language] 
        ? resource.translations[language] 
        : resource;

    setModalContent(displayData.summary || "No summary available for this item.");
    setIsPreviewModalOpen(true);
  };
  
  const filteredResources = useMemo(() => {
      const source = view === 'my' ? myResources : aiResources;
      return source.filter(resource => {
          const original = resource;
          const translated = language !== 'en' ? resource.translations?.[language] : null;

          const matchesCategory = activeCategory === 'All' || original.category === activeCategory;
          const matchesSearch = searchTerm === '' ||
              original.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
              original.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
              (translated && (
                translated.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                translated.description.toLowerCase().includes(searchTerm.toLowerCase())
              ));
          return matchesCategory && matchesSearch;
      }).sort((a, b) => new Date(b.publishedDate || 0).getTime() - new Date(a.publishedDate || 0).getTime());
  }, [view, myResources, aiResources, activeCategory, searchTerm, language]);
  
  const paginatedResources = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredResources.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredResources, currentPage]);

  const totalPages = Math.ceil(filteredResources.length / ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [view, activeCategory, searchTerm]);

  useEffect(() => {
    const translateCurrentPage = async () => {
        if (language === 'en' || paginatedResources.length === 0) return;

        const sourceResources = view === 'my' ? myResources : aiResources;
        const setSourceResources = view === 'my' ? setMyResources : setAiResources;
        
        const itemsToTranslate = paginatedResources.filter(item => !item.translations?.[language]);

        if (itemsToTranslate.length === 0) return;
        
        setIsTranslating(true);
        try {
          const translations = await translateContentWithGemini(itemsToTranslate, language);
          const translationMap = new Map(translations.map(t => [t.id, t]));

          const updatedResources = sourceResources.map(res => {
              if (translationMap.has(res.id)) {
                  const translatedContent = translationMap.get(res.id)!;
                  return {
                      ...res,
                      translations: {
                          ...res.translations,
                          [language]: {
                              title: translatedContent.title,
                              description: translatedContent.description,
                              summary: translatedContent.summary
                          }
                      }
                  };
              }
              return res;
          });
          
          setSourceResources(updatedResources);
          if (user) {
              localStorage.setItem(`kc_${view}_${user.username}`, JSON.stringify(updatedResources));
          }
        } finally {
          setIsTranslating(false);
        }
    };

    translateCurrentPage();
  }, [language, paginatedResources, view, user]);


  if (!user) {
    return (
      <div className="min-h-screen bg-[#0D1117] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <Cloud className="w-16 h-16 text-blue-500 mx-auto" />
            <h1 className="text-4xl font-bold text-gray-800 mt-4">{t.appName}</h1>
            <p className="text-gray-500">{t.appSubtitle}</p>
          </div>
          <div className="space-y-4">
            <input
              type="text"
              placeholder={t.username}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800"
              value={loginForm.username}
              onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
            />
            <input
              type="password"
              placeholder={t.password}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
            />
          </div>
          <div className="flex justify-between items-center mt-6">
            <button
              onClick={() => handleAuth(false)}
              className="w-full bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 transition duration-300 mr-2"
            >
              {t.login}
            </button>
            <button
              onClick={() => handleAuth(true)}
              className="w-full bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition duration-300 ml-2"
            >
              {t.register}
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  const categoryIcons: Record<Category, React.ReactNode> = {
    AI: <Bot className="w-4 h-4 mr-2" />,
    Robotics: <BrainCircuit className="w-4 h-4 mr-2" />,
    Quantum: <Atom className="w-4 h-4 mr-2" />,
    Medicine: <Stethoscope className="w-4 h-4 mr-2" />,
    Engineering: <Construction className="w-4 h-4 mr-2" />,
    General: <Globe className="w-4 h-4 mr-2" />
  };

  const ResourceCard = ({ resource, type }: { resource: Resource, type: ViewType }) => {
    const displayData = language !== 'en' && resource.translations?.[language] ? resource.translations[language] : resource;
    return (
    <div className={`bg-[#161B22] rounded-lg shadow-lg overflow-hidden border border-[#30363D] ${CATEGORY_COLORS[resource.category].border} border-t-4 flex flex-col`}>
      <div className="p-4 flex-grow">
        <div className="flex justify-between items-start">
            <p className={`flex items-center text-sm font-semibold ${CATEGORY_COLORS[resource.category].text}`}>
              {categoryIcons[resource.category]}
              {t[resource.category.toLowerCase() as keyof typeof t] || resource.category}
            </p>
        </div>
        <h3
          className="text-lg font-bold text-gray-200 mt-2 hover:text-blue-400 cursor-pointer transition-colors"
          onClick={() => handlePreviewClick(resource)}
        >
          {displayData.title}
        </h3>
        <p className="text-gray-400 text-sm mt-2 flex-grow">{displayData.description}</p>
      </div>
      <div className="px-4 pb-4">
        {type === 'ai' && (
          <div className="flex justify-between items-center text-xs text-gray-500 mb-3">
            <span>{t.relevance}: <span className="font-semibold text-gray-400">{resource.relevance}%</span></span>
            <span>{t.published}: <span className="font-semibold text-gray-400">{resource.publishedDate}</span></span>
          </div>
        )}
        <div className="flex space-x-2">
            <button onClick={() => handlePreviewClick(resource)} className="flex-1 text-sm bg-gray-700 hover:bg-gray-600 text-white py-2 px-3 rounded-md flex items-center justify-center transition-colors"><Eye className="w-4 h-4 mr-2" /> {t.preview}</button>
            <a href={resource.url} target="_blank" rel="noopener noreferrer" className="flex-1 text-sm bg-blue-600 hover:bg-blue-500 text-white py-2 px-3 rounded-md flex items-center justify-center transition-colors"><ExternalLink className="w-4 h-4 mr-2" /> {t.viewSource}</a>
        </div>
        <div className="flex space-x-2 mt-2">
            {type === 'ai' && <button onClick={() => linkToMyCloudHandler(resource)} className="w-full text-sm bg-green-700 hover:bg-green-600 text-white py-2 px-3 rounded-md flex items-center justify-center transition-colors"><Plus className="w-4 h-4 mr-2" />{t.addToMyCloud}</button>}
            <button onClick={() => deleteResourceHandler(resource.id, type)} className="w-full text-sm bg-red-800 hover:bg-red-700 text-white py-2 px-3 rounded-md flex items-center justify-center transition-colors"><Trash2 className="w-4 h-4 mr-2" /> {t.delete}</button>
        </div>
      </div>
    </div>
    )
  };

  return (
    <div className="h-screen bg-[#0D1117] text-gray-200 flex overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-[#161B22] border-r border-[#30363D] p-4 flex-shrink-0 flex flex-col">
          <div className="flex items-center mb-6">
            <Cloud className="w-8 h-8 text-blue-400" />
            <h1 className="text-2xl font-bold ml-2">{t.appName}</h1>
          </div>
          <nav className="flex flex-col space-y-2">
              <button onClick={() => setView('my')} className={`flex items-center p-3 rounded-md text-lg transition-colors ${view === 'my' ? 'bg-blue-600 text-white' : 'hover:bg-[#30363D]'}`}><User className="w-5 h-5 mr-3" />{t.myKnowledgeCloud}</button>
              <button onClick={() => setView('ai')} className={`flex items-center p-3 rounded-md text-lg transition-colors ${view === 'ai' ? 'bg-blue-600 text-white' : 'hover:bg-[#30363D]'}`}><Sparkles className="w-5 h-5 mr-3" />{t.aiDiscovery}</button>
          </nav>
          <div className="mt-auto">
            <div className="flex items-center mb-4">
              <Globe className="w-5 h-5 mr-2" />
              <select onChange={(e) => setLanguage(e.target.value as Language)} value={language} className="bg-transparent text-gray-200">
                <option value="en" className="bg-[#161B22]">{t.english}</option>
                <option value="fr" className="bg-[#161B22]">{t.french}</option>
              </select>
            </div>
            <div className="border-t border-[#30363D] pt-4">
              <div className="flex items-center mb-4">
                  <User className="w-6 h-6 rounded-full bg-gray-700 p-1" />
                  <span className="ml-2 font-semibold">{user.username}</span>
              </div>
              <button onClick={handleLogout} className="w-full flex items-center justify-center p-2 rounded-md bg-red-800 hover:bg-red-700 transition-colors"><LogOut className="w-5 h-5 mr-2" />{t.logout}</button>
            </div>
          </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 flex flex-col overflow-hidden">
        <header className="mb-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-bold">{view === 'my' ? t.myKnowledgeCloud : t.aiDiscoveryFeed}</h2>
              <p className="text-gray-400">{view === 'ai' ? t.curatedContent : `${myResources.length} ${t.items}`}</p>
            </div>
            <div className="flex items-center space-x-2">
              {view === 'my' && (
                  <>
                      <button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2 px-4 rounded-md flex items-center"><Plus className="w-5 h-5 mr-2" />{t.addContent}</button>
                      <button onClick={findConnectionsHandler} disabled={isAnalyzing} className="bg-purple-600 hover:bg-purple-500 text-white font-semibold py-2 px-4 rounded-md flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
                          {isAnalyzing ? <RefreshCw className="w-5 h-5 mr-2 animate-spin" /> : <Link2 className="w-5 h-5 mr-2" />}
                          {isAnalyzing ? t.analyzing : t.findConnections}
                      </button>
                  </>
              )}
              {view === 'ai' && (
                  <button onClick={refreshAIContentHandler} disabled={isSearching} className="bg-green-600 hover:bg-green-500 text-white font-semibold py-2 px-4 rounded-md flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
                      {isSearching ? <RefreshCw className="w-5 h-5 mr-2 animate-spin" /> : <RefreshCw className="w-5 h-5 mr-2" />}
                      {isSearching ? t.aiSearching : t.refreshFeed}
                  </button>
              )}
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex-1 max-w-lg relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input type="text" placeholder={t.searchArticles} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-[#161B22] border border-[#30363D] rounded-md py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
             <div className="flex items-center space-x-2">
                <button onClick={() => setDisplayMode('grid')} className={`p-2 rounded-md ${displayMode === 'grid' ? 'bg-blue-600' : 'bg-[#30363D] hover:bg-gray-700'}`}><LayoutGrid /></button>
                <button onClick={() => setDisplayMode('3d')} className={`p-2 rounded-md ${displayMode === '3d' ? 'bg-blue-600' : 'bg-[#30363D] hover:bg-gray-700'}`}><BrainCircuit /></button>
            </div>
          </div>
          {view === 'ai' && (
            <div className="mt-4 flex space-x-2">
              {(['All', 'AI', 'Robotics', 'Quantum', 'Medicine', 'Engineering'] as const).map(cat => (
                <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-4 py-1.5 text-sm rounded-full transition-colors ${activeCategory === cat ? 'bg-blue-600 text-white' : 'bg-[#30363D] hover:bg-gray-700'}`}>{t[cat.toLowerCase() as keyof typeof t]}</button>
              ))}
            </div>
          )}
        </header>

        {displayMode === 'grid' ? (
          <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto pr-2">
                {paginatedResources.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {paginatedResources.map(res => <ResourceCard key={res.id} resource={res} type={view} />)}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <p>{searchTerm ? t.noResults : (view === 'my' ? t.noResources : t.aiNoResources)}</p>
                  </div>
                )}
              </div>
              {totalPages > 1 && (
                <div className="flex-shrink-0 pt-4 flex justify-center items-center space-x-4">
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-md bg-[#30363D] hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronLeft /></button>
                    <span>{t.page} {currentPage} {t.of} {totalPages}</span>
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-md bg-[#30363D] hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronRight /></button>
                </div>
              )}
          </div>
        ) : (
          <div className="flex-1 bg-white rounded-lg overflow-hidden border border-[#30363D] relative">
            <CloudVisualization resources={filteredResources} type={view} onNodeClick={handlePreviewClick} t={t} />
          </div>
        )}
      </main>

      {/* Add Resource Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[#161B22] rounded-lg p-6 w-full max-w-lg border border-[#30363D]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">{t.addResource}</h3>
              <button onClick={() => setShowAddModal(false)}><X className="w-6 h-6" /></button>
            </div>
            <div className="space-y-4">
              <input type="text" placeholder={t.title} value={newResource.title} onChange={(e) => setNewResource({...newResource, title: e.target.value})} className="w-full bg-[#0D1117] border border-[#30363D] rounded-md p-2" />
              <input type="text" placeholder={t.url} value={newResource.url} onChange={(e) => setNewResource({...newResource, url: e.target.value})} className="w-full bg-[#0D1117] border border-[#30363D] rounded-md p-2" />
              <textarea placeholder={t.description} value={newResource.description} onChange={(e) => setNewResource({...newResource, description: e.target.value})} className="w-full bg-[#0D1117] border border-[#30363D] rounded-md p-2 h-24"></textarea>
              <select value={newResource.category} onChange={(e) => setNewResource({...newResource, category: e.target.value as Category})} className="w-full bg-[#0D1117] border border-[#30363D] rounded-md p-2">
                 {Object.keys(CATEGORY_COLORS).map(cat => <option key={cat} value={cat}>{t[cat.toLowerCase() as keyof typeof t] || cat}</option>)}
              </select>
            </div>
            <div className="flex justify-end space-x-2 mt-6">
              <button onClick={() => setShowAddModal(false)} className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-md">{t.cancel}</button>
              <button onClick={addResourceHandler} className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2 px-4 rounded-md">{t.add}</button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {isPreviewModalOpen && selectedResourceForPreview && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setIsPreviewModalOpen(false)}>
          <div className="bg-[#161B22] rounded-lg p-6 w-full max-w-2xl border border-[#30363D] relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setIsPreviewModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
            <h3 className="text-2xl font-bold mb-2 text-blue-400">
                {language !== 'en' && selectedResourceForPreview.translations?.[language] 
                    ? selectedResourceForPreview.translations[language]!.title 
                    : selectedResourceForPreview.title}
            </h3>
            <p className="text-sm text-gray-500 mb-4">{t.keyPoints}</p>
            <div className="text-gray-300 max-h-80 overflow-y-auto pr-2">
                <p className="leading-relaxed">{modalContent}</p>
            </div>
             <div className="mt-6 border-t border-[#30363D] pt-4 flex justify-end space-x-2">
                <button onClick={() => setIsPreviewModalOpen(false)} className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-md">{t.close}</button>
                <a href={selectedResourceForPreview.url} target="_blank" rel="noopener noreferrer" className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2 px-4 rounded-md flex items-center">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    {t.viewSource}
                </a>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}