'use client';

import React, { useState, useEffect } from 'react';
import { useOrgStore } from '@/store/useOrgStore';
import { X, Image, Settings, Sparkles, LayoutGrid } from 'lucide-react';
import { OrgTheme, ConnectorStyle } from '@/types';

interface LogoDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const THEMES: { name: OrgTheme; label: string; desc: string }[] = [
  { name: 'light', label: 'Corporate Light', desc: 'Professional clean look with sharp contrasts.' },
  { name: 'dark', label: 'Obsidian Dark', desc: 'Sleek dark canvas protecting user eyes.' },
  { name: 'glass', label: 'Translucent Glass', desc: 'Premium blur visual effect with vibrant glows.' }
];

const CONNECTOR_STYLES: { name: ConnectorStyle; label: string }[] = [
  { name: 'smoothstep', label: 'Smooth Rounded Step' },
  { name: 'step', label: 'Orthogonal Step' },
  { name: 'straight', label: 'Direct Straight Line' },
  { name: 'bezier', label: 'Curved Bezier Arc' }
];

const CONNECTOR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];

export default function LogoDialog({ isOpen, onClose }: LogoDialogProps) {
  const {
    companyName,
    logo,
    theme,
    connectorStyle,
    connectorColor,
    updateSettings,
    role
  } = useOrgStore();

  const [activeName, setActiveName] = useState('');
  const [activeLogo, setActiveLogo] = useState('');
  const [activeTheme, setActiveTheme] = useState<OrgTheme>('glass');
  const [activeConnector, setActiveConnector] = useState<ConnectorStyle>('smoothstep');
  const [activeColor, setActiveColor] = useState('');
  
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveName(companyName);
      setActiveLogo(logo || '');
      setActiveTheme(theme);
      setActiveConnector(connectorStyle);
      setActiveColor(connectorColor);
      setUploadError('');
    }
  }, [isOpen, companyName, logo, theme, connectorStyle, connectorColor]);

  if (!isOpen) return null;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Image size must be smaller than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setActiveLogo(reader.result as string);
    };
    reader.onerror = () => {
      setUploadError('Failed to read image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'Viewer') return;

    await updateSettings({
      companyName: activeName,
      logo: activeLogo,
      theme: activeTheme,
      connectorStyle: activeConnector,
      connectorColor: activeColor
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans">
      <div className="w-full max-w-lg glass-panel rounded-xl shadow-2xl overflow-hidden border border-slate-800 text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Settings className="h-5 w-5 text-blue-500" />
            Appearance & Visual Customization
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Logo & Name */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Company Name</label>
              <input
                type="text"
                required
                className="w-full bg-slate-950/40 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 transition"
                value={activeName}
                onChange={e => setActiveName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Corporate Branding Logo</label>
              <div className="flex items-center gap-4 mt-2">
                <div className="h-16 w-16 bg-slate-950/60 border border-slate-800 rounded-lg flex items-center justify-center overflow-hidden">
                  {activeLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={activeLogo} alt="Preview" className="h-full w-full object-contain p-1" />
                  ) : (
                    <Image className="h-6 w-6 text-slate-600" />
                  )}
                </div>
                
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    id="logo-upload-input"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                  <label
                    htmlFor="logo-upload-input"
                    className="px-3 py-1.5 bg-slate-900 border border-slate-850 hover:bg-slate-850 text-xs font-medium rounded-lg text-slate-200 hover:text-white transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    Select Corporate Image
                  </label>
                  {activeLogo && (
                    <button
                      type="button"
                      onClick={() => setActiveLogo('')}
                      className="ml-3 text-xs text-red-400 hover:text-red-300 font-medium cursor-pointer"
                    >
                      Clear Logo
                    </button>
                  )}
                  <p className="text-[10px] text-slate-500 mt-1">PNG, JPG or SVG formats up to 2MB.</p>
                </div>
              </div>
              {uploadError && (
                <p className="text-xs text-red-400 mt-2">{uploadError}</p>
              )}
            </div>
          </div>

          {/* Theme Settings */}
          <div className="border-t border-slate-800/80 pt-4">
            <label className="block text-xs font-semibold text-slate-400 mb-3 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-purple-400" />
              SaaS Styling Theme
            </label>
            <div className="grid grid-cols-1 gap-2.5">
              {THEMES.map(t => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setActiveTheme(t.name)}
                  className={`w-full text-left p-3 rounded-lg border transition text-sm cursor-pointer flex justify-between items-center ${
                    activeTheme === t.name
                      ? 'bg-blue-600/15 border-blue-500 text-blue-200'
                      : 'bg-slate-950/40 border-slate-850 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-xs">{t.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{t.desc}</div>
                  </div>
                  <div className={`h-4.5 w-4.5 rounded-full border-2 flex items-center justify-center ${
                    activeTheme === t.name ? 'border-blue-500' : 'border-slate-800'
                  }`}>
                    {activeTheme === t.name && (
                      <div className="h-2 w-2 rounded-full bg-blue-500" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Connector style */}
          <div className="border-t border-slate-800/80 pt-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1">
                <LayoutGrid className="h-3.5 w-3.5 text-blue-400" />
                Connector Wire Style
              </label>
              <select
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-500 text-white transition cursor-pointer"
                value={activeConnector}
                onChange={e => setActiveConnector(e.target.value as ConnectorStyle)}
              >
                {CONNECTOR_STYLES.map(style => (
                  <option key={style.name} value={style.name}>{style.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Connector Stroke Color</label>
              <div className="flex flex-wrap gap-2.5 mt-1">
                {CONNECTOR_COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    style={{ backgroundColor: c }}
                    className={`w-6 h-6 rounded-full border transition cursor-pointer ${
                      activeColor === c ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'
                    }`}
                    onClick={() => setActiveColor(c)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-sm text-slate-300 hover:text-white transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-sm font-medium transition cursor-pointer shadow-lg shadow-blue-500/10"
            >
              Save Customizations
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
