import React from 'react';
import { ShoppingCart, Calendar, LogOut, Store, Scan } from 'lucide-react';
import PointOfSale from './PointOfSale';
import CalendarView from './CalendarView';
import ScanningView from './ScanningView';
import { Product, Sale, DailySummary, Category } from '../types';

interface DashboardProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  dailySales: Sale[];
  setDailySales: React.Dispatch<React.SetStateAction<Sale[]>>;
  dailySummaries: DailySummary[];
  currentView: 'pos' | 'calendar' | 'scan';
  setCurrentView: React.Dispatch<React.SetStateAction<'pos' | 'calendar' | 'scan'>>;
  addSale: (sale: Sale) => void;
  finalizeDayWithSummary: (summary: DailySummary) => void;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({
  products,
  setProducts,
  categories,
  setCategories,
  dailySales,
  setDailySales,
  dailySummaries,
  currentView,
  setCurrentView,
  addSale,
  finalizeDayWithSummary,
  onLogout,
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-sm shadow-lg border-b border-blue-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-20">
            <div className="flex items-center">
              <div className="flex items-center gap-3">
                <div className="p-1.5 sm:p-2 bg-gradient-to-br from-blue-700 to-blue-800 rounded-lg">
                  <Store className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-base sm:text-xl font-bold text-blue-900">
                  SMS
                </h1>
                  <p className="text-xs text-blue-600 hidden sm:block font-medium">Sistema de Gestión Comercial</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2 sm:gap-4">
              <nav className="flex gap-1 sm:gap-2">
                <button
                  onClick={() => setCurrentView('pos')}
                  className={`px-3 sm:px-4 py-2 rounded-lg font-semibold transition-all text-sm sm:text-base ${
                    currentView === 'pos'
                      ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg'
                      : 'text-blue-700 hover:text-blue-900 hover:bg-blue-100'
                  }`}
                >
                  <ShoppingCart className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  Ventas
                </button>
                <button
                  onClick={() => setCurrentView('scan')}
                  className={`px-3 sm:px-4 py-2 rounded-lg font-semibold transition-all text-sm sm:text-base ${
                    currentView === 'scan'
                      ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg'
                      : 'text-blue-700 hover:text-blue-900 hover:bg-blue-100'
                  }`}
                >
                  <Scan className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  Escanear
                </button>
                <button
                  onClick={() => setCurrentView('calendar')}
                  className={`px-3 sm:px-4 py-2 rounded-lg font-semibold transition-all text-sm sm:text-base ${
                    currentView === 'calendar'
                      ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg'
                      : 'text-blue-700 hover:text-blue-900 hover:bg-blue-100'
                  }`}
                >
                  <Calendar className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  Calendario
                </button>
              </nav>
              <button
                onClick={onLogout}
                className="p-1.5 sm:p-3 text-blue-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                title="Cerrar sesión"
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 sm:py-6">
        {currentView === 'pos' && (
          <PointOfSale
            products={products}
            setProducts={setProducts}
            categories={categories}
            setCategories={setCategories}
            dailySales={dailySales}
            addSale={addSale}
            finalizeDayWithSummary={finalizeDayWithSummary}
          />
        )}
        {currentView === 'scan' && (
          <ScanningView
            dailySales={dailySales}
            setDailySales={setDailySales}
            addSale={addSale}
          />
        )}
        {currentView === 'calendar' && (
          <CalendarView dailySummaries={dailySummaries} />
        )}
      </main>
    </div>
  );
};

export default Dashboard;