import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { Upload, FileSpreadsheet, Link, Clipboard, RefreshCw, AlertCircle } from 'lucide-react';

// Advanced 2D row array parser that detects super-headers and joins them
const parseRawRows = (rawRows) => {
  if (!rawRows || rawRows.length === 0) return { data: [], columns: [] };
  
  // Find maximum columns in the first 10 rows
  let maxCols = 0;
  const scanRowsLimit = Math.min(rawRows.length, 10);
  for (let r = 0; r < scanRowsLimit; r++) {
    if (rawRows[r] && rawRows[r].length > maxCols) {
      maxCols = rawRows[r].length;
    }
  }

  // Find the header row (index r):
  // The row that has the maximum number of non-empty cells in the first 5 rows
  let headerIdx = 0;
  let maxNonEmpty = 0;
  const headerScanLimit = Math.min(rawRows.length, 5);
  for (let r = 0; r < headerScanLimit; r++) {
    const row = rawRows[r] || [];
    let nonEmptyCount = 0;
    for (let c = 0; c < maxCols; c++) {
      const val = row[c];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        nonEmptyCount++;
      }
    }
    if (nonEmptyCount > maxNonEmpty) {
      maxNonEmpty = nonEmptyCount;
      headerIdx = r;
    }
  }

  // Detect super-headers (from row 0 to headerIdx - 1)
  let superHeaders = Array(maxCols).fill('');
  for (let r = 0; r < headerIdx; r++) {
    let currentSuper = '';
    for (let c = 0; c < maxCols; c++) {
      const val = rawRows[r]?.[c];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        currentSuper = String(val).trim();
      }
      if (currentSuper) {
        superHeaders[c] = currentSuper;
      }
    }
  }

  // Build column names
  const headerRow = rawRows[headerIdx] || [];
  let colNames = [];
  
  for (let c = 0; c < maxCols; c++) {
    const cellVal = headerRow[c];
    const subHeader = cellVal !== undefined && cellVal !== null ? String(cellVal).trim() : '';
    const superHeader = superHeaders[c] || '';
    
    let name = '';
    if (superHeader && subHeader) {
      name = `${superHeader}_${subHeader}`;
    } else {
      name = subHeader || superHeader || `Coluna_${c + 1}`;
    }
    
    // Check if subheader is empty (placeholder column)
    const isPlaceholder = !subHeader;
    colNames.push({ name, colIdx: c, isPlaceholder });
  }

  // Parse data rows (starting from headerIdx + 1)
  let parsedData = [];
  for (let r = headerIdx + 1; r < rawRows.length; r++) {
    const row = rawRows[r] || [];
    // Check if the row is completely empty
    const isEmpty = row.every(val => val === undefined || val === null || String(val).trim() === '');
    if (isEmpty) continue;

    const obj = {};
    colNames.forEach((col) => {
      obj[col.name] = row[col.colIdx] !== undefined ? row[col.colIdx] : '';
    });
    parsedData.push(obj);
  }

  // Clean columns: discard columns that have no header AND are completely empty in all rows
  let activeCols = colNames.filter(col => {
    if (!col.isPlaceholder) return true;
    // Check if there is any data in this column
    return parsedData.some(row => row[col.name] !== undefined && String(row[col.name]).trim() !== '');
  });

  // Make column names unique if there are duplicate header names
  const finalColNames = [];
  const activeColsUnique = activeCols.map(col => {
    let uniqueName = col.name;
    let counter = 1;
    while (finalColNames.includes(uniqueName)) {
      uniqueName = `${col.name}_${counter}`;
      counter++;
    }
    finalColNames.push(uniqueName);
    return { ...col, uniqueName };
  });

  // Re-build final dataset with unique active columns
  const finalData = parsedData.map(row => {
    const cleanRow = {};
    activeColsUnique.forEach(col => {
      cleanRow[col.uniqueName] = row[col.name];
    });
    return cleanRow;
  });

  const columnsList = activeColsUnique.map(col => col.uniqueName);

  return { data: finalData, columns: columnsList };
};

