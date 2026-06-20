'use client';

import React, { useState } from 'react';
import { useOrgStore } from '@/store/useOrgStore';
import { X, FileJson, AlertTriangle, Upload, CheckCircle2 } from 'lucide-react';

interface ImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ImportDialog({ isOpen, onClose }: ImportDialogProps) {
  const { importJson, role } = useOrgStore();

  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        // Verify JSON parses
        JSON.parse(text);
        setJsonText(text);
      } catch (err) {
        setError('Uploaded file is not a valid JSON structure.');
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== 'Super Admin') {
      setError('Only Super Admins can restore database structures.');
      return;
    }

    setError('');
    setLoading(true);
    
    try {
      const successImport = await importJson(jsonText);
      if (successImport) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setJsonText('');
          onClose();
        }, 1500);
      } else {
        setError('Failed to restore organization. Double-check node fields.');
      }
    } catch (err) {
      setError('JSON parse error. Please check syntax.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans">
      <div className="w-full max-w-lg glass-panel rounded-xl shadow-2xl overflow-hidden border border-slate-800 text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <FileJson className="h-5 w-5 text-amber-500" />
            Import / Restore Organization
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleImport} className="p-6 space-y-4">
          
          {/* Warning */}
          <div className="p-3 bg-amber-950/40 border border-amber-500/20 text-amber-300 rounded-lg flex gap-3 text-xs">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <span className="font-semibold">WARNING: Wiping Current Structure</span>
              <p className="mt-0.5 opacity-80">Importing a JSON structure completely deletes the existing active database nodes and replaces them. Make sure you have backed up your current structure.</p>
            </div>
          </div>

          {success ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3 animate-in fade-in duration-300">
              <CheckCircle2 className="h-12 w-12 text-emerald-500" />
              <div className="text-sm font-semibold text-slate-200">Restored Successfully!</div>
              <p className="text-xs text-slate-500 text-center">Refreshed and rendered hierarchy elements.</p>
            </div>
          ) : (
            <>
              {error && (
                <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/20 text-red-300 text-xs text-center">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Upload .json Configuration File</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept=".json"
                    id="json-file-input"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <label
                    htmlFor="json-file-input"
                    className="px-4 py-2 bg-slate-900 border border-slate-850 hover:bg-slate-800 text-xs font-medium rounded-lg text-slate-200 hover:text-white transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Upload className="h-4 w-4" />
                    Browse JSON Document
                  </label>
                  {jsonText && <span className="text-xs text-slate-400">File loaded successfully</span>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Paste JSON Structure Text</label>
                <textarea
                  rows={6}
                  className="w-full bg-slate-950/40 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 transition resize-none"
                  placeholder='[\n  {\n    "id": "1",\n    "title": "Directors",\n    "manager": "Board",\n    "parentId": null\n  }\n]'
                  value={jsonText}
                  onChange={e => setJsonText(e.target.value)}
                />
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-sm text-slate-300 hover:text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !jsonText}
                  className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white rounded-lg text-sm font-medium transition cursor-pointer shadow-lg shadow-amber-500/10 disabled:opacity-40"
                >
                  {loading ? 'Restoring...' : 'Restore Structure'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
