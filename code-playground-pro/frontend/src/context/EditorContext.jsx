import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

const EditorContext = createContext();

export const EditorProvider = ({ children }) => {
    const defaultFiles = [
        { id: '1', name: 'index.html', language: 'html', content: '<h1>Hello World</h1>' },
        { id: '2', name: 'style.css', language: 'css', content: 'h1 { color: #8b5cf6; }' },
        { id: '3', name: 'script.js', language: 'js', content: 'console.log("Welcome to Code Playground Pro!");' }
    ];
    
    const [files, setFiles] = useLocalStorage('editor-files', defaultFiles);
    const [activeFileId, setActiveFileId] = useLocalStorage('editor-active-file', '1');
    const [output, setOutput] = useState('');
    const [libraries, setLibraries] = useState([]);
    const [title, setTitle] = useState('Untitled Pen');

    const updateOutput = useCallback(() => {
        const cssContent = files.filter(f => f.language === 'css').map(f => f.content).join('\n');
        const jsContent = files.filter(f => f.language === 'js').map(f => f.content).join('\n');
        const htmlContent = files.find(f => f.language === 'html')?.content || '';

        const scriptTags = libraries.filter(lib => lib.url.endsWith('.js'))
            .map(lib => `<script src="${lib.url}"></script>`).join('\n');
        const styleTags = libraries.filter(lib => lib.url.endsWith('.css'))
            .map(lib => `<link rel="stylesheet" href="${lib.url}">`).join('\n');

        const combinedOutput = `
            <html>
                <head>
                    <style>${cssContent}</style>
                    ${styleTags}
                </head>
                <body>
                    ${htmlContent}
                    ${scriptTags}
                    <script>
                        // Catch console.log
                        const originalLog = console.log;
                        console.log = (...args) => {
                            window.parent.postMessage({ type: 'log', content: args }, '*');
                            originalLog(...args);
                        };
                        try {
                            ${jsContent}
                        } catch (err) {
                            window.parent.postMessage({ type: 'error', content: err.message }, '*');
                        }
                    </script>
                </body>
            </html>
        `;
        setOutput(combinedOutput);
    }, [files, libraries]);

    // Debounce output update
    useEffect(() => {
        const timeout = setTimeout(updateOutput, 500);
        return () => clearTimeout(timeout);
    }, [updateOutput]);

    return (
        <EditorContext.Provider value={{ 
            files, setFiles, 
            activeFileId, setActiveFileId, 
            output, 
            libraries, setLibraries,
            title, setTitle 
        }}>
            {children}
        </EditorContext.Provider>
    );
};

export const useEditor = () => useContext(EditorContext);
