import React, { useRef, useState } from 'react';
import { 
  ResponsiveContainer, BarChart, Bar, LineChart, Line, AreaChart, Area, 
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { PALETTES } from './ChartCustomizer';
import { Download, Image as ImageIcon, FileText, Check, AlertTriangle } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-chart-tooltip">
        <p className="custom-chart-tooltip-label">{label}</p>
        {payload.map((entry, idx) => (
          <p key={idx} className="custom-chart-tooltip-value" style={{ color: entry.color || entry.fill }}>
            <span>{entry.name}:</span>
            <span style={{ fontWeight: 600 }}>
              {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
            </span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function ChartRenderer({ data, config }) {
  const chartRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [exportedStatus, setExportedStatus] = useState(''); // 'png', 'pdf', ''
  
  if (!data || data.length === 0 || !config.xAxisKey || config.yAxisKeys.length === 0) {
    return (
      <div className="glass-card empty-state" style={{ minHeight: '400px' }}>
        <AlertTriangle size={48} className="empty-state-icon" style={{ color: 'var(--color-warning)' }} />
        <h3>Configuração Incompleta</h3>
        <p style={{ marginTop: '0.5rem', maxWidth: '300px' }}>
          Por favor, verifique se selecionou o Eixo X e pelo menos uma coluna do Eixo Y no menu lateral.
        </p>
      </div>
    );
  }

  const palette = PALETTES[config.paletteIndex] || PALETTES[0];
  const colors = palette.colors;

  // Export to PNG
  const handleExportPNG = async () => {
    if (!chartRef.current) return;
    setExporting(true);
    setExportedStatus('png');

    try {
      // Small timeout to allow active states or animations to settle if any
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const canvas = await html2canvas(chartRef.current, {
        backgroundColor: '#ffffff', // Clean white background for light theme
        scale: 2, // Double scale for high-definition quality
        logging: false,
        useCORS: true
      });
      
      const imgData = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${config.title || 'grafico'}.png`;
      link.href = imgData;
      link.click();
      
      setTimeout(() => {
        setExportedStatus('');
        setExporting(false);
      }, 1500);
    } catch (err) {
      console.error('Erro ao exportar PNG:', err);
      setExporting(false);
      setExportedStatus('');
    }
  };

  // Export to PDF
  const handleExportPDF = async () => {
    if (!chartRef.current) return;
    setExporting(true);
    setExportedStatus('pdf');

    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const canvas = await html2canvas(chartRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false,
        useCORS: true
      });
      
      const imgData = canvas.toDataURL('image/png');
      
      // Determine orientation based on chart dimensions
      const orientation = canvas.width > canvas.height ? 'l' : 'p';
      const pdf = new jsPDF({
        orientation: orientation,
        unit: 'px',
        format: [canvas.width / 2, canvas.height / 2] // Scale back to correct size
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
      pdf.save(`${config.title || 'grafico'}.pdf`);
      
      setTimeout(() => {
        setExportedStatus('');
        setExporting(false);
      }, 1500);
    } catch (err) {
      console.error('Erro ao exportar PDF:', err);
      setExporting(false);
      setExportedStatus('');
    }
  };

  // Render different Recharts types
  const renderChartContent = () => {
    const { type, xAxisKey, yAxisKeys, showGrid, showLegend } = config;

    switch (type) {
      case 'bar':
        return (
          <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.1)" />}
            <XAxis dataKey={xAxisKey} stroke="var(--text-secondary)" tickLine={false} axisLine={false} style={{ fontSize: '0.8rem' }} />
            <YAxis stroke="var(--text-secondary)" tickLine={false} axisLine={false} style={{ fontSize: '0.8rem' }} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(16, 185, 129, 0.04)' }} />
            {showLegend && <Legend wrapperStyle={{ paddingTop: '1rem', fontSize: '0.85rem' }} />}
            {yAxisKeys.map((key, index) => (
              <Bar 
                key={key} 
                dataKey={key} 
                fill={colors[index % colors.length]} 
                radius={[4, 4, 0, 0]}
                animationDuration={800}
              />
            ))}
          </BarChart>
        );

      case 'line':
        return (
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.1)" />}
            <XAxis dataKey={xAxisKey} stroke="var(--text-secondary)" tickLine={false} axisLine={false} style={{ fontSize: '0.8rem' }} />
            <YAxis stroke="var(--text-secondary)" tickLine={false} axisLine={false} style={{ fontSize: '0.8rem' }} />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend wrapperStyle={{ paddingTop: '1rem', fontSize: '0.85rem' }} />}
            {yAxisKeys.map((key, index) => (
              <Line 
                key={key} 
                type="monotone" 
                dataKey={key} 
                stroke={colors[index % colors.length]} 
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2 }}
                activeDot={{ r: 6 }}
                animationDuration={800}
              />
            ))}
          </LineChart>
        );

      case 'area':
        return (
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              {yAxisKeys.map((key, index) => (
                <linearGradient key={`grad-${key}`} id={`gradient-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors[index % colors.length]} stopOpacity={0.4}/>
                  <stop offset="95%" stopColor={colors[index % colors.length]} stopOpacity={0}/>
                </linearGradient>
              ))}
            </defs>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.1)" />}
            <XAxis dataKey={xAxisKey} stroke="var(--text-secondary)" tickLine={false} axisLine={false} style={{ fontSize: '0.8rem' }} />
            <YAxis stroke="var(--text-secondary)" tickLine={false} axisLine={false} style={{ fontSize: '0.8rem' }} />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend wrapperStyle={{ paddingTop: '1rem', fontSize: '0.85rem' }} />}
            {yAxisKeys.map((key, index) => (
              <Area 
                key={key} 
                type="monotone" 
                dataKey={key} 
                stroke={colors[index % colors.length]} 
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#gradient-${index})`}
                animationDuration={800}
              />
            ))}
          </AreaChart>
        );

      case 'pie':
        // Pie Chart is usually single YAxis key
        const pieKey = yAxisKeys[0];
        // Clean and group data points for Pie Chart to avoid overlap if there are too many slices
        let pieData = [...data];
        if (pieData.length > 7) {
          const sorted = [...pieData].sort((a, b) => (Number(b[pieKey]) || 0) - (Number(a[pieKey]) || 0));
          const top = sorted.slice(0, 6);
          const othersCount = sorted.slice(6).reduce((sum, item) => sum + (Number(item[pieKey]) || 0), 0);
          if (othersCount > 0) {
            top.push({
              [xAxisKey]: 'Outros',
              [pieKey]: othersCount
            });
          }
          pieData = top;
        }
        return (
          <PieChart margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend wrapperStyle={{ paddingTop: '1rem', fontSize: '0.85rem' }} />}
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={true}
              label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              outerRadius={120}
              fill="#8884d8"
              dataKey={pieKey}
              nameKey={xAxisKey}
              animationDuration={800}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
          </PieChart>
        );

      case 'radar':
        return (
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
            <PolarGrid stroke="rgba(16, 185, 129, 0.15)" />
            <PolarAngleAxis dataKey={xAxisKey} stroke="var(--text-secondary)" style={{ fontSize: '0.75rem' }} />
            <PolarRadiusAxis stroke="var(--text-muted)" style={{ fontSize: '0.75rem' }} />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend wrapperStyle={{ paddingTop: '1rem', fontSize: '0.85rem' }} />}
            {yAxisKeys.map((key, index) => (
              <Radar 
                key={key} 
                name={key} 
                dataKey={key} 
                stroke={colors[index % colors.length]} 
                fill={colors[index % colors.length]} 
                fillOpacity={0.25} 
                animationDuration={800}
              />
            ))}
          </RadarChart>
        );

      case 'scatter':
        // Scatter chart maps xAxisKey as coordinates on X and yAxisKeys[0] on Y
        const scatterY = yAxisKeys[0];
        return (
          <ScatterChart margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.1)" />}
            <XAxis 
              type={typeof data[0]?.[xAxisKey] === 'number' ? 'number' : 'category'} 
              dataKey={xAxisKey} 
              name={xAxisKey} 
              stroke="var(--text-secondary)"
              style={{ fontSize: '0.8rem' }}
            />
            <YAxis 
              type="number" 
              dataKey={scatterY} 
              name={scatterY} 
              stroke="var(--text-secondary)"
              style={{ fontSize: '0.8rem' }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
            {showLegend && <Legend wrapperStyle={{ paddingTop: '1rem', fontSize: '0.85rem' }} />}
            <Scatter 
              name={`${scatterY} vs ${xAxisKey}`} 
              data={data} 
              fill={colors[0]} 
              animationDuration={800}
            />
          </ScatterChart>
        );

      default:
        return null;
    }
  };

  return (
    <div className="chart-viewer-container fade-in">
      <div className="chart-header">
        <div className="chart-title-area">
          <h2>{config.title || 'Gráfico Interativo'}</h2>
          {config.subtitle && <p>{config.subtitle}</p>}
        </div>
        <div className="chart-export-buttons">
          <button 
            className="btn btn-secondary btn-sm" 
            onClick={handleExportPNG}
            disabled={exporting}
          >
            {exporting && exportedStatus === 'png' ? (
              <Check size={14} style={{ color: 'var(--color-success)' }} />
            ) : (
              <ImageIcon size={14} />
            )}
            <span>{exporting && exportedStatus === 'png' ? 'Salvo!' : 'Exportar PNG'}</span>
          </button>
          <button 
            className="btn btn-primary btn-sm" 
            onClick={handleExportPDF}
            disabled={exporting}
          >
            {exporting && exportedStatus === 'pdf' ? (
              <Check size={14} style={{ color: 'white' }} />
            ) : (
              <FileText size={14} />
            )}
            <span>{exporting && exportedStatus === 'pdf' ? 'Salvo!' : 'Exportar PDF'}</span>
          </button>
        </div>
      </div>

      <div 
        ref={chartRef} 
        className="chart-wrapper" 
        style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'stretch',
          justifyContent: 'center',
          gap: '1rem',
          padding: '2.5rem 1.5rem 1.5rem 1.5rem',
          // Styled with active backdrop and border to match friendly green-white theme
          background: 'linear-gradient(135deg, #ffffff, #f0fdf4)',
          boxShadow: 'var(--shadow-md)'
        }}
      >
        {/* Render titles inside container for export capability */}
        <div style={{ textAlign: 'center', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {config.title || 'Gráfico Gerado'}
          </h2>
          {config.subtitle && (
            <h4 style={{ fontSize: '0.9rem', fontWeight: 400, color: 'var(--text-secondary)' }}>
              {config.subtitle}
            </h4>
          )}
        </div>

        <div style={{ width: '100%', height: 400 }}>
          <ResponsiveContainer width="100%" height="100%">
            {renderChartContent()}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
export { CustomTooltip };
