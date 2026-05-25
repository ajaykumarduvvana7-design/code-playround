import React, { useState, useRef } from 'react';
import { Save, Plus, Settings, FileCode, FileType2, FileJson, Trash2, Image as ImageIcon } from 'lucide-react';
import JSZip from 'jszip';
import { useEditor } from '../context/EditorContext';
import CodeEditor from '../components/editor/CodeEditor';
import Preview from '../components/preview/Preview';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';

const EditorPage = () => {
    const { files, setFiles, activeFileId, setActiveFileId, output, title, setTitle, libraries } = useEditor();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef(null);

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('image', file);

        setUploading(true);
        try {
            const { data } = await API.post('/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const url = data.url;
            const htmlTag = `<img src="${url}" alt="Uploaded image" />`;
            navigator.clipboard.writeText(htmlTag);
            toast.success('Image uploaded! HTML tag copied to clipboard.');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to upload image');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleSave = async () => {
        if (!user) {
            toast.error('Please log in to save your pen');
            navigate('/login');
            return;
        }

        setSaving(true);
        try {
            await API.post('/pens', { title, files, libraries });
            toast.success('Pen saved to cloud!');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save pen');
        } finally {
            setSaving(false);
        }
    };

const handleDownload = async () => {
    const zip = new JSZip();
    files.forEach(file => {
        zip.file(file.name, file.content);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_') || 'code'}_export.zip`;
    a.click();
    URL.revokeObjectURL(url);
};
    const handleAddFile = () => {
        const name = prompt('Enter file name (e.g., style2.css, about.html, utils.js, App.jsx):');
        if (!name) return;
        
        let language = 'text';
        if (name.endsWith('.html')) language = 'html';
        else if (name.endsWith('.css')) language = 'css';
        else if (name.endsWith('.js')) language = 'js';
        else if (name.endsWith('.jsx')) language = 'jsx';

        const newFile = {
            id: Date.now().toString(),
            name,
            language,
            content: ''
        };
        
        setFiles(prev => [...prev, newFile]);
        setActiveFileId(newFile.id);
    };

    const handleDeleteFile = (id) => {
        if (files.length <= 1) {
            toast.error('You must have at least one file.');
            return;
        }
        setFiles(prev => {
            const newFiles = prev.filter(f => f.id !== id);
            if (activeFileId === id) {
                setActiveFileId(newFiles[0].id);
            }
            return newFiles;
        });
    };

    const activeFile = files.find(f => f.id === activeFileId);

    const handleEditorChange = (value) => {
        setFiles(prev => prev.map(f => f.id === activeFileId ? { ...f, content: value } : f));
    };

    const getFileIcon = (lang) => {
        switch(lang) {
            case 'html': return <FileCode className="w-4 h-4 text-orange-500" />;
            case 'css': return <FileType2 className="w-4 h-4 text-blue-500" />;
            case 'js': return <FileJson className="w-4 h-4 text-yellow-500" />;
            case 'jsx': return <FileCode className="w-4 h-4 text-cyan-400" />;
            default: return <FileCode className="w-4 h-4 text-gray-500" />;
        }
    };

    return (
        <div className="h-[calc(100vh-64px)] flex flex-col overflow-hidden bg-background">
            {/* Toolbar */}
            <div className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-black/20">
                <div className="flex items-center gap-4 flex-1">
                    <input 
                        value={title} 
                        onChange={(e) => setTitle(e.target.value)}
                        className="bg-transparent text-lg font-bold focus:outline-none border-b border-transparent focus:border-primary/50 transition-all min-w-[200px]"
                    />
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-muted-foreground uppercase font-bold tracking-widest">Autosaved</span>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImageUpload} 
                        accept="image/*" 
                        className="hidden" 
                    />
                    <button 
                        onClick={() => fileInputRef.current?.click()} 
                        disabled={uploading}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold transition-all disabled:opacity-50"
                        title="Upload Image"
                    >
                        <ImageIcon className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload Asset'}
                    </button>
                    <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50">
                        <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
                    </button>
<button onClick={handleDownload} className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-gray-700 text-white text-sm font-semibold hover:bg-gray-600 transition-all shadow-lg disabled:opacity-50">
    Download ZIP
</button>
                    <button className="p-2 hover:bg-white/5 rounded-lg text-muted-foreground transition-colors" title="Settings">
                        <Settings className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Main Workspace */}
            <div className="flex-1 flex overflow-hidden">
                {/* File Explorer */}
                <div className="w-64 bg-black/10 border-r border-white/5 flex flex-col">
                    <div className="p-4 border-b border-white/5 flex justify-between items-center">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Files</h3>
                        <button onClick={handleAddFile} className="p-1 hover:bg-white/10 rounded text-muted-foreground transition-colors" title="New File">
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto py-2">
                        {files.map(file => (
                            <div 
                                key={file.id} 
                                onClick={() => setActiveFileId(file.id)}
                                className={`flex items-center justify-between px-4 py-2 cursor-pointer transition-colors group ${activeFileId === file.id ? 'bg-primary/20 text-primary border-r-2 border-primary' : 'hover:bg-white/5 text-muted-foreground'}`}
                            >
                                <div className="flex items-center gap-3">
                                    {getFileIcon(file.language)}
                                    <span className="text-sm font-medium">{file.name}</span>
                                </div>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handleDeleteFile(file.id); }}
                                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded text-muted-foreground hover:text-red-400 transition-all"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Editor & Preview Split */}
                <div className="flex-1 flex flex-col md:flex-row p-2 gap-2 overflow-hidden">
                    <div className="flex-1 glass rounded-xl overflow-hidden shadow-2xl flex flex-col">
                        <div className="bg-black/40 border-b border-white/5 px-4 py-2 flex items-center gap-2">
                            {activeFile && getFileIcon(activeFile.language)}
                            <span className="text-sm font-medium">{activeFile?.name}</span>
                        </div>
                        <div className="flex-1 relative">
                            {activeFile && (
                                <CodeEditor 
                                    language={activeFile.language} 
                                    value={activeFile.content} 
                                    onChange={handleEditorChange} 
                                />
                            )}
                        </div>
                    </div>
                    <div className="flex-1 rounded-xl overflow-hidden shadow-2xl bg-white">
                        <Preview srcDoc={output} activeFileId={activeFileId} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditorPage;
