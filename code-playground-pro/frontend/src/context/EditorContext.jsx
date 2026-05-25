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
        const htmlFiles = files.filter(f => f.language === 'html');
        const cssFiles = files.filter(f => f.language === 'css');
        const jsFiles = files.filter(f => f.language === 'js');
        const jsxFiles = files.filter(f => f.language === 'jsx');

        const htmlContent = htmlFiles.map(f => f.content).join('\n');
        const cssContent = cssFiles.map(f => f.content).join('\n');
        const jsContent = jsFiles.map(f => f.content).join('\n');
        const jsxContent = jsxFiles.map(f => f.content).join('\n');

        const scriptTags = libraries.filter(lib => lib.url.endsWith('.js'))
            .map(lib => `<script src="${lib.url}"></script>`).join('\n');
        const styleTags = libraries.filter(lib => lib.url.endsWith('.css'))
            .map(lib => `<link rel="stylesheet" href="${lib.url}">`).join('\n');

        let combinedOutput = `
            <!DOCTYPE html>
            <html>
                <head>
                    ${styleTags}
                    <style>${cssContent}</style>
                    ${jsxFiles.length > 0 ? `
                    <script src="https://unpkg.com/react@18/umd/react.development.js" crossorigin></script>
                    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js" crossorigin></script>
                    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
                    ` : ''}
                </head>
                <body>
                    ${htmlContent}
                    ${jsxFiles.length > 0 && !htmlContent.includes('id="root"') ? '<div id="root"></div>' : ''}
                    ${scriptTags}
                    <script>
                        const originalLog = console.log;
                        console.log = (...args) => {
                            window.parent.postMessage({ type: 'log', content: args }, '*');
                            originalLog(...args);
                        };
                        window.onerror = function(msg, url, line, col, error) {
                            window.parent.postMessage({ type: 'error', content: msg }, '*');
                            return false;
                        };
                    </script>
                    <script>
                        try {
                            ${jsContent}
                        } catch (err) {
                            window.parent.postMessage({ type: 'error', content: err.message }, '*');
                        }
                    </script>
                    ${jsxFiles.length > 0 ? `
                    <script type="text/babel">
                        try {
                            ${jsxContent}
                        } catch (err) {
                            window.parent.postMessage({ type: 'error', content: err.message }, '*');
                        }
                    </script>
                    ` : ''}
                </body>
            </html>
        `;

        setOutput(combinedOutput);
    }, [files, activeFileId, libraries]);

    // Debounce output update
    useEffect(() => {
        const timeout = setTimeout(updateOutput, 300);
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
