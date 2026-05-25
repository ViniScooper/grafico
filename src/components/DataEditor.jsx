import React, { useState } from 'react';
import { Plus, Trash2, RotateCcw, Search, ChevronLeft, ChevronRight, Dog, Cat, Layers, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function DataEditor({ 
  data, 
  columns, 
  onDataChange, 
  onResetData,
  hasChanges
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activeSubTable, setActiveSubTable] = useState('auto'); // 'auto' (detects and splits if possible), 'dogs', 'cats', 'all'
  
  if (!data || data.length === 0) return null;

  const rowsPerPage = 15;

  // Detect if we have a split layout for Dogs and Cats
  const hasDogsColumns = columns.some(c => c.name.startsWith('CÃES_'));
  const hasCatsColumns = columns.some(c => c.name.startsWith('GATOS_'));
  const isSplitLayout = hasDogsColumns && hasCatsColumns;

  // Determine active view mode
  let viewMode = activeSubTable;
  if (activeSubTable === 'auto' && isSplitLayout) {
    viewMode = 'dogs'; // Default to Dogs first
  } else if (activeSubTable === 'auto') {
    viewMode = 'all';
  }

  // Filter columns based on viewMode
  let visibleColumns = [...columns];
  if (isSplitLayout) {
    if (viewMode === 'dogs') {
      visibleColumns = columns.filter(c => c.name.startsWith('CÃES_'));
    } else if (viewMode === 'cats') {
      visibleColumns = columns.filter(c => c.name.startsWith('GATOS_'));
    }
  }

  // Filter rows based on viewMode (remove rows that are empty for the active sub-table)
  let visibleRows = data.map((row, idx) => ({ ...row, _originalIndex: idx }));
  
  if (isSplitLayout) {
    if (viewMode === 'dogs') {
      visibleRows = visibleRows.filter(row => {
        // Row is valid if it has at least some content in dog columns
        return hasDogsColumns && columns.some(c => c.name.startsWith('CÃES_') && String(row[c.name]).trim() !== '');
      });
    } else if (viewMode === 'cats') {
      visibleRows = visibleRows.filter(row => {
        // Row is valid if it has at least some content in cat columns
        return hasCatsColumns && columns.some(c => c.name.startsWith('GATOS_') && String(row[c.name]).trim() !== '');
      });
    }
  }

  // Apply search filtering
  if (searchTerm.trim() !== '') {
    const term = searchTerm.toLowerCase();
    visibleRows = visibleRows.filter(row => {
      return visibleColumns.some(col => {
        const val = row[col.name];
        return val !== undefined && val !== null && String(val).toLowerCase().includes(term);
      });
    });
  }

  // Pagination math
  const totalRows = visibleRows.length;
  const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedRows = visibleRows.slice(startIndex, startIndex + rowsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleCellChange = (originalIndex, colName, value) => {
    const updatedData = [...data];
    const column = columns.find(c => c.name === colName);
    
    // Parse value depending on column type
    let parsedValue = value;
    if (column && column.type === 'numeric') {
      const cleanVal = String(value).trim().replace(',', '.');
      if (cleanVal === '') {
        parsedValue = '';
      } else {
        const num = Number(cleanVal);
        parsedValue = isNaN(num) ? value : num;
      }
    }

    updatedData[originalIndex] = {
      ...updatedData[originalIndex],
      [colName]: parsedValue
    };
    onDataChange(updatedData);
  };

  const handleAddRow = () => {
    const newRow = {};
    columns.forEach((col) => {
      newRow[col.name] = col.type === 'numeric' ? 0 : '';
    });
    onDataChange([...data, newRow]);
    
    // Go to last page
    const newTotal = totalRows + 1;
    setCurrentPage(Math.ceil(newTotal / rowsPerPage));
  };

  const handleDeleteRow = (originalIndex) => {
    const updatedData = data.filter((_, idx) => idx !== originalIndex);
    onDataChange(updatedData);
  };

  const handleExportExcel = () => {
    // Generate worksheet from data array
    const cleanedData = data.map(row => {
      const cleanRow = { ...row };
      delete cleanRow._originalIndex;
      return cleanRow;
    });
    
    const worksheet = XLSX.utils.json_to_sheet(cleanedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Dados Clínicos");
    
    // Auto-fit column widths
    const maxLens = {};
    cleanedData.forEach(row => {
      Object.keys(row).forEach(key => {
        const valStr = String(row[key] || '');
        maxLens[key] = Math.max(maxLens[key] || key.length, valStr.length);
      });
    });
    worksheet['!cols'] = Object.keys(maxLens).map(key => ({ wch: maxLens[key] + 3 }));

    XLSX.writeFile(workbook, "animais_clinica_atualizado.xlsx");
  };

  // Helper to strip prefix for clean headers
  const getCleanHeader = (name) => {
    if (name.startsWith('CÃES_')) return name.replace('CÃES_', '');
    if (name.startsWith('GATOS_')) return name.replace('GATOS_', '');
    return name;
  };

  return (
    <div className="glass-card fade-in data-editor-container" style={{ padding: '1.75rem', border: '1px solid var(--border-color)' }}>
      
      {/* HEADER CONTROLS */}
      <div className="data-editor-header" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Tabela de Dados Clínicos</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              Dê um clique no campo para editar os valores. As alterações atualizam os gráficos automaticamente.
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {hasChanges && (
              <button 
                className="btn btn-secondary btn-sm" 
                onClick={onResetData}
                style={{ padding: '0.5rem 0.8rem' }}
                title="Restaurar base de dados original"
              >
                <RotateCcw size={14} /> Restaurar
              </button>
            )}
            <button 
              className="btn btn-secondary btn-sm" 
              onClick={handleExportExcel} 
              style={{ padding: '0.5rem 0.8rem', border: '1px solid var(--color-primary)', color: 'var(--color-success)' }}
              title="Baixar planilha editada em formato Excel (.xlsx)"
            >
              <Download size={14} /> Baixar Planilha
            </button>
            <button className="btn btn-primary btn-sm" onClick={handleAddRow} style={{ padding: '0.5rem 0.8rem' }}>
              <Plus size={14} /> Adicionar Paciente
            </button>
          </div>
        </div>

        {/* SUB-TABLE TABS & SEARCH BAR */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', width: '100%', borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: '1rem' }}>
          
          {/* Tabs for splitting side-by-side datasets */}
          {isSplitLayout && (
            <div className="tab-container" style={{ margin: 0, padding: '0.2rem' }}>
              <button 
                className={`tab-btn ${viewMode === 'dogs' ? 'active' : ''}`}
                onClick={() => { setActiveSubTable('dogs'); setCurrentPage(1); }}
                style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}
              >
                <Dog size={14} /> Cães ({data.filter(row => columns.some(c => c.name.startsWith('CÃES_') && String(row[c.name]).trim() !== '')).length})
              </button>
              <button 
                className={`tab-btn ${viewMode === 'cats' ? 'active' : ''}`}
                onClick={() => { setActiveSubTable('cats'); setCurrentPage(1); }}
                style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}
              >
                <Cat size={14} /> Gatos ({data.filter(row => columns.some(c => c.name.startsWith('GATOS_') && String(row[c.name]).trim() !== '')).length})
              </button>
              <button 
                className={`tab-btn ${viewMode === 'all' ? 'active' : ''}`}
                onClick={() => { setActiveSubTable('all'); setCurrentPage(1); }}
                style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}
              >
                <Layers size={14} /> Tabela Completa ({data.length})
              </button>
            </div>
          )}

          {/* Search Box */}
          <div style={{ position: 'relative', width: '100%', maxWidth: '280px' }}>
            <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
              <Search size={16} />
            </span>
            <input 
              type="text" 
              className="input-field" 
              placeholder="Buscar na tabela..." 
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              style={{ paddingLeft: '32px', paddingTop: '0.5rem', paddingBottom: '0.5rem', fontSize: '0.85rem' }}
            />
          </div>
        </div>
      </div>

      {/* DATA GRID TABLE */}
      <div className="table-wrapper" style={{ border: '1px solid var(--border-color)', borderRadius: '8px' }}>
        <table className="spreadsheet-table">
          <thead>
            <tr>
              <th style={{ width: '60px', textAlign: 'center', background: '#f1f5f9' }}># Original</th>
              {visibleColumns.map((col) => (
                <th key={col.name} style={{ background: '#f1f5f9' }}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{getCleanHeader(col.name)}</span>
                    {viewMode === 'all' && (
                      <span style={{ fontSize: '0.65rem', color: 'var(--color-primary)', fontWeight: 600 }}>
                        {col.name.startsWith('CÃES_') ? 'Cão' : col.name.startsWith('GATOS_') ? 'Gato' : 'Geral'}
                      </span>
                    )}
                  </div>
                </th>
              ))}
              <th style={{ width: '70px', textAlign: 'center', background: '#f1f5f9' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length > 0 ? (
              paginatedRows.map((row, index) => {
                const originalRowIdx = row._originalIndex;
                return (
                  <tr key={index}>
                    <td style={{ textAlign: 'center', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.8rem' }}>
                      {originalRowIdx + 1}
                    </td>
                    {visibleColumns.map((col) => (
                      <td key={col.name} style={{ padding: '0.35rem 0.75rem' }}>
                        <input
                          type="text"
                          className="table-input"
                          value={row[col.name] !== undefined ? row[col.name] : ''}
                          onChange={(e) => handleCellChange(originalRowIdx, col.name, e.target.value)}
                          style={{
                            padding: '0.4rem',
                            fontSize: '0.9rem',
                            color: '#0f172a',
                            fontWeight: 500,
                            borderRadius: '4px',
                            border: '1px solid transparent',
                            background: 'transparent'
                          }}
                          onFocus={(e) => {
                            e.target.style.border = '1px solid var(--border-focus)';
                            e.target.style.background = '#ffffff';
                          }}
                          onBlur={(e) => {
                            e.target.style.border = '1px solid transparent';
                            e.target.style.background = 'transparent';
                          }}
                        />
                      </td>
                    ))}
                    <td style={{ textAlign: 'center' }}>
                      <button 
                        className="btn btn-danger btn-sm" 
                        style={{ padding: '0.3rem 0.5rem', border: 'none', background: 'transparent' }}
                        onClick={() => handleDeleteRow(originalRowIdx)}
                        title="Excluir paciente"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={visibleColumns.length + 2} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  Nenhum registro encontrado correspondente aos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINATION CONTROLS */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Exibindo {Math.min(totalRows, startIndex + 1)} - {Math.min(totalRows, startIndex + rowsPerPage)} de <strong>{totalRows}</strong> registros
          {viewMode !== 'all' && ` (Filtrado de ${data.length} total)`}
        </span>
        
        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <button 
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.35rem 0.6rem', minWidth: '32px' }}
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft size={16} />
            </button>
            
            {Array.from({ length: totalPages }).map((_, i) => {
              const pageNum = i + 1;
              // Only render nearby pages to avoid rendering 50 buttons
              if (pageNum === 1 || pageNum === totalPages || Math.abs(pageNum - currentPage) <= 1) {
                return (
                  <button
                    key={pageNum}
                    className={`btn btn-sm ${currentPage === pageNum ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '0.35rem 0.75rem', minWidth: '32px' }}
                    onClick={() => handlePageChange(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              } else if (pageNum === 2 || pageNum === totalPages - 1) {
                return <span key={pageNum} style={{ color: 'var(--text-muted)', padding: '0 0.25rem' }}>...</span>;
              }
              return null;
            })}

            <button 
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.35rem 0.6rem', minWidth: '32px' }}
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
