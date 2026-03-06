'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';

interface ExportButtonProps {
  onExport: (format: 'excel' | 'csv') => Promise<void>;
  label?: string;
  disabled?: boolean;
}

export function ExportButton({ onExport, label = 'Exporter', disabled = false }: ExportButtonProps) {
  const [loading, setLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const handleExport = async (format: 'excel' | 'csv') => {
    setLoading(true);
    setShowMenu(false);
    try {
      await onExport(format);
    } catch (error) {
      console.error('Erreur export:', error);
      alert('Erreur lors de l\'export');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        disabled={disabled || loading}
        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
      >
        <Download className="w-4 h-4" />
        {loading ? 'Export...' : label}
      </button>

      {showMenu && (
        <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <button
            onClick={() => handleExport('excel')}
            className="flex items-center gap-2 w-full px-4 py-2 text-left hover:bg-gray-100 rounded-t-lg"
          >
            <FileSpreadsheet className="w-4 h-4 text-green-600" />
            Excel (.xlsx)
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="flex items-center gap-2 w-full px-4 py-2 text-left hover:bg-gray-100 rounded-b-lg"
          >
            <FileText className="w-4 h-4 text-blue-600" />
            CSV (.csv)
          </button>
        </div>
      )}
    </div>
  );
}
