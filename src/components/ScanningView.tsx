import React, { useState, useEffect, useRef } from 'react';
import { Camera, Smartphone, Monitor, Wifi, WifiOff, CheckCircle, AlertCircle, Scan, Upload, Download, Eye, X, Plus, QrCode, RefreshCw, User } from 'lucide-react';
import { Sale, CartItem, Product } from '../types';
import QRCode from 'qrcode';
import QrScanner from 'qr-scanner';

interface ScanningViewProps {
  dailySales: Sale[];
  setDailySales: React.Dispatch<React.SetStateAction<Sale[]>>;
  addSale: (sale: Sale) => void;
}

interface ScannedProduct {
  name: string;
  price: number;
  quantity: number;
}

interface ScanSession {
  id: string;
  timestamp: string;
  products: ScannedProduct[];
  totalAmount: number;
  status: 'pending' | 'processed' | 'error';
}

interface ConnectionData {
  sessionId: string;
  timestamp: number;
  deviceType: 'mobile' | 'desktop';
  username: string;
}

interface ConnectedUser {
  username: string;
  deviceType: 'mobile' | 'desktop';
  timestamp: number;
}

const ScanningView: React.FC<ScanningViewProps> = ({
  dailySales,
  setDailySales,
  addSale,
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionCode, setConnectionCode] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [qrTimer, setQrTimer] = useState(30);
  const [scanSessions, setScanSessions] = useState<ScanSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ScanSession | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [showMobileView, setShowMobileView] = useState(false);
  const [connectedUsers, setConnectedUsers] = useState<ConnectedUser[]>([]);
  const [showUserNotification, setShowUserNotification] = useState(false);
  const [latestConnection, setLatestConnection] = useState<ConnectedUser | null>(null);
  const [isQrScanning, setIsQrScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const qrVideoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [qrStream, setQrStream] = useState<MediaStream | null>(null);
  const qrIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const qrScannerRef = useRef<QrScanner | null>(null);
  const [currentUser] = useState('Alejandro'); // Usuario actual del sistema

  // Generar código de conexión único y QR
  const generateConnectionCode = async () => {
    const sessionId = Math.random().toString(36).substring(2, 12).toUpperCase();
    const connectionData: ConnectionData = {
      sessionId,
      timestamp: Date.now(),
      deviceType: 'desktop',
      username: currentUser
    };
    
    setConnectionCode(sessionId);
    
    try {
      const qrData = JSON.stringify(connectionData);
      const qrUrl = await QRCode.toDataURL(qrData, {
        width: 200,
        margin: 2,
        color: {
          dark: '#1e40af',
          light: '#ffffff'
        }
      });
      setQrCodeUrl(qrUrl);
    } catch (error) {
      console.error('Error generando QR:', error);
    }
  };

  // Inicializar QR y timer
  useEffect(() => {
    generateConnectionCode();
    
    // Timer para regenerar QR cada 30 segundos
    qrIntervalRef.current = setInterval(() => {
      if (!isConnected) {
        generateConnectionCode();
        setQrTimer(30);
      }
    }, 30000);

    // Timer countdown
    timerIntervalRef.current = setInterval(() => {
      setQrTimer(prev => {
        if (prev <= 1) {
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (qrIntervalRef.current) clearInterval(qrIntervalRef.current);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isConnected]);

  // Detectar conexiones de dispositivos y usuarios
  useEffect(() => {
    const checkConnection = setInterval(() => {
      const savedConnection = localStorage.getItem('sms-device-connection');
      const currentLoggedUser = localStorage.getItem('pos-logged-in');
      
      if (savedConnection) {
        const connectionData: ConnectionData = JSON.parse(savedConnection);
        
        // Verificar si es una nueva conexión
        const existingUser = connectedUsers.find(u => 
          u.deviceType === connectionData.deviceType && u.username === connectionData.username
        );
        
        if (!existingUser && connectionData.sessionId === connectionCode) {
          const newUser: ConnectedUser = {
            username: connectionData.username,
            deviceType: connectionData.deviceType,
            timestamp: connectionData.timestamp
          };
          
          setConnectedUsers(prev => [...prev, newUser]);
          setLatestConnection(newUser);
          setShowUserNotification(true);
          setIsConnected(true);
          
          // Ocultar notificación después de 5 segundos
          setTimeout(() => {
            setShowUserNotification(false);
          }, 5000);
          
          localStorage.removeItem('sms-device-connection');
        }
      }

      // Detectar cuando el mismo usuario se conecta desde otro dispositivo
      if (currentLoggedUser === 'true') {
        const userConnections = localStorage.getItem('sms-user-connections');
        if (userConnections) {
          const connections = JSON.parse(userConnections);
          const currentDeviceType = window.innerWidth <= 768 ? 'mobile' : 'desktop';
          
          // Verificar si hay una nueva conexión del mismo usuario
          const newConnection = connections.find((conn: any) => 
            conn.username === currentUser && 
            conn.deviceType !== currentDeviceType &&
            !connectedUsers.find(u => u.username === conn.username && u.deviceType === conn.deviceType)
          );
          
          if (newConnection) {
            const user: ConnectedUser = {
              username: newConnection.username,
              deviceType: newConnection.deviceType,
              timestamp: newConnection.timestamp
            };
            
            setConnectedUsers(prev => [...prev, user]);
            setLatestConnection(user);
            setShowUserNotification(true);
            setIsConnected(true);
            
            setTimeout(() => {
              setShowUserNotification(false);
            }, 5000);
          }
        }
      }
    }, 1000);

    return () => clearInterval(checkConnection);
  }, [connectionCode, connectedUsers, currentUser]);

  // Registrar conexión del usuario actual
  useEffect(() => {
    const currentLoggedUser = localStorage.getItem('pos-logged-in');
    if (currentLoggedUser === 'true') {
      const currentDeviceType = window.innerWidth <= 768 ? 'mobile' : 'desktop';
      const userConnection = {
        username: currentUser,
        deviceType: currentDeviceType,
        timestamp: Date.now()
      };
      
      const existingConnections = JSON.parse(localStorage.getItem('sms-user-connections') || '[]');
      const updatedConnections = existingConnections.filter((conn: any) => 
        !(conn.username === currentUser && conn.deviceType === currentDeviceType)
      );
      updatedConnections.push(userConnection);
      
      localStorage.setItem('sms-user-connections', JSON.stringify(updatedConnections));
    }
  }, [currentUser]);

  // Detectar datos escaneados
  useEffect(() => {
    const interval = setInterval(() => {
      if (isConnected) {
        const scannedData = localStorage.getItem('sms-scanned-data');
        if (scannedData) {
          const scanData: ScanSession = JSON.parse(scannedData);
          setScanSessions(prev => [scanData, ...prev]);
          localStorage.removeItem('sms-scanned-data');
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [isConnected]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }
      setIsScanning(true);
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('No se pudo acceder a la cámara. Verifica los permisos del navegador.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
  };

  const startQrScanning = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      
      setQrStream(mediaStream);
      setIsQrScanning(true);
      
      if (qrVideoRef.current) {
        qrVideoRef.current.srcObject = mediaStream;
        await qrVideoRef.current.play();
        
        // Inicializar QR Scanner
        qrScannerRef.current = new QrScanner(
          qrVideoRef.current,
          (result) => {
            try {
              const connectionData: ConnectionData = JSON.parse(result.data);
              
              // Verificar que el QR sea válido y del sistema SMS
              if (connectionData.sessionId && connectionData.username && connectionData.deviceType) {
                // Guardar conexión
                localStorage.setItem('sms-device-connection', JSON.stringify({
                  ...connectionData,
                  deviceType: 'mobile',
                  username: currentUser,
                  timestamp: Date.now()
                }));
                
                stopQrScanning();
                alert('¡Conexión exitosa! Dispositivo vinculado correctamente.');
              } else {
                alert('QR no válido. Escanea el QR de conexión de SMS.');
              }
            } catch (error) {
              alert('Error al procesar el QR. Asegúrate de escanear el QR correcto.');
            }
          },
          {
            highlightScanRegion: true,
            highlightCodeOutline: true,
          }
        );
        
        qrScannerRef.current.start();
      }
    } catch (error) {
      console.error('Error accessing camera for QR:', error);
      alert('No se pudo acceder a la cámara. Verifica los permisos del navegador.');
      setIsQrScanning(false);
    }
  };

  const stopQrScanning = () => {
    if (qrScannerRef.current) {
      qrScannerRef.current.stop();
      qrScannerRef.current.destroy();
      qrScannerRef.current = null;
    }
    
    if (qrStream) {
      qrStream.getTracks().forEach(track => track.stop());
      setQrStream(null);
    }
    
    if (qrVideoRef.current) {
      qrVideoRef.current.srcObject = null;
    }
    
    setIsQrScanning(false);
  };

  const captureAndProcessImage = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;

    // Configurar canvas con el tamaño del video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Capturar frame del video
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Simular procesamiento de OCR (en un sistema real aquí iría la API de OCR)
    const mockScanData: ScanSession = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      products: [
        { name: 'Detergente Líquido 1L', price: 3500, quantity: 2 },
        { name: 'Desinfectante Multiuso', price: 2800, quantity: 1 },
        { name: 'Limpiador de Vidrios', price: 2200, quantity: 3 },
        { name: 'Aromatizante Lavanda', price: 1800, quantity: 1 },
      ],
      totalAmount: 15400,
      status: 'pending'
    };
    
    localStorage.setItem('sms-scanned-data', JSON.stringify(mockScanData));
    stopCamera();
    alert('Libreta escaneada correctamente. Procesando productos...');
  };

  const disconnectDevice = () => {
    setIsConnected(false);
    setConnectedUsers([]);
    stopCamera();
    stopQrScanning();
    setScanSessions([]);
    setShowUserNotification(false);
    setLatestConnection(null);
    localStorage.removeItem('sms-device-connection');
    localStorage.removeItem('sms-scanned-data');
    localStorage.removeItem('sms-user-connections');
  };

  const processScannedData = (session: ScanSession) => {
    const cartItems: CartItem[] = session.products.map(product => ({
      product: {
        id: Date.now().toString() + Math.random(),
        name: product.name,
        price: product.price,
        category: 'escaneado'
      } as Product,
      quantity: product.quantity
    }));

    const sale: Sale = {
      id: session.id,
      items: cartItems,
      totalAmount: session.totalAmount,
      amountPaid: session.totalAmount,
      change: 0,
      timestamp: session.timestamp,
    };

    addSale(sale);
    
    setScanSessions(prev => 
      prev.map(s => 
        s.id === session.id 
          ? { ...s, status: 'processed' }
          : s
      )
    );

    alert('Venta procesada y guardada exitosamente');
  };

  const deleteSession = (sessionId: string) => {
    setScanSessions(prev => prev.filter(s => s.id !== sessionId));
    if (selectedSession?.id === sessionId) {
      setSelectedSession(null);
    }
  };

  // Vista móvil optimizada
  const MobileView = () => (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header móvil */}
      <div className="bg-white shadow-lg border-b border-slate-200 sticky top-0 z-40">
        <div className="px-3 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-gradient-to-br from-blue-700 to-blue-800 rounded-lg">
                <Smartphone className="h-4 w-4 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900">SMS Móvil</h1>
                <p className="text-xs text-slate-600">Modo Escaneo</p>
              </div>
            </div>
            <button
              onClick={() => setShowMobileView(false)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-3 space-y-3">
        {/* Notificación de usuario conectado */}
        {showUserNotification && latestConnection && (
          <div className="bg-green-100 border border-green-300 rounded-lg p-3 flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-700" />
            <div className="text-sm">
              <p className="font-semibold text-green-800">Conectado a PC</p>
              <p className="text-green-700">Usuario: {latestConnection.username}</p>
            </div>
          </div>
        )}

        {/* Estado de conexión */}
        <div className="bg-white rounded-lg shadow-lg p-3 border border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className={`p-2 rounded-lg ${isConnected ? 'bg-green-100' : 'bg-red-100'}`}>
              {isConnected ? (
                <Wifi className="h-5 w-5 text-green-700" />
              ) : (
                <WifiOff className="h-5 w-5 text-red-700" />
              )}
            </div>
            <div>
              <p className="font-semibold text-slate-900 text-sm">
                {isConnected ? 'Conectado a PC' : 'Sin conexión'}
              </p>
              <p className="text-xs text-slate-600">
                {isConnected ? 'Listo para escanear' : 'Escanea el QR de la PC'}
              </p>
            </div>
          </div>

          {!isConnected && !isQrScanning && (
            <button
              onClick={startQrScanning}
              className="w-full px-3 py-3 bg-gradient-to-r from-blue-700 to-blue-800 hover:from-blue-800 hover:to-blue-900 text-white font-semibold rounded-lg transition-all shadow-lg flex items-center justify-center gap-2 text-sm"
            >
              <QrCode className="h-4 w-4" />
              Escanear QR de Conexión
            </button>
          )}

          {isQrScanning && (
            <div className="space-y-3">
              <video
                ref={qrVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-48 bg-black rounded-lg object-cover"
              />
              <div className="text-center">
                <p className="text-sm text-slate-600 mb-3">Apunta la cámara al QR de la PC</p>
                <button
                  onClick={stopQrScanning}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-all text-sm"
                >
                  Cancelar Escaneo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Usuarios conectados */}
        {connectedUsers.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-3 border border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-2">Dispositivos Conectados</h3>
            <div className="space-y-2">
              {connectedUsers.map((user, index) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg">
                  <User className="h-4 w-4 text-slate-600" />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900">{user.username}</p>
                    <p className="text-slate-600">{user.deviceType === 'desktop' ? 'PC' : 'Móvil'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Escaneo de libreta */}
        {isConnected && (
          <div className="bg-white rounded-lg shadow-lg p-3 border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-3">Escanear Libreta</h3>
            
            {!isScanning ? (
              <button
                onClick={startCamera}
                className="w-full px-3 py-4 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-lg transition-all shadow-lg flex items-center justify-center gap-2"
              >
                <Camera className="h-5 w-5" />
                Iniciar Cámara
              </button>
            ) : (
              <div className="space-y-3">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-48 bg-black rounded-lg object-cover"
                />
                <canvas ref={canvasRef} className="hidden" />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={stopCamera}
                    className="px-3 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-all text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={captureAndProcessImage}
                    className="px-3 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all text-sm"
                  >
                    Escanear
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Instrucciones */}
        <div className="bg-white rounded-lg shadow-lg p-3 border border-slate-200">
          <h4 className="font-semibold text-slate-900 mb-2 text-sm">Instrucciones</h4>
          <div className="space-y-1 text-xs text-slate-600">
            <p>1. Escanea el QR de la PC para conectar</p>
            <p>2. Una vez conectado, inicia la cámara</p>
            <p>3. Apunta a tu libreta con productos anotados</p>
            <p>4. Presiona "Escanear" para procesar</p>
          </div>
        </div>
      </div>
    </div>
  );

  if (showMobileView) {
    return <MobileView />;
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Notificación de usuario conectado */}
      {showUserNotification && latestConnection && (
        <div className="fixed top-4 right-4 bg-green-100 border border-green-300 rounded-lg p-4 shadow-lg z-50 max-w-sm">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-6 w-6 text-green-700" />
            <div>
              <p className="font-semibold text-green-800">Dispositivo Conectado</p>
              <p className="text-sm text-green-700">
                {latestConnection.username} - {latestConnection.deviceType === 'desktop' ? 'PC' : 'Móvil'}
              </p>
            </div>
            <button
              onClick={() => setShowUserNotification(false)}
              className="text-green-600 hover:text-green-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header de conexión */}
      <div className="bg-white rounded-lg shadow-xl p-4 sm:p-6 border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-lg ${isConnected ? 'bg-green-100' : 'bg-red-100'}`}>
              {isConnected ? (
                <Wifi className="h-6 w-6 text-green-700" />
              ) : (
                <WifiOff className="h-6 w-6 text-red-700" />
              )}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Sistema de Escaneo SMS
              </h2>
              <p className={`text-sm ${isConnected ? 'text-green-700' : 'text-red-700'}`}>
                {isConnected ? `${connectedUsers.length} dispositivo(s) conectado(s)` : 'Esperando conexión móvil'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setShowMobileView(true)}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg transition-all shadow-lg flex items-center justify-center gap-2"
            >
              <Smartphone className="h-4 w-4" />
              Vista Móvil
            </button>
            {isConnected && (
              <button
                onClick={disconnectDevice}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold rounded-lg transition-all shadow-lg flex items-center justify-center gap-2"
              >
                <X className="h-4 w-4" />
                Desconectar
              </button>
            )}
          </div>
        </div>

        {/* Usuarios conectados */}
        {connectedUsers.length > 0 && (
          <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Dispositivos Conectados</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {connectedUsers.map((user, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    {user.deviceType === 'desktop' ? (
                      <Monitor className="h-4 w-4 text-blue-700" />
                    ) : (
                      <Smartphone className="h-4 w-4 text-blue-700" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{user.username}</p>
                    <p className="text-xs text-slate-600">
                      {user.deviceType === 'desktop' ? 'PC' : 'Móvil'} - {new Date(user.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QR Code para conexión */}
        {!isConnected && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 text-center">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Conectar Dispositivo Móvil</h3>
              {qrCodeUrl && (
                <div className="mb-4">
                  <img 
                    src={qrCodeUrl} 
                    alt="QR Code" 
                    className="mx-auto w-48 h-48 border border-slate-300 rounded-lg"
                  />
                </div>
              )}
              <div className="flex items-center justify-center gap-2 mb-3">
                <RefreshCw className="h-4 w-4 text-slate-600" />
                <span className="text-sm text-slate-600">
                  Nuevo QR en {qrTimer}s
                </span>
              </div>
              <p className="text-sm text-slate-600 mb-4">
                Escanea este QR desde tu celular para conectar
              </p>
              <div className="bg-white border border-slate-300 rounded-lg p-3">
                <p className="text-xs text-slate-500 mb-1">Código de sesión:</p>
                <p className="text-lg font-bold text-slate-900">{connectionCode}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">¿Cómo funciona?</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="p-2 bg-blue-700 rounded-lg flex-shrink-0">
                    <span className="text-white font-bold text-sm">1</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Escanear QR</h4>
                    <p className="text-sm text-slate-600">Usa tu celular para escanear el código QR</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="p-2 bg-blue-700 rounded-lg flex-shrink-0">
                    <span className="text-white font-bold text-sm">2</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Conectar Dispositivos</h4>
                    <p className="text-sm text-slate-600">El celular se vincula automáticamente con la PC</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="p-2 bg-blue-700 rounded-lg flex-shrink-0">
                    <span className="text-white font-bold text-sm">3</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Escanear Libreta</h4>
                    <p className="text-sm text-slate-600">Apunta la cámara a tu libreta con productos anotados</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="p-2 bg-blue-700 rounded-lg flex-shrink-0">
                    <span className="text-white font-bold text-sm">4</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">Procesar Automáticamente</h4>
                    <p className="text-sm text-slate-600">Los productos aparecen en la PC para procesar</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sesiones de escaneo */}
      {scanSessions.length > 0 && (
        <div className="bg-white rounded-lg shadow-xl p-4 sm:p-6 border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-900">Productos Escaneados</h3>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Scan className="h-4 w-4" />
              <span>{scanSessions.length} sesiones</span>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {scanSessions.map((session) => (
              <div key={session.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200 hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${
                      session.status === 'processed' ? 'bg-green-100' :
                      session.status === 'error' ? 'bg-red-100' : 'bg-yellow-100'
                    }`}>
                      {session.status === 'processed' ? (
                        <CheckCircle className="h-5 w-5 text-green-700" />
                      ) : session.status === 'error' ? (
                        <AlertCircle className="h-5 w-5 text-red-700" />
                      ) : (
                        <Upload className="h-5 w-5 text-yellow-700" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {new Date(session.timestamp).toLocaleString('es-ES', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                      <p className="text-sm text-slate-600">
                        {session.products.length} productos
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-green-700">
                      ${session.totalAmount.toLocaleString()}
                    </p>
                  </div>
                </div>
                
                <div className="space-y-1 mb-4">
                  {session.products.slice(0, 2).map((product, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span className="text-slate-700">{product.name} x{product.quantity}</span>
                      <span className="font-semibold text-slate-900">
                        ${(product.price * product.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {session.products.length > 2 && (
                    <p className="text-xs text-slate-500">
                      +{session.products.length - 2} productos más...
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedSession(session)}
                    className="flex-1 px-3 py-2 text-slate-700 hover:bg-slate-200 rounded-lg transition-all flex items-center justify-center gap-1"
                  >
                    <Eye className="h-4 w-4" />
                    <span className="text-sm">Ver</span>
                  </button>
                  {session.status === 'pending' && (
                    <button
                      onClick={() => processScannedData(session)}
                      className="flex-1 px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-all"
                    >
                      Procesar
                    </button>
                  )}
                  <button
                    onClick={() => deleteSession(session.id)}
                    className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal de detalles de sesión */}
      {selectedSession && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-2xl shadow-2xl max-h-[95vh] overflow-y-auto border border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900">Detalles del Escaneo</h3>
              <button
                onClick={() => setSelectedSession(null)}
                className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-600 font-medium">Fecha y Hora</p>
                  <p className="text-slate-900 font-semibold">
                    {new Date(selectedSession.timestamp).toLocaleString('es-ES')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 font-medium">Total</p>
                  <p className="text-2xl font-bold text-green-700">
                    ${selectedSession.totalAmount.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="font-semibold text-slate-900 mb-3">Productos Escaneados</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {selectedSession.products.map((product, index) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div>
                      <p className="font-semibold text-slate-900">{product.name}</p>
                      <p className="text-sm text-slate-600">
                        ${product.price.toLocaleString()} x {product.quantity}
                      </p>
                    </div>
                    <p className="font-bold text-green-700">
                      ${(product.price * product.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {selectedSession.status === 'pending' && (
                <button
                  onClick={() => {
                    processScannedData(selectedSession);
                    setSelectedSession(null);
                  }}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-lg transition-all shadow-lg"
                >
                  Procesar Venta
                </button>
              )}
              <button
                onClick={() => setSelectedSession(null)}
                className="flex-1 px-6 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition-all"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScanningView;