import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Eye, TrendingUp, DollarSign, ShoppingBag, Package, Download, Calendar, BarChart3 } from 'lucide-react';
import { DailySummary, Sale } from '../types';
import jsPDF from 'jspdf';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  LineElement,
  PointElement,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  LineElement,
  PointElement
);

interface CalendarViewProps {
  dailySummaries: DailySummary[];
}

const CalendarView: React.FC<CalendarViewProps> = ({ dailySummaries }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<DailySummary | null>(null);
  const [selectedDaySales, setSelectedDaySales] = useState<Sale[]>([]);
  const [showDateRangeModal, setShowDateRangeModal] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const today = new Date();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Obtener días del mes
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const startDateOfCalendar = new Date(firstDayOfMonth);
  startDateOfCalendar.setDate(startDateOfCalendar.getDate() - firstDayOfMonth.getDay());

  const days = [];
  const current = new Date(startDateOfCalendar);

  for (let i = 0; i < 42; i++) {
    days.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const generateDateRangePDF = (startDateStr: string, endDateStr: string) => {
    const start = new Date(startDateStr);
    const end = new Date(endDateStr);
    
    // Obtener todas las ventas en el rango de fechas
    const allSales = JSON.parse(localStorage.getItem('pos-all-sales') || '[]');
    const rangeSales = allSales.filter((sale: Sale) => {
      const saleDate = new Date(sale.timestamp);
      return saleDate >= start && saleDate <= end;
    });

    // Calcular estadísticas del rango
    const totalRevenue = rangeSales.reduce((sum: number, sale: Sale) => sum + sale.totalAmount, 0);
    const totalSales = rangeSales.length;
    const itemsSold = rangeSales.reduce((sum: number, sale: Sale) => 
      sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
    );
    const averageSale = totalSales > 0 ? totalRevenue / totalSales : 0;

    // Agrupar ventas por día
    const salesByDay: { [key: string]: Sale[] } = {};
    rangeSales.forEach((sale: Sale) => {
      const dayKey = new Date(sale.timestamp).toDateString();
      if (!salesByDay[dayKey]) {
        salesByDay[dayKey] = [];
      }
      salesByDay[dayKey].push(sale);
    });

    const doc = new jsPDF();
    const startDateStr2 = start.toLocaleDateString('es-ES');
    const endDateStr2 = end.toLocaleDateString('es-ES');

    // Header profesional
    doc.setFillColor(71, 85, 105); // slate-700
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setFontSize(24);
    doc.setTextColor(255, 255, 255);
    doc.text('SMS', 20, 20);
    
    // Título y rango de fechas
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(`REPORTE DE VENTAS`, 20, 45);
    doc.setFontSize(12);
    doc.text(`Período: ${startDateStr2} - ${endDateStr2}`, 20, 55);
    
    // Línea separadora
    doc.setDrawColor(71, 85, 105);
    doc.setLineWidth(1);
    doc.line(20, 60, 190, 60);
    
    // Estadísticas del período
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text('RESUMEN DEL PERÍODO', 20, 75);
    
    // Cajas de estadísticas
    const stats = [
      { label: 'Total de Ventas', value: totalSales.toString(), x: 20, y: 85 },
      { label: 'Ingresos Totales', value: `$${totalRevenue.toLocaleString()}`, x: 110, y: 85 },
      { label: 'Productos Vendidos', value: itemsSold.toString(), x: 20, y: 110 },
      { label: 'Promedio por Venta', value: `$${Math.round(averageSale).toLocaleString()}`, x: 110, y: 110 }
    ];
    
    stats.forEach(stat => {
      doc.setFillColor(248, 250, 252);
      doc.rect(stat.x, stat.y, 80, 20, 'F');
      doc.setDrawColor(71, 85, 105);
      doc.rect(stat.x, stat.y, 80, 20);
      
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(stat.label, stat.x + 5, stat.y + 8);
      
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text(stat.value, stat.x + 5, stat.y + 16);
    });
    
    // Detalle por días
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text('DETALLE POR DÍAS', 20, 150);
    
    let yPos = 165;
    
    Object.keys(salesByDay).sort().forEach((dayKey) => {
      const daySales = salesByDay[dayKey];
      const dayRevenue = daySales.reduce((sum, sale) => sum + sale.totalAmount, 0);
      const dayDate = new Date(dayKey).toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      if (yPos > 250) {
        doc.addPage();
        doc.setFillColor(71, 85, 105);
        doc.rect(0, 0, 210, 30, 'F');
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text('SMS - Continuación', 20, 20);
        yPos = 40;
      }
      
      // Encabezado del día
      doc.setFillColor(245, 245, 245);
      doc.rect(20, yPos - 5, 170, 12, 'F');
      
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(`${dayDate}`, 25, yPos + 2);
      doc.text(`${daySales.length} ventas - $${dayRevenue.toLocaleString()}`, 130, yPos + 2);
      
      yPos += 15;
      
      // Ventas del día
      daySales.forEach((sale, index) => {
        if (yPos > 270) {
          doc.addPage();
          doc.setFillColor(71, 85, 105);
          doc.rect(0, 0, 210, 30, 'F');
          doc.setFontSize(16);
          doc.setTextColor(255, 255, 255);
          doc.text('SMS - Continuación', 20, 20);
          yPos = 40;
        }
        
        const time = new Date(sale.timestamp).toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit'
        });
        
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
        doc.text(`  ${time} - $${sale.totalAmount.toLocaleString()}`, 25, yPos);
        yPos += 8;
        
        sale.items.forEach((item) => {
          if (yPos > 270) {
            doc.addPage();
            doc.setFillColor(71, 85, 105);
            doc.rect(0, 0, 210, 30, 'F');
            doc.setFontSize(16);
            doc.setTextColor(255, 255, 255);
            doc.text('SMS - Continuación', 20, 20);
            yPos = 40;
          }
          
          doc.setFontSize(9);
          doc.setTextColor(120, 120, 120);
          doc.text(`    • ${item.product.name} x${item.quantity} = $${(item.product.price * item.quantity).toLocaleString()}`, 30, yPos);
          yPos += 6;
        });
        yPos += 3;
      });
      yPos += 10;
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Página ${i} de ${pageCount}`, 170, 285);
      doc.text(`Generado el ${new Date().toLocaleDateString('es-ES')} - SMS`, 20, 285);
    }
    
    const fileName = `reporte-${start.getFullYear()}-${(start.getMonth() + 1).toString().padStart(2, '0')}-${start.getDate().toString().padStart(2, '0')}_${end.getFullYear()}-${(end.getMonth() + 1).toString().padStart(2, '0')}-${end.getDate().toString().padStart(2, '0')}.pdf`;
    doc.save(fileName);
  };

  const generateDayPDF = (summary: DailySummary, sales: Sale[]) => {
    const doc = new jsPDF();
    const today = new Date(summary.date);
    const dateStr = today.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Header profesional
    doc.setFillColor(71, 85, 105);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setFontSize(24);
    doc.setTextColor(255, 255, 255);
    doc.text('SMS', 20, 20);
    
    // Título y fecha
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(`RESUMEN DE VENTAS`, 20, 45);
    doc.setFontSize(12);
    doc.text(`${dateStr}`, 20, 55);
    
    // Línea separadora
    doc.setDrawColor(71, 85, 105);
    doc.setLineWidth(1);
    doc.line(20, 60, 190, 60);
    
    // Estadísticas del día
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text('ESTADÍSTICAS DEL DÍA', 20, 75);
    
    // Cajas de estadísticas con diseño profesional
    const stats = [
      { label: 'Total de Ventas', value: summary.salesCount.toString(), x: 20, y: 85 },
      { label: 'Ingresos Totales', value: `$${summary.totalRevenue.toLocaleString()}`, x: 110, y: 85 },
      { label: 'Productos Vendidos', value: summary.itemsSold.toString(), x: 20, y: 110 },
      { label: 'Promedio por Venta', value: `$${Math.round(summary.averageSale).toLocaleString()}`, x: 110, y: 110 }
    ];
    
    stats.forEach(stat => {
      // Caja con fondo gris claro
      doc.setFillColor(248, 250, 252);
      doc.rect(stat.x, stat.y, 80, 20, 'F');
      doc.setDrawColor(71, 85, 105);
      doc.rect(stat.x, stat.y, 80, 20);
      
      // Etiqueta
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(stat.label, stat.x + 5, stat.y + 8);
      
      // Valor
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text(stat.value, stat.x + 5, stat.y + 16);
    });
    
    // Sección de detalle de ventas
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text('DETALLE DE VENTAS', 20, 150);
    
    let yPos = 165;
    
    sales.forEach((sale, index) => {
      if (yPos > 250) {
        doc.addPage();
        // Repetir header en nueva página
        doc.setFillColor(71, 85, 105);
        doc.rect(0, 0, 210, 30, 'F');
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text('SMS - Continuación', 20, 20);
        yPos = 40;
      }
      
      const time = new Date(sale.timestamp).toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit'
      });
      
      // Encabezado de cada venta
      doc.setFillColor(245, 245, 245);
      doc.rect(20, yPos - 5, 170, 12, 'F');
      
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(`VENTA #${index + 1} - ${time}`, 25, yPos + 2);
      doc.text(`TOTAL: $${sale.totalAmount.toLocaleString()}`, 130, yPos + 2);
      
      yPos += 15;
      
      // Productos de la venta
      sale.items.forEach((item) => {
        if (yPos > 270) {
          doc.addPage();
          doc.setFillColor(71, 85, 105);
          doc.rect(0, 0, 210, 30, 'F');
          doc.setFontSize(16);
          doc.setTextColor(255, 255, 255);
          doc.text('SMS - Continuación', 20, 20);
          yPos = 40;
        }
        
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
        doc.text(`• ${item.product.name}`, 25, yPos);
        doc.text(`Cant: ${item.quantity}`, 110, yPos);
        doc.text(`Precio: $${item.product.price.toLocaleString()}`, 130, yPos);
        doc.text(`Subtotal: $${(item.product.price * item.quantity).toLocaleString()}`, 160, yPos);
        yPos += 8;
      });
      
      // Información de pago
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text(`Pagó: $${sale.amountPaid.toLocaleString()} | Cambio: $${sale.change.toLocaleString()}`, 25, yPos);
      yPos += 15;
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Página ${i} de ${pageCount}`, 170, 285);
      doc.text(`Generado el ${new Date().toLocaleDateString('es-ES')} - SMS`, 20, 285);
    }
    
    const fileName = `resumen-${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}.pdf`;
    doc.save(fileName);
  };

  const handleDayClick = (day: Date) => {
    const dayString = day.toDateString();
    const summary = dailySummaries.find(s => s.date === dayString);
    
    if (summary) {
      setSelectedDay(summary);
      // Cargar ventas de ese día
      const allSales = JSON.parse(localStorage.getItem('pos-all-sales') || '[]');
      const daySales = allSales.filter((sale: Sale) => 
        new Date(sale.timestamp).toDateString() === dayString
      );
      setSelectedDaySales(daySales);
    }
  };

  const handleDateRangeSubmit = () => {
    if (!startDate || !endDate) {
      alert('Por favor selecciona ambas fechas');
      return;
    }
    
    if (new Date(startDate) > new Date(endDate)) {
      alert('La fecha de inicio debe ser anterior a la fecha de fin');
      return;
    }
    
    generateDateRangePDF(startDate, endDate);
    setShowDateRangeModal(false);
    setStartDate('');
    setEndDate('');
  };

  // Prevenir scroll cuando hay modal abierto
  useEffect(() => {
    if (selectedDay || showDateRangeModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedDay, showDateRangeModal]);

  const getDayStatus = (day: Date) => {
    const dayString = day.toDateString();
    const summary = dailySummaries.find(s => s.date === dayString);
    const isTodayDate = dayString === today.toDateString();
    const isCurrentMonth = day.getMonth() === month;

    return {
      summary,
      isToday: isTodayDate,
      isCurrentMonth,
    };
  };

  // Calcular totales del mes
  const monthSummaries = dailySummaries.filter(summary => {
    const summaryDate = new Date(summary.date);
    return summaryDate.getMonth() === month && summaryDate.getFullYear() === year;
  });

  const monthTotals = {
    totalRevenue: monthSummaries.reduce((sum, s) => sum + s.totalRevenue, 0),
    totalSales: monthSummaries.reduce((sum, s) => sum + s.salesCount, 0),
    itemsSold: monthSummaries.reduce((sum, s) => sum + s.itemsSold, 0),
    daysWithSales: monthSummaries.length,
    averageSale: monthSummaries.length > 0 ? monthSummaries.reduce((sum, s) => sum + s.totalRevenue, 0) / monthSummaries.reduce((sum, s) => sum + s.salesCount, 0) : 0,
  };

  // Datos para gráficos
  const chartData = {
    labels: monthSummaries.map(s => new Date(s.date).getDate().toString()),
    datasets: [
      {
        label: 'Ingresos Diarios',
        data: monthSummaries.map(s => s.totalRevenue),
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderColor: 'rgba(16, 185, 129, 1)',
        borderWidth: 2,
      },
    ],
  };

  const salesChartData = {
    labels: monthSummaries.map(s => new Date(s.date).getDate().toString()),
    datasets: [
      {
        label: 'Ventas Diarias',
        data: monthSummaries.map(s => s.salesCount),
        borderColor: 'rgba(71, 85, 105, 1)',
        backgroundColor: 'rgba(71, 85, 105, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-6">
      {/* Resumen del mes */}
      <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-slate-200 mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-4 sm:mb-6">Resumen de {monthNames[month]} {year}</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-3 sm:p-4 rounded-lg border border-emerald-200">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-700" />
              <p className="text-xs sm:text-sm text-emerald-700 font-medium">Ingresos Totales</p>
            </div>
            <p className="text-base sm:text-2xl font-bold text-emerald-800">${monthTotals.totalRevenue.toLocaleString()}</p>
          </div>
          <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 rounded-lg border border-slate-200">
            <div className="flex items-center gap-2 mb-2">
              <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5 text-slate-700" />
              <p className="text-xs sm:text-sm text-slate-700 font-medium">Total Ventas</p>
            </div>
            <p className="text-base sm:text-2xl font-bold text-slate-800">{monthTotals.totalSales}</p>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 sm:p-4 rounded-lg border border-blue-200">
            <div className="flex items-center gap-2 mb-2">
              <Package className="h-4 w-4 sm:h-5 sm:w-5 text-blue-700" />
              <p className="text-xs sm:text-sm text-blue-700 font-medium">Productos Vendidos</p>
            </div>
            <p className="text-base sm:text-2xl font-bold text-blue-800">{monthTotals.itemsSold}</p>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-3 sm:p-4 rounded-lg border border-amber-200">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-amber-700" />
              <p className="text-xs sm:text-sm text-amber-700 font-medium">Promedio por Venta</p>
            </div>
            <p className="text-base sm:text-2xl font-bold text-amber-800">${Math.round(monthTotals.averageSale).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Gráficos estadísticos */}
      {monthSummaries.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-slate-200 mb-4 sm:mb-0">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="h-5 w-5 text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-800">Ingresos Diarios</h3>
            </div>
            <div className="h-48 sm:h-64">
              <Bar data={chartData} options={chartOptions} />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-slate-600" />
              <h3 className="text-lg font-bold text-slate-800">Tendencia de Ventas</h3>
            </div>
            <div className="h-48 sm:h-64">
              <Line data={salesChartData} options={chartOptions} />
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-slate-200 mb-4 sm:mb-6">
        {/* Header del calendario */}
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <button
            onClick={() => navigateMonth('prev')}
            className="p-2 sm:p-3 hover:bg-slate-100 rounded-lg transition-all text-slate-600"
          >
            <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
          
          <h2 className="text-lg sm:text-2xl font-bold text-slate-800">
            {monthNames[month]} {year}
          </h2>
          
          <button
            onClick={() => navigateMonth('next')}
            className="p-2 sm:p-3 hover:bg-slate-100 rounded-lg transition-all text-slate-600"
          >
            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </div>

        {/* Días de la semana */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-3 sm:mb-4">
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day) => (
            <div key={day} className="p-1.5 sm:p-3 text-center text-xs sm:text-sm font-bold text-slate-600 bg-slate-100 rounded-lg">
              {day}
            </div>
          ))}
        </div>

        {/* Días del mes */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((day, index) => {
            const { summary, isToday: isTodayDate, isCurrentMonth } = getDayStatus(day);
            
            return (
              <button
                key={index}
                onClick={() => handleDayClick(day)}
                disabled={!summary}
                className={`
                  p-1.5 sm:p-3 text-center rounded-lg transition-all relative min-h-[45px] sm:min-h-[70px] flex flex-col justify-center
                  ${!isCurrentMonth ? 'text-slate-300' : 'text-slate-800'}
                  ${summary 
                    ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold cursor-pointer shadow-lg hover:shadow-xl transform hover:scale-105' 
                    : 'bg-slate-100 text-slate-400 cursor-default'
                  }
                  ${isTodayDate ? 'ring-2 ring-slate-700' : ''}
                `}
              >
                <span className="text-xs sm:text-lg font-bold">{day.getDate()}</span>
                {summary && (
                  <span className="text-xs opacity-90 mt-0.5 sm:mt-1 leading-none">
                    ${summary.totalRevenue >= 1000 ? Math.round(summary.totalRevenue / 1000) + 'k' : summary.totalRevenue}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Leyenda */}
        <div className="flex items-center justify-center gap-4 sm:gap-6 mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-slate-100 rounded-lg"></div>
            <span className="text-sm text-slate-600">Sin ventas</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg"></div>
            <span className="text-sm text-slate-600">Con ventas</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-slate-100 border-2 border-slate-700 rounded-lg"></div>
            <span className="text-sm text-slate-600">Hoy</span>
          </div>
        </div>

        {/* Botón para reporte por rango de fechas */}
        <div className="mt-6 pt-6 border-t border-slate-200">
          <button
            onClick={() => setShowDateRangeModal(true)}
            className="w-full px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2 text-sm sm:text-base"
          >
            <Calendar className="h-5 w-5" />
            <span>Generar Reporte por Rango de Fechas</span>
          </button>
        </div>
      </div>

      {/* Modal selector de rango de fechas */}
      {showDateRangeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-8 w-full max-w-md shadow-2xl max-h-[95vh] overflow-y-auto border border-slate-200">
            <div className="flex items-center gap-3 mb-6">
              <Calendar className="h-6 w-6 text-slate-600" />
              <h3 className="text-lg sm:text-2xl font-bold text-slate-800">Seleccionar Rango</h3>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label htmlFor="startDate" className="block text-sm font-medium text-slate-700 mb-2">
                  Fecha de inicio
                </label>
                <input
                  type="date"
                  id="startDate"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-slate-700 mb-2">
                  Fecha de fin
                </label>
                <input
                  type="date"
                  id="endDate"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex gap-3 sm:gap-4">
              <button
                onClick={() => {
                  setShowDateRangeModal(false);
                  setStartDate('');
                  setEndDate('');
                }}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-slate-300 hover:bg-slate-400 text-slate-800 font-semibold rounded-lg transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleDateRangeSubmit}
                disabled={!startDate || !endDate}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <Download className="h-4 w-4 sm:h-5 sm:w-5" />
                Generar PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detalles del día seleccionado */}
      {selectedDay && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-8 w-full max-w-4xl shadow-2xl max-h-[95vh] border border-slate-200 overflow-y-auto">
            <div className="flex items-center gap-3 mb-6">
              <Eye className="h-5 w-5 sm:h-6 sm:w-6 text-slate-600" />
              <h3 className="text-base sm:text-2xl font-bold text-slate-800">
                Resumen del {new Date(selectedDay.date).toLocaleDateString('es-ES', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5 text-slate-600" />
                  <p className="text-xs sm:text-sm text-slate-600 font-medium">Ventas</p>
                </div>
                <p className="text-lg sm:text-3xl font-bold text-slate-800">{selectedDay.salesCount}</p>
              </div>
              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-3 sm:p-4 rounded-lg border border-emerald-200">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-700" />
                  <p className="text-xs sm:text-sm text-emerald-700 font-medium">Ingresos</p>
                </div>
                <p className="text-lg sm:text-3xl font-bold text-emerald-800">${selectedDay.totalRevenue.toLocaleString()}</p>
              </div>
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 sm:p-4 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <Package className="h-4 w-4 sm:h-5 sm:w-5 text-blue-700" />
                  <p className="text-xs sm:text-sm text-blue-700 font-medium">Productos</p>
                </div>
                <p className="text-lg sm:text-3xl font-bold text-blue-800">{selectedDay.itemsSold}</p>
              </div>
              <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-3 sm:p-4 rounded-lg border border-amber-200">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-amber-700" />
                  <p className="text-xs sm:text-sm text-amber-700 font-medium">Promedio por Venta</p>
                </div>
                <p className="text-lg sm:text-3xl font-bold text-amber-800">
                  ${Math.round(selectedDay.averageSale).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Lista de ventas del día */}
            {selectedDaySales.length > 0 && (
              <div className="mb-6 sm:mb-8">
                <h4 className="text-base sm:text-lg font-semibold text-slate-800 mb-3 sm:mb-4">Detalle de Ventas</h4>
                <div className="space-y-3 sm:space-y-4 max-h-48 sm:max-h-80 overflow-y-auto border border-slate-200 rounded-lg p-3">
                  {selectedDaySales.map((sale) => (
                    <div key={sale.id} className="p-3 sm:p-4 bg-gradient-to-r from-slate-50 to-slate-100 rounded-lg border border-slate-200">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-bold text-emerald-700 text-base sm:text-lg">${sale.totalAmount.toLocaleString()}</p>
                          <p className="text-sm text-slate-500">
                            {new Date(sale.timestamp).toLocaleTimeString('es-ES', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-slate-500">Pagó: ${sale.amountPaid.toLocaleString()}</p>
                          <p className="text-xs text-slate-500">Vuelto: ${sale.change.toLocaleString()}</p>
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        {sale.items.map((item, index) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span className="text-slate-600">{item.product.name} x{item.quantity}</span>
                            <span className="font-medium text-slate-800">
                              ${(item.product.price * item.quantity).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 sm:gap-4">
              <button
                onClick={() => generateDayPDF(selectedDay, selectedDaySales)}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <Download className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-sm sm:text-base">Descargar PDF</span>
              </button>
              <button
                onClick={() => setSelectedDay(null)}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-slate-400 to-slate-500 hover:from-slate-500 hover:to-slate-600 text-white font-medium rounded-lg transition-all"
              >
                <span className="text-sm sm:text-base">Cerrar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarView;