import React, { useState, useEffect } from 'react';
import { ShoppingBag, Plus, DollarSign, CheckCircle, Grid3X3, Package, Trash2, ShoppingCart, Minus, X, Download, FileText } from 'lucide-react';
import { Product, Sale, DailySummary, Category, CartItem } from '../types';
import jsPDF from 'jspdf';

interface PointOfSaleProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  dailySales: Sale[];
  addSale: (sale: Sale) => void;
  finalizeDayWithSummary: (summary: DailySummary) => void;
}

const PointOfSale: React.FC<PointOfSaleProps> = ({
  products,
  setProducts,
  categories,
  setCategories,
  dailySales,
  addSale,
  finalizeDayWithSummary,
}) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [amountPaid, setAmountPaid] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductCategory, setNewProductCategory] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showDaySummary, setShowDaySummary] = useState(false);
  const [daySummaryData, setDaySummaryData] = useState<DailySummary | null>(null);
  const [showDeleteProduct, setShowDeleteProduct] = useState(false);
  const [deleteCategory, setDeleteCategory] = useState<string>('all');
  const [selectedProductsToDelete, setSelectedProductsToDelete] = useState<string[]>([]);
  const [showClearAllData, setShowClearAllData] = useState(false);

  // Verificar si el día ya fue finalizado
  const today = new Date().toDateString();
  const dayFinalized = localStorage.getItem('pos-day-finalized');
  const isDayFinalized = dayFinalized === today;

  // Prevenir scroll cuando hay modales abiertos
  useEffect(() => {
    if (showPayment || showAddProduct || showDaySummary || showDeleteProduct || showClearAllData) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showPayment, showAddProduct, showDaySummary, showDeleteProduct, showClearAllData]);

  const addToCart = (product: Product) => {
    // No permitir agregar productos si el día ya fue finalizado
    if (isDayFinalized) {
      alert('El día ya ha sido finalizado. No se pueden agregar más productos.');
      return;
    }
    setCart(prev => {
      const existingItem = prev.find(item => item.product.id === product.id);
      if (existingItem) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.product.id === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.product.price * item.quantity), 0);
  };

  const getCartItemCount = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const handleStartSale = () => {
    if (cart.length === 0) {
      alert('Agrega productos al carrito primero');
      return;
    }
    setShowPayment(true);
    setAmountPaid('');
  };

  const handleCompleteSale = () => {
    if (cart.length === 0 || !amountPaid) return;

    const totalAmount = getCartTotal();
    const paidAmount = parseFloat(amountPaid);
    const change = paidAmount - totalAmount;

    if (change < 0) {
      alert('El monto pagado es insuficiente');
      return;
    }

    const sale: Sale = {
      id: Date.now().toString(),
      items: [...cart],
      totalAmount,
      amountPaid: paidAmount,
      change,
      timestamp: new Date().toISOString(),
    };

    addSale(sale);
    setShowPayment(false);
    clearCart();
    setAmountPaid('');
  };

  const handleAddProduct = () => {
    if (!newProductName || !newProductPrice || !newProductCategory) return;

    const newProduct: Product = {
      id: Date.now().toString(),
      name: newProductName,
      price: parseFloat(newProductPrice),
      category: newProductCategory,
    };

    const updatedProducts = [...products, newProduct];
    setProducts(updatedProducts);
    localStorage.setItem('pos-products', JSON.stringify(updatedProducts));
    
    setNewProductName('');
    setNewProductPrice('');
    setNewProductCategory('');
    setShowAddProduct(false);
  };

  const handleDeleteProducts = () => {
    if (selectedProductsToDelete.length === 0) {
      alert('Selecciona al menos un producto para eliminar');
      return;
    }

    const updatedProducts = products.filter(product => 
      !selectedProductsToDelete.includes(product.id)
    );
    
    setProducts(updatedProducts);
    localStorage.setItem('pos-products', JSON.stringify(updatedProducts));
    setSelectedProductsToDelete([]);
    setShowDeleteProduct(false);
    setDeleteCategory('all');
  };

  const toggleProductSelection = (productId: string) => {
    setSelectedProductsToDelete(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleFinalizeDay = () => {
    if (dailySales.length === 0) {
      alert('No hay ventas registradas para finalizar el día');
      return;
    }


    const totalRevenue = dailySales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const itemsSold = dailySales.reduce((sum, sale) => 
      sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
    );
    
    const summary: DailySummary = {
      date: new Date().toDateString(),
      totalSales: dailySales.length,
      totalRevenue,
      salesCount: dailySales.length,
      itemsSold,
      averageSale: totalRevenue / dailySales.length,
    };

    setDaySummaryData(summary);
    setShowDaySummary(true);
    finalizeDayWithSummary(summary);
  };

  const generatePDF = (summary: DailySummary, sales: Sale[]) => {
    const doc = new jsPDF();
    const today = new Date();
    const dateStr = today.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Header profesional
    doc.setFillColor(59, 130, 246); // Azul
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setFontSize(24);
    doc.setTextColor(255, 255, 255);
    doc.text('La Familia', 20, 25);
    
    doc.setFontSize(12);
    doc.text('Productos de Limpieza', 20, 32);
    
    // Título y fecha
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(`RESUMEN DE VENTAS`, 20, 55);
    doc.setFontSize(12);
    doc.text(`${dateStr}`, 20, 65);
    
    // Línea separadora
    doc.setDrawColor(59, 130, 246);
    doc.setLineWidth(1);
    doc.line(20, 70, 190, 70);
    
    // Estadísticas del día
    doc.setFontSize(14);
    doc.setTextColor(59, 130, 246);
    doc.text('ESTADÍSTICAS DEL DÍA', 20, 85);
    
    // Cajas de estadísticas con diseño profesional
    const stats = [
      { label: 'Total de Ventas', value: summary.salesCount.toString(), x: 20, y: 95 },
      { label: 'Ingresos Totales', value: `$${summary.totalRevenue.toLocaleString()}`, x: 110, y: 95 },
      { label: 'Productos Vendidos', value: summary.itemsSold.toString(), x: 20, y: 120 },
      { label: 'Promedio por Venta', value: `$${Math.round(summary.averageSale).toLocaleString()}`, x: 110, y: 120 }
    ];
    
    stats.forEach(stat => {
      // Caja con fondo azul claro
      doc.setFillColor(240, 248, 255);
      doc.rect(stat.x, stat.y, 80, 20, 'F');
      doc.setDrawColor(59, 130, 246);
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
    doc.setTextColor(59, 130, 246);
    doc.text('DETALLE DE VENTAS', 20, 160);
    
    let yPos = 175;
    
    sales.forEach((sale, index) => {
      if (yPos > 250) {
        doc.addPage();
        // Repetir header en nueva página
        doc.setFillColor(59, 130, 246);
        doc.rect(0, 0, 210, 30, 'F');
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text('La Familia - Continuación', 20, 20);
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
          doc.setFillColor(59, 130, 246);
          doc.rect(0, 0, 210, 30, 'F');
          doc.setFontSize(16);
          doc.setTextColor(255, 255, 255);
          doc.text('La Familia - Continuación', 20, 20);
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
      doc.text(`Generado el ${new Date().toLocaleDateString('es-ES')} - Sistema POS La Familia`, 20, 285);
    }
    
    const fileName = `resumen-${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}.pdf`;
    doc.save(fileName);
  };

  const clearAllData = () => {
    localStorage.removeItem('pos-products');
    localStorage.removeItem('pos-all-sales');
    localStorage.removeItem('pos-summaries');
    localStorage.removeItem('pos-categories');
    localStorage.removeItem('pos-day-finalized');
    localStorage.removeItem('pos-logged-in');
    window.location.reload();
  };

  const dailyTotal = dailySales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  const dailyItemsSold = dailySales.reduce((sum, sale) => 
    sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
  );

  const filteredProducts = selectedCategory === 'all' 
    ? products 
    : products.filter(product => product.category === selectedCategory);

  const deleteFilteredProducts = deleteCategory === 'all' 
    ? products 
    : products.filter(product => product.category === deleteCategory);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Resumen del día */}
      <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-blue-200 mb-4 sm:mb-6">
        <div className="flex flex-col gap-4 sm:gap-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg sm:text-xl font-bold text-blue-900">Ventas de Hoy</h2>
            <button
              onClick={() => setShowClearAllData(true)}
              className="p-2 sm:p-3 text-red-600 hover:bg-red-50 rounded-lg transition-all"
              title="Limpiar todos los datos"
            >
              <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 sm:p-4 rounded-lg border border-blue-200">
              <p className="text-xs text-blue-700 font-semibold mb-1">Ventas</p>
              <p className="text-base sm:text-2xl font-bold text-blue-900">{dailySales.length}</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-3 sm:p-4 rounded-lg border border-green-200">
              <p className="text-xs text-green-700 font-semibold mb-1">Ingresos</p>
              <p className="text-base sm:text-2xl font-bold text-green-800">${dailyTotal.toLocaleString()}</p>
            </div>
            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-3 sm:p-4 rounded-lg border border-indigo-200">
              <p className="text-xs text-indigo-700 font-semibold mb-1">Productos</p>
              <p className="text-base sm:text-2xl font-bold text-indigo-800">{dailyItemsSold}</p>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-3 sm:p-4 rounded-lg border border-orange-200">
              <p className="text-xs text-orange-700 font-semibold mb-1">Promedio</p>
              <p className="text-base sm:text-2xl font-bold text-orange-800">
                ${dailySales.length > 0 ? Math.round(dailyTotal / dailySales.length).toLocaleString() : '0'}
              </p>
            </div>
          </div>
          
          <button
            onClick={handleFinalizeDay}
            disabled={dailySales.length === 0 || isDayFinalized}
            className="w-full px-3 sm:px-6 py-2.5 sm:py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2 text-sm sm:text-base"
          >
            <CheckCircle className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            {isDayFinalized ? 'Día Finalizado' : 'Finalizar Día'}
          </button>
        </div>
      </div>

      {/* Carrito de compras */}
      {cart.length > 0 && (
        <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-blue-200 mb-4 sm:mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-base sm:text-xl font-bold text-blue-900 flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 sm:h-6 sm:w-6 text-blue-700" />
              Carrito ({getCartItemCount()} productos)
            </h2>
            <button
              onClick={clearCart}
              className="text-red-600 hover:bg-red-50 p-1.5 sm:p-2 rounded-lg transition-all"
            >
              <Trash2 className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </button>
          </div>

          <div className="space-y-2 sm:space-y-3 mb-4 sm:mb-6 max-h-48 sm:max-h-64 overflow-y-auto">
            {cart.map((item) => (
              <div key={item.product.id} className="flex items-center justify-between p-3 sm:p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                <div className="flex-1">
                  <h3 className="text-sm sm:text-base font-semibold text-blue-900 leading-tight">{item.product.name}</h3>
                  <p className="text-xs sm:text-sm text-green-700 font-bold">${item.product.price.toLocaleString()} c/u</p>
                </div>
                
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="flex items-center gap-1 bg-white rounded-lg border border-blue-300 p-1">
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      className="p-1.5 hover:bg-blue-100 rounded-md transition-all"
                    >
                      <Minus className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
                    </button>
                    <span className="px-2 sm:px-3 py-1 font-bold text-blue-900 min-w-[2rem] text-center text-sm sm:text-base">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      className="p-1.5 hover:bg-blue-100 rounded-md transition-all"
                    >
                      <Plus className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
                    </button>
                  </div>
                  
                  <div className="text-right min-w-[3.5rem] sm:min-w-[4rem]">
                    <p className="text-sm sm:text-base font-bold text-blue-900">
                      ${(item.product.price * item.quantity).toLocaleString()}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <X className="h-3 w-3 sm:h-4 sm:w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-blue-200 pt-4">
            <div className="flex justify-between items-center mb-4">
              <span className="text-base sm:text-xl font-bold text-blue-900">Total:</span>
              <span className="text-xl sm:text-3xl font-bold text-green-700">
                ${getCartTotal().toLocaleString()}
              </span>
            </div>
            
            <button
              onClick={handleStartSale}
              className="w-full px-3 sm:px-6 py-2.5 sm:py-4 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              <ShoppingBag className="h-4 w-4 sm:h-6 sm:w-6" />
              Procesar Venta
            </button>
          </div>
        </div>
      )}

      {/* Categorías */}
      <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-blue-200 mb-4 sm:mb-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-base sm:text-xl font-bold text-blue-900">Categorías</h2>
          <Grid3X3 className="h-4 w-4 sm:h-6 sm:w-6 text-blue-700" />
        </div>
        
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`p-4 rounded-lg font-semibold transition-all ${
              selectedCategory === 'all'
                ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg'
                : 'bg-blue-100 text-blue-700 hover:bg-blue-200 hover:text-blue-900'
            }`}
          >
            <span className="text-xs sm:text-sm">Todos</span>
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`p-2 sm:p-4 rounded-lg font-semibold transition-all ${
                selectedCategory === category.id
                  ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg'
                  : 'bg-blue-100 text-blue-700 hover:bg-blue-200 hover:text-blue-900'
              }`}
            >
              <span className="text-lg sm:text-xl mb-1 block">{category.icon}</span>
              <span className="text-xs sm:text-sm leading-tight">{category.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Productos */}
      <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-blue-200 mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4 mb-6">
          <h2 className="text-base sm:text-xl font-bold text-blue-900 flex-shrink-0">
            {selectedCategory === 'all' ? 'Todos los Productos' : 
             categories.find(c => c.id === selectedCategory)?.name || 'Productos'}
          </h2>
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={() => setShowDeleteProduct(true)}
              className="px-3 sm:px-4 py-2 sm:py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center gap-1 sm:gap-2"
            >
              <Trash2 className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              <span className="text-xs sm:text-base">Eliminar</span>
            </button>
            <button
              onClick={() => setShowAddProduct(true)}
              className="px-3 sm:px-4 py-2 sm:py-3 bg-gradient-to-r from-blue-700 to-blue-800 hover:from-blue-800 hover:to-blue-900 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center gap-1 sm:gap-2"
            >
              <Plus className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              <span className="text-xs sm:text-base">Agregar</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {filteredProducts.map((product) => {
            const category = categories.find(c => c.id === product.category);
            const cartItem = cart.find(item => item.product.id === product.id);
            
            return (
              <div key={product.id} className="border border-blue-200 rounded-lg p-3 sm:p-6 hover:shadow-xl transition-all bg-gradient-to-br from-white to-blue-50 relative">
                {cartItem && (
                  <div className="absolute -top-2 -right-2 bg-green-600 text-white rounded-full w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center font-bold text-xs sm:text-sm shadow-lg">
                    {cartItem.quantity}
                  </div>
                )}
                
                <div className="flex justify-between items-start mb-2 sm:mb-4">
                  <h3 className="font-semibold text-blue-900 text-sm sm:text-lg leading-tight pr-2">{product.name}</h3>
                  {category && (
                    <span className="px-2 sm:px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold bg-blue-100 text-blue-700 flex-shrink-0">
                      {category.icon}
                    </span>
                  )}
                </div>
                
                <p className="text-xl sm:text-3xl font-bold text-green-700 mb-3 sm:mb-6">${product.price.toLocaleString()}</p>
                
                <button
                  onClick={() => addToCart(product)}
                  disabled={isDayFinalized}
                  className="w-full px-3 sm:px-4 py-3 sm:py-4 bg-gradient-to-r from-blue-700 to-blue-800 hover:from-blue-800 hover:to-blue-900 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-1 sm:gap-2"
                >
                  <ShoppingCart className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
                  <span className="text-xs sm:text-base">
                    {isDayFinalized ? 'Día Finalizado' : 'Agregar al Carrito'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ventas del día */}
      {dailySales.length > 0 && (
        <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 border border-blue-200 mb-4 sm:mb-6">
          <h2 className="text-base sm:text-xl font-bold text-blue-900 mb-4 sm:mb-6">Registro de Ventas</h2>
          <div className="space-y-3 sm:space-y-4 max-h-64 sm:max-h-80 overflow-y-auto">
            {dailySales.map((sale) => (
              <div key={sale.id} className="p-3 sm:p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-bold text-green-700 text-sm sm:text-lg">${sale.totalAmount.toLocaleString()}</p>
                    <p className="text-xs sm:text-sm text-blue-600">
                      {new Date(sale.timestamp).toLocaleTimeString('es-ES', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs sm:text-sm text-blue-600">Pagó: ${sale.amountPaid.toLocaleString()}</p>
                    <p className="text-xs sm:text-sm text-blue-600">Vuelto: ${sale.change.toLocaleString()}</p>
                  </div>
                </div>
                
                <div className="space-y-1">
                  {sale.items.map((item, index) => (
                    <div key={index} className="flex justify-between text-xs sm:text-sm">
                      <span className="text-blue-700">{item.product.name} x{item.quantity}</span>
                      <span className="font-semibold text-blue-900">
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

      {/* Modal de pago */}
      {showPayment && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50" style={{ margin: 0, padding: '12px 16px' }}>
          <div className="bg-white rounded-2xl p-4 sm:p-8 w-full max-w-md shadow-2xl max-h-[95vh] overflow-y-auto border border-slate-200">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mb-4 sm:mb-6">Procesar Venta</h3>
            
            <div className="mb-4 sm:mb-6 p-4 sm:p-6 bg-gradient-to-r from-slate-50 to-slate-100 rounded-xl border border-slate-200">
              <div className="space-y-1 sm:space-y-2 mb-3 sm:mb-4">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-xs sm:text-sm">
                    <span>{item.product.name} x{item.quantity}</span>
                    <span className="font-medium">
                      ${(item.product.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-200 pt-2 sm:pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-base sm:text-lg font-medium text-slate-800">Total:</span>
                  <span className="text-2xl sm:text-3xl font-bold text-emerald-700">
                    ${getCartTotal().toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="mb-4 sm:mb-6">
              <label htmlFor="amountPaid" className="block text-sm font-medium text-slate-700 mb-2 sm:mb-3">
                Cantidad pagada
              </label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-1/2 transform -translate-y-1/2 h-6 w-6 text-slate-400" />
                <input
                  type="number"
                  id="amountPaid"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full pl-12 sm:pl-14 pr-4 py-3 sm:py-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-500 focus:border-transparent text-lg sm:text-xl font-semibold"
                  placeholder="0"
                  min={getCartTotal()}
                />
              </div>
            </div>

            {amountPaid && parseFloat(amountPaid) >= getCartTotal() && (
              <div className="mb-4 sm:mb-6 p-4 sm:p-6 bg-gradient-to-r from-emerald-50 to-emerald-100 border border-emerald-200 rounded-xl">
                <p className="text-xl sm:text-2xl font-bold text-emerald-800">
                  Vuelto: ${(parseFloat(amountPaid) - getCartTotal()).toLocaleString()}
                </p>
              </div>
            )}

            <div className="flex gap-3 sm:gap-4">
              <button
                onClick={() => setShowPayment(false)}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-slate-300 hover:bg-slate-400 text-slate-800 font-semibold rounded-xl transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleCompleteSale}
                disabled={!amountPaid || parseFloat(amountPaid) < getCartTotal()}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Completar Venta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal agregar producto */}
      {showAddProduct && (
        <div className="fixed inset-0 bg-blue-500/20 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50" style={{ margin: 0, padding: '12px 16px' }}>
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 w-full max-w-md shadow-2xl max-h-[95vh] overflow-y-auto border border-blue-200">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">Agregar Producto</h3>
            
            <div className="space-y-4 sm:space-y-6 mb-6 sm:mb-8">
              <div>
                <label htmlFor="productName" className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre del producto
                </label>
                <input
                  type="text"
                  id="productName"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  className="w-full px-4 py-3 sm:py-4 border border-blue-300 rounded-xl sm:rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: Detergente Líquido"
                />
              </div>

              <div>
                <label htmlFor="productPrice" className="block text-sm font-medium text-gray-700 mb-2">
                  Precio
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="number"
                    id="productPrice"
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 sm:py-4 border border-blue-300 rounded-xl sm:rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="productCategory" className="block text-sm font-medium text-gray-700 mb-2">
                  Categoría
                </label>
                <select
                  id="productCategory"
                  value={newProductCategory}
                  onChange={(e) => setNewProductCategory(e.target.value)}
                  className="w-full px-4 py-3 sm:py-4 border border-blue-300 rounded-xl sm:rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Seleccionar categoría</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.icon} {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3 sm:gap-4">
              <button
                onClick={() => setShowAddProduct(false)}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold rounded-xl sm:rounded-2xl transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddProduct}
                disabled={!newProductName || !newProductPrice || !newProductCategory}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed text-white font-semibold rounded-xl sm:rounded-2xl transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal eliminar productos */}
      {showDeleteProduct && (
        <div className="fixed inset-0 bg-blue-500/20 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50" style={{ margin: 0, padding: '12px 16px' }}>
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 w-full max-w-2xl shadow-2xl max-h-[95vh] overflow-y-auto border border-red-200">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">Eliminar Productos</h3>
            
            {/* Selector de categoría */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Filtrar por categoría
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                <button
                  onClick={() => setDeleteCategory('all')}
                  className={`p-3 rounded-xl font-medium transition-all text-sm ${
                    deleteCategory === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-blue-50'
                  }`}
                >
                  Todos
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setDeleteCategory(category.id)}
                    className={`p-3 rounded-xl font-medium transition-all text-sm ${
                      deleteCategory === category.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-blue-50'
                    }`}
                  >
                    <span className="block mb-1">{category.icon}</span>
                    {category.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Lista de productos */}
            <div className="mb-6">
              <p className="text-sm text-gray-600 mb-3">
                Selecciona los productos que deseas eliminar:
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {deleteFilteredProducts.map((product) => {
                  const category = categories.find(c => c.id === product.category);
                  const isSelected = selectedProductsToDelete.includes(product.id);
                  
                  return (
                    <div
                      key={product.id}
                      onClick={() => toggleProductSelection(product.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-red-50 border-red-300'
                          : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                            isSelected ? 'bg-red-500 border-red-500' : 'border-gray-300'
                          }`}>
                            {isSelected && <span className="text-white text-xs">✓</span>}
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{product.name}</h4>
                            <p className="text-sm text-gray-500">${product.price.toLocaleString()}</p>
                          </div>
                        </div>
                        {category && (
                          <span className="px-2 py-1 rounded-lg text-xs bg-blue-100 text-blue-800">
                            {category.icon} {category.name}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedProductsToDelete.length > 0 && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-red-800 font-medium">
                  Se eliminarán {selectedProductsToDelete.length} producto(s)
                </p>
              </div>
            )}

            <div className="flex gap-3 sm:gap-4">
              <button
                onClick={() => {
                  setShowDeleteProduct(false);
                  setSelectedProductsToDelete([]);
                  setDeleteCategory('all');
                }}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold rounded-xl sm:rounded-2xl transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteProducts}
                disabled={selectedProductsToDelete.length === 0}
                className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed text-white font-semibold rounded-xl sm:rounded-2xl transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Eliminar Seleccionados
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal resumen del día */}
      {showDaySummary && daySummaryData && (
        <div className="fixed inset-0 bg-blue-500/20 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50" style={{ margin: 0, padding: '12px 16px' }}>
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 w-full max-w-lg shadow-2xl max-h-[95vh] overflow-y-auto border border-blue-200">
            <div className="text-center mb-6">
              <div className="mb-4">
                <CheckCircle className="h-16 w-16 text-blue-500 mx-auto mb-4" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">¡Día Finalizado!</h3>
              <p className="text-gray-600">
                {new Date().toLocaleDateString('es-ES', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-2xl border border-blue-200 text-center">
                <ShoppingBag className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-blue-600 font-medium mb-1">Total Ventas</p>
                <p className="text-2xl font-bold text-blue-800">{daySummaryData.salesCount}</p>
              </div>
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-2xl border border-blue-200 text-center">
                <DollarSign className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-blue-600 font-medium mb-1">Ingresos</p>
                <p className="text-2xl font-bold text-blue-800">${daySummaryData.totalRevenue.toLocaleString()}</p>
              </div>
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-2xl border border-blue-200 text-center">
                <Package className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-blue-600 font-medium mb-1">Productos</p>
                <p className="text-2xl font-bold text-blue-800">{daySummaryData.itemsSold}</p>
              </div>
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-2xl border border-blue-200 text-center">
                <FileText className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-blue-600 font-medium mb-1">Promedio</p>
                <p className="text-2xl font-bold text-blue-800">${Math.round(daySummaryData.averageSale).toLocaleString()}</p>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => {
                  const allSales = JSON.parse(localStorage.getItem('pos-all-sales') || '[]');
                  const todayString = new Date().toDateString();
                  const todaySales = allSales.filter((sale: Sale) => 
                    new Date(sale.timestamp).toDateString() === todayString
                  );
                  generatePDF(daySummaryData, todaySales);
                }}
                className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-2xl transition-all shadow-lg hover:shadow-xl transform hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <Download className="h-5 w-5" />
                Descargar Resumen PDF
              </button>
              
              <button
                onClick={() => setShowDaySummary(false)}
                className="w-full px-6 py-4 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold rounded-2xl transition-all"
              >
                Cerrar Resumen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal limpiar todos los datos */}
      {showClearAllData && (
        <div className="fixed inset-0 bg-blue-500/20 backdrop-blur-sm flex items-center justify-center z-50" style={{ margin: 0, padding: '12px 16px' }}>
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 w-full max-w-md shadow-2xl max-h-[95vh] overflow-y-auto border border-red-200">
            <div className="text-center mb-6">
              <div className="mb-4">
                <Trash2 className="h-16 w-16 text-red-500 mx-auto mb-4" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">¿Limpiar Todos los Datos?</h3>
            </div>

            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
              <h4 className="font-semibold text-red-800 mb-3">Esta acción eliminará permanentemente:</h4>
              <ul className="space-y-2 text-sm text-red-700">
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  Todos los productos del inventario
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  Todas las ventas registradas
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  Todos los resúmenes diarios
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  Todas las categorías personalizadas
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  La sesión actual (tendrás que volver a iniciar sesión)
                </li>
              </ul>
            </div>

            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
              <p className="text-yellow-800 font-medium text-center">
                ⚠️ Esta acción NO se puede deshacer
              </p>
            </div>

            <div className="space-y-3">
              <button
                onClick={clearAllData}
                className="w-full px-6 py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold rounded-2xl transition-all shadow-lg hover:shadow-xl transform hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <Trash2 className="h-5 w-5" />
                Sí, Eliminar Todos los Datos
              </button>
              
              <button
                onClick={() => setShowClearAllData(false)}
                className="w-full px-6 py-4 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold rounded-2xl transition-all"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PointOfSale;