export default function DataImporter({ onDataLoaded }) {
  const [activeTab, setActiveTab] = useState('file'); // 'file', 'sheets', 'paste'
  const [dragActive, setDragActive] = useState(false);
  const [sheetsUrl, setSheetsUrl] = useState('');
  const [pasteData, setPasteData] = useState('');
  const [delimiter, setDelimiter] = useState('auto'); // 'auto', ',', ';', '\t'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  // Auto-detect columns schema
  const detectColumnTypes = (data, colNames) => {
    if (!data || data.length === 0) return [];
    return colNames.map((key) => {
      // Sample up to 15 rows
      const samples = data.slice(0, 15).map((row) => row[key]);
      let numericCount = 0;
      let emptyCount = 0;
      
      samples.forEach((val) => {
        if (val === undefined || val === null || val === '') {
          emptyCount++;
          return;
        }
        const stringVal = String(val).trim()
          .replace(/[R$\s]/g, '') // strip currency
          .replace(',', '.');
        if (!isNaN(Number(stringVal)) && stringVal !== '') {
          numericCount++;
        }
      });
      
      const validSamples = samples.length - emptyCount;
      const isNumeric = validSamples > 0 && numericCount / validSamples > 0.7;
      
      return {
        name: key,
        type: isNumeric ? 'numeric' : 'categorical',
      };
    });
  };

  const processParsedData = (data, colNames, fileName) => {
    if (!data || data.length === 0) {
      setError('O arquivo está vazio ou não pôde ser lido corretamente.');
      setLoading(false);
      return;
    }

    const columns = detectColumnTypes(data, colNames);
    const cleanedData = data.map((row) => {
      const cleanRow = { ...row };
      columns.forEach((col) => {
        if (col.type === 'numeric' && cleanRow[col.name] !== undefined) {
          const rawVal = String(cleanRow[col.name]).trim()
            .replace(/[R$\s]/g, '')
            .replace(',', '.');
          const num = Number(rawVal);
          cleanRow[col.name] = isNaN(num) ? cleanRow[col.name] : num;
        } else if (cleanRow[col.name] !== undefined) {
          cleanRow[col.name] = String(cleanRow[col.name]).trim();
        }
      });
      return cleanRow;
    });

    onDataLoaded({
      data: cleanedData,
      columns,
      fileName,
    });
    setLoading(false);
    setError('');
  };

  // CSV parser helper
  const parseCSVString = (csvText, fileName = 'dados.csv') => {
    const config = {
      header: false, // Read raw rows first for layout analysis
      skipEmptyLines: true,
    };
    
    if (delimiter !== 'auto') {
      config.delimiter = delimiter;
    }

    Papa.parse(csvText, {
      ...config,
      complete: (results) => {
        const { data, columns } = parseRawRows(results.data);
        processParsedData(data, columns, fileName);
      },
      error: (err) => {
        setError(`Erro ao analisar CSV: ${err.message}`);
        setLoading(false);
      }
    });
  };

  // File Handlers
  const handleFile = (file) => {
    if (!file) return;
    setLoading(true);
    setError('');
    
    const extension = file.name.split('.').pop().toLowerCase();
    
    if (extension === 'csv' || extension === 'txt') {
      const reader = new FileReader();
      reader.onload = (e) => {
        parseCSVString(e.target.result, file.name);
      };
      reader.onerror = () => {
        setError('Erro ao ler arquivo.');
        setLoading(false);
      };
      reader.readAsText(file);
    } else if (extension === 'xlsx' || extension === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const ab = e.target.result;
          const wb = XLSX.read(ab, { type: 'array' });
          const firstSheetName = wb.SheetNames[0];
          const worksheet = wb.Sheets[firstSheetName];
          
          // Get raw rows as array of arrays
          const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
          const { data, columns } = parseRawRows(rawRows);
          
          processParsedData(data, columns, file.name);
        } catch (err) {
          setError(`Erro ao analisar arquivo Excel: ${err.message}`);
          setLoading(false);
        }
      };
      reader.onerror = () => {
        setError('Erro ao ler arquivo.');
        setLoading(false);
      };
      reader.readAsArrayBuffer(file);
    } else {
      setError('Formato não suportado. Envie um arquivo Excel (.xlsx, .xls) ou CSV (.csv, .txt).');
      setLoading(false);
    }
  };

  // Drag Events
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  // Google Sheets link handler
  const handleGoogleSheetsLoad = async () => {
    if (!sheetsUrl) {
      setError('Por favor, insira o link da planilha do Google Sheets.');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const match = sheetsUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (!match) {
        throw new Error('Link do Google Sheets inválido. Certifique-se de que contém o ID da planilha.');
      }
      
      const sheetId = match[1];
      const csvExportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
      
      const response = await fetch(csvExportUrl);
      if (!response.ok) {
        throw new Error('Não foi possível carregar a planilha. Verifique se ela foi publicada/compartilhada publicamente ("Qualquer pessoa com o link").');
      }
      
      const csvText = await response.text();
      parseCSVString(csvText, `Google Sheet (${sheetId.substring(0, 6)}...)`);
    } catch (err) {
      setError(err.message || 'Erro ao carregar o Google Sheets.');
      setLoading(false);
    }
  };

  // Raw Copied Data paste handler
  const handlePasteLoad = () => {
    if (!pasteData.trim()) {
      setError('Por favor, cole alguns dados tabulares para prosseguir.');
      return;
    }
    setLoading(true);
    setError('');
    
    parseCSVString(pasteData, 'Dados Colados');
  };

  const handleButtonClick = () => {
    fileInputRef.current.click();
  };

  return (
    <div className="glass-card fade-in">
      <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Carregar Base de Dados</h3>
      
      <div className="tab-container">
        <button 
          className={`tab-btn ${activeTab === 'file' ? 'active' : ''}`}
          onClick={() => { setActiveTab('file'); setError(''); }}
        >
          <FileSpreadsheet size={16} /> Arquivo
        </button>
        <button 
          className={`tab-btn ${activeTab === 'sheets' ? 'active' : ''}`}
          onClick={() => { setActiveTab('sheets'); setError(''); }}
        >
          <Link size={16} /> Google Sheets
        </button>
        <button 
          className={`tab-btn ${activeTab === 'paste' ? 'active' : ''}`}
          onClick={() => { setActiveTab('paste'); setError(''); }}
        >
          <Clipboard size={16} /> Colar
        </button>
      </div>

      {error && (
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'flex-start',
          color: 'var(--color-danger)',
          background: 'rgba(220, 38, 38, 0.05)',
          padding: '0.75rem',
          borderRadius: 'var(--radius-sm)',
          marginBottom: '1rem',
          fontSize: '0.85rem',
          border: '1px solid rgba(220, 38, 38, 0.15)'
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{error}</span>
        </div>
      )}

      {/* DELIMITER SELECTOR FOR CSV */}
      {activeTab !== 'sheets' && (
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label style={{ fontSize: '0.75rem' }}>Separador de Colunas (CSV)</label>
          <select 
            className="select-field" 
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            value={delimiter} 
            onChange={(e) => setDelimiter(e.target.value)}
          >
            <option value="auto">Auto-detectar</option>
            <option value=",">Vírgula ( , )</option>
            <option value=";">Ponto e Vírgula ( ; )</option>
            <option value="&#9;">Tabulação ( Tab )</option>
          </select>
        </div>
      )}

      {/* FILE UPLOAD TAB */}
      {activeTab === 'file' && (
        <div 
          className={`dropzone ${dragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={handleButtonClick}
        >
          <input 
            type="file" 
            ref={fileInputRef}
            style={{ display: 'none' }} 
            accept=".xlsx,.xls,.csv,.txt"
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <Upload size={40} className="dropzone-icon" />
          <div>
            <p style={{ fontWeight: 500, marginBottom: '0.25rem' }}>
              Arraste seu arquivo aqui ou clique para buscar
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Excel (.xlsx, .xls) ou Arquivos de texto (.csv, .txt)
            </p>
          </div>
        </div>
      )}

      {/* GOOGLE SHEETS LINK TAB */}
      {activeTab === 'sheets' && (
        <div>
          <div className="form-group">
            <label>Link da Planilha do Google</label>
            <input 
              type="text" 
              className="input-field"
              placeholder="https://docs.google.com/spreadsheets/d/.../edit"
              value={sheetsUrl}
              onChange={(e) => setSheetsUrl(e.target.value)}
            />
            <p className="input-helper">
              Importante: A planilha deve estar com as permissões configuradas para "Qualquer pessoa com o link pode ler" ou publicada na Web.
            </p>
          </div>
          <button 
            className="btn btn-primary" 
            style={{ width: '100%' }}
            onClick={handleGoogleSheetsLoad}
            disabled={loading}
          >
            {loading ? <RefreshCw className="spin" size={16} /> : 'Carregar Planilha'}
          </button>
        </div>
      )}

      {/* PASTE TABULAR DATA TAB */}
      {activeTab === 'paste' && (
        <div>
          <div className="form-group">
            <label>Cole suas colunas (com cabeçalhos)</label>
            <textarea 
              className="input-field"
              style={{ minHeight: '120px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.8rem' }}
              placeholder="Produto&#9;Vendas&#10;Teclado&#9;150&#10;Mouse&#9;230&#10;Monitor&#9;120"
              value={pasteData}
              onChange={(e) => setPasteData(e.target.value)}
            />
            <p className="input-helper">
              Você pode copiar e colar diretamente de sua planilha do Excel ou Google Sheets. Os dados serão separados por tabulação ou ponto e vírgula.
            </p>
          </div>
          <button 
            className="btn btn-primary" 
            style={{ width: '100%' }}
            onClick={handlePasteLoad}
            disabled={loading}
          >
            {loading ? <RefreshCw className="spin" size={16} /> : 'Processar Dados'}
          </button>
        </div>
      )}

      {loading && (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.5rem',
          marginTop: '1rem',
          fontSize: '0.875rem',
          color: 'var(--text-secondary)'
        }}>
          <RefreshCw className="spin" size={16} /> <span>Analisando layout e unindo cabeçalhos...</span>
        </div>
      )}
    </div>
  );
}
export { parseRawRows };
