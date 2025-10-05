import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Background from "../../ui/Background";
import Header from "../../ui/Header";
import Footer from "../../ui/Footer";
import WhiteButton from "../../ui/WhiteButton";

const Profile: React.FC = () => {
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState<'profile' | 'wallet' | 'transactions' | 'settings'>('profile');
  
  const [nickname, setNickname] = useState("Player123");
  const [balance, setBalance] = useState(1250.50);
  const [walletAddress] = useState("TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE");
  
  const [transactions] = useState([
    { id: 1, type: "deposit", amount: 100, date: "2024-01-15", status: "completed", description: "Пополнение через карту" },
    { id: 2, type: "withdraw", amount: 50, date: "2024-01-14", status: "completed", description: "Вывод на банковскую карту" },
    { id: 3, type: "deposit", amount: 200, date: "2024-01-12", status: "pending", description: "Пополнение через криптовалюту" },
    { id: 4, type: "withdraw", amount: 25, date: "2024-01-10", status: "completed", description: "Вывод на карту" },
  ]);
  
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [depositMethod, setDepositMethod] = useState("card");
  const [withdrawMethod, setWithdrawMethod] = useState("card");
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [depositDetails, setDepositDetails] = useState({
    cardNumber: "",
    expiryDate: "",
    cvv: "",
    cardholderName: "",
    walletAddress: "",
    bankAccount: "",
    swiftCode: "",
    bankName: "",
    recipientName: ""
  });
  
  const [withdrawDetails, setWithdrawDetails] = useState({
    cardNumber: "",
    expiryDate: "",
    cvv: "",
    cardholderName: "",
    walletAddress: "",
    bankAccount: "",
    swiftCode: "",
    bankName: "",
    recipientName: ""
  });
  
  const [newNickname, setNewNickname] = useState(nickname);
  const [selectedSkin, setSelectedSkin] = useState("default");
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    game: true
  });

  const validateDepositForm = () => {
    return depositAmount && parseFloat(depositAmount) > 0;
  };

  const validateWithdrawForm = () => {
    return withdrawAmount && parseFloat(withdrawAmount) > 0 && parseFloat(withdrawAmount) <= balance;
  };

  const handleDeposit = async () => {
    if (!validateDepositForm()) {
      alert('Пожалуйста, заполните все обязательные поля корректно');
      return;
    }
    
    setIsProcessing(true);
    // Имитация API запроса
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    setBalance(prev => prev + parseFloat(depositAmount));
    setDepositAmount("");
    setDepositDetails({
      cardNumber: "",
      expiryDate: "",
      cvv: "",
      cardholderName: "",
      walletAddress: "",
      bankAccount: "",
      swiftCode: "",
      bankName: "",
      recipientName: ""
    });
    setIsProcessing(false);
    alert('Пополнение успешно выполнено!');
  };

  const handleWithdraw = async () => {
    if (!validateWithdrawForm()) {
      alert('Пожалуйста, заполните все обязательные поля корректно');
      return;
    }
    
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    setBalance(prev => prev - parseFloat(withdrawAmount));
    setWithdrawAmount("");
    setWithdrawDetails({
      cardNumber: "",
      expiryDate: "",
      cvv: "",
      cardholderName: "",
      walletAddress: "",
      bankAccount: "",
      swiftCode: "",
      bankName: "",
      recipientName: ""
    });
    setIsProcessing(false);
    alert('Вывод средств успешно выполнен!');
  };

  const handleSaveProfile = () => {
    setNickname(newNickname);
  };

  const handleSaveSettings = () => {
    console.log('Settings saved:', { selectedSkin, notifications });
  };

  // Обработчики для деталей платежей
  const updateDepositDetails = useCallback((field: string, value: string) => {
    setDepositDetails(prev => ({ ...prev, [field]: value }));
  }, []);

  const updateWithdrawDetails = useCallback((field: string, value: string) => {
    setWithdrawDetails(prev => ({ ...prev, [field]: value }));
  }, []);


  const getTransactionTypeText = (type: string) => {
    switch (type) {
      case "deposit": return "Пополнение";
      case "withdraw": return "Вывод";
      default: return type;
    }
  };

  const getTransactionStatusText = (status: string) => {
    switch (status) {
      case "completed": return "Завершено";
      case "pending": return "В обработке";
      case "failed": return "Ошибка";
      default: return status;
    }
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "deposit": return "💰";
      case "withdraw": return "💸";
      default: return "📄";
    }
  };

  // Компонент вкладки
  const TabButton: React.FC<{ id: 'profile' | 'wallet' | 'transactions' | 'settings'; label: string; icon: React.ReactNode }> = ({ id, label, icon }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-4 py-3 rounded-lg font-montserrat text-sm transition-all duration-200 ${
        activeTab === id
          ? 'bg-red-600 text-white shadow-lg'
          : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-white'
      }`}
    >
      <span className="text-lg">{icon}</span>
      {label}
    </button>
  );

  const CardPaymentForm = ({ details, updateDetails }: { 
    details: typeof depositDetails; 
    updateDetails: (field: string, value: string) => void;
  }) => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Номер карты
        </label>
        <input
          key="cardNumber"
          type="text"
          value={details.cardNumber}
          onChange={(e) => updateDetails('cardNumber', e.target.value)}
          placeholder="1234 5678 9012 3456"
          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
        />
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Срок действия
          </label>
          <input
            key="expiryDate"
            type="text"
            value={details.expiryDate}
            onChange={(e) => updateDetails('expiryDate', e.target.value)}
            placeholder="MM/YY"
            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            CVV
          </label>
          <input
            key="cvv"
            type="text"
            value={details.cvv}
            onChange={(e) => updateDetails('cvv', e.target.value)}
            placeholder="123"
            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
          />
        </div>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Имя держателя карты
        </label>
        <input
          key="cardholderName"
          type="text"
          value={details.cardholderName}
          onChange={(e) => updateDetails('cardholderName', e.target.value)}
          placeholder="IVAN IVANOV"
          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
        />
      </div>
    </div>
  );

  const CryptoPaymentForm = ({ details, updateDetails, isDeposit }: { 
    details: typeof depositDetails; 
    updateDetails: (field: string, value: string) => void;
    isDeposit: boolean;
  }) => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          {isDeposit ? 'Адрес кошелька для пополнения' : 'Адрес кошелька для вывода'}
        </label>
        <input
          type="text"
          value={details.walletAddress}
          onChange={(e) => updateDetails('walletAddress', e.target.value)}
          placeholder="1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"
          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500 font-mono text-sm"
        />
        <p className="text-xs text-gray-400 mt-1">
          {isDeposit ? 'Введите адрес вашего кошелька для пополнения' : 'Введите адрес кошелька для вывода средств'}
        </p>
      </div>
    </div>
  );

  const BankPaymentForm = ({ details, updateDetails, isDeposit }: { 
    details: typeof depositDetails; 
    updateDetails: (field: string, value: string) => void;
    isDeposit: boolean;
  }) => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Название банка
        </label>
        <input
          type="text"
          value={details.bankName}
          onChange={(e) => updateDetails('bankName', e.target.value)}
          placeholder="Сбербанк России"
          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Номер счета
        </label>
        <input
          type="text"
          value={details.bankAccount}
          onChange={(e) => updateDetails('bankAccount', e.target.value)}
          placeholder="40817810100000000000"
          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500 font-mono"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          SWIFT/BIC код
        </label>
        <input
          type="text"
          value={details.swiftCode}
          onChange={(e) => updateDetails('swiftCode', e.target.value)}
          placeholder="SABRRUMM"
          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          {isDeposit ? 'Имя владельца счета' : 'Имя получателя'}
        </label>
        <input
          type="text"
          value={details.recipientName}
          onChange={(e) => updateDetails('recipientName', e.target.value)}
          placeholder="Иванов Иван Иванович"
          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
        />
      </div>
    </div>
  );

  return (
    <Background>
      <div className="w-full min-h-screen flex flex-col">
        <Header needLogo />
        <main className="flex-grow">
          <div className="w-full px-4 py-6">
            <div className="mx-auto max-w-6xl">
              <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-white font-bebas">Личный кабинет</h1>
                <WhiteButton onClick={() => navigate('/')}>
                  На главную
                </WhiteButton>
              </div>

              {/* Вкладки */}
              <div className="flex gap-2 mb-8 overflow-x-auto">
                <TabButton id="profile" label="Профиль" icon="👤" />
                <TabButton id="wallet" label="Кошелек" icon="💳" />
                <TabButton id="transactions" label="Транзакции" icon="📊" />
                <TabButton id="settings" label="Настройки" icon="⚙️" />
              </div>

              {/* Контент вкладок */}
              <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
                {activeTab === 'profile' && (
                  <div className="space-y-6">
                    <div className="text-center">
                      <h2 className="text-2xl font-bold text-white font-bebas mb-1">Профиль пользователя</h2>
                      <p className="text-gray-400 text-sm">Управляйте своими данными и настройками</p>
                    </div>
                    
                    <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                      <div className="flex flex-col items-center space-y-4">
                        <div className="relative group">
                          <div className="w-24 h-24 bg-gradient-to-br from-red-500/20 to-red-600/20 rounded-full flex items-center justify-center text-4xl border-4 border-red-500/30 shadow-2xl">
                            👤
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                          <button className="absolute -bottom-1 -right-1 bg-gradient-to-r from-red-500 to-red-600 text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg hover:shadow-red-500/25 transition-all duration-300 hover:scale-105">
                            ✏️ Изменить
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-2xl">
                          <div className="bg-gray-800/60 rounded-xl p-3 text-center border border-gray-700/50">
                            <div className="text-xl font-bold text-white font-bebas">{balance.toFixed(2)}</div>
                            <div className="text-xs text-gray-400">SOL Баланс</div>
                          </div>
                          <div className="bg-gray-800/60 rounded-xl p-3 text-center border border-gray-700/50">
                            <div className="text-xl font-bold text-white font-bebas">{transactions.length}</div>
                            <div className="text-xs text-gray-400">Транзакций</div>
                          </div>
                          <div className="bg-gray-800/60 rounded-xl p-3 text-center border border-gray-700/50">
                            <div className="text-xl font-bold text-white font-bebas">1</div>
                            <div className="text-xs text-gray-400">Игр сыграно</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Форма редактирования */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-2xl p-4 border border-gray-700/50 backdrop-blur-sm">
                        <h3 className="text-lg font-bold text-white font-bebas mb-4 flex items-center gap-2">
                          <span className="text-xl">👤</span>
                          Личные данные
                        </h3>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Никнейм
                            </label>
                            <div className="relative">
                              <input
                                type="text"
                                value={newNickname}
                                onChange={(e) => setNewNickname(e.target.value)}
                                className="w-full px-3 py-2 bg-gray-700/80 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:border-red-500/50 focus:ring-2 focus:ring-red-500/20 transition-all duration-300 placeholder-gray-400"
                                placeholder="Введите ваш никнейм"
                              />
                              <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-transparent rounded-lg pointer-events-none"></div>
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Email
                            </label>
                            <div className="relative">
                              <input
                                type="email"
                                value="player123@example.com"
                                readOnly
                                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/30 rounded-lg text-gray-400 cursor-not-allowed"
                                placeholder="email@example.com"
                              />
                              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                                🔒
                              </div>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">Email нельзя изменить</p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Правая колонка - Информация о кошельке */}
                      <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-2xl p-4 border border-gray-700/50 backdrop-blur-sm">
                        <h3 className="text-lg font-bold text-white font-bebas mb-4 flex items-center gap-2">
                          <span className="text-xl">💳</span>
                          Информация о кошельке
                        </h3>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Адрес кошелька
                            </label>
                            <div className="relative">
                              <div className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/30 rounded-lg text-white font-mono text-sm flex items-center justify-between">
                                <span>{walletAddress.slice(0, 8)}...{walletAddress.slice(-8)}</span>
                                <button className="text-red-400 hover:text-red-300 transition-colors">
                                  📋
                                </button>
                              </div>
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Статус верификации
                            </label>
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-2 px-3 py-2 bg-green-900/30 border border-green-500/30 rounded-lg">
                                <span className="text-green-400">✅</span>
                                <span className="text-green-300 text-sm font-medium">Верифицирован</span>
                              </div>
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Уровень безопасности
                            </label>
                            <div className="space-y-2">
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-400">Безопасность</span>
                                <span className="text-green-400">Высокий</span>
                              </div>
                              <div className="w-full bg-gray-700 rounded-full h-2">
                                <div className="bg-gradient-to-r from-green-500 to-green-400 h-2 rounded-full w-4/5"></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Кнопка сохранения */}
                    <div className="flex justify-center">
                      <button
                        onClick={handleSaveProfile}
                        className="group relative px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white font-bold rounded-xl shadow-lg hover:shadow-red-500/25 transition-all duration-300 hover:scale-105 min-w-[180px]"
                      >
                        <span className="relative z-10 flex items-center justify-center gap-2">
                          <span>💾</span>
                          Сохранить изменения
                        </span>
                        <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-red-700 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'wallet' && (
                  <div className="space-y-8">
                    <div className="text-center">
                      <h2 className="text-3xl font-bold text-white font-bebas mb-2">Операции с кошельком</h2>
                      <p className="text-gray-400">Пополняйте баланс и выводите средства</p>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Пополнение */}
                      <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                          <span className="text-2xl">💰</span>
                          Пополнить баланс
                        </h3>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Способ пополнения
                            </label>
                            <select
                              value={depositMethod}
                              onChange={(e) => setDepositMethod(e.target.value)}
                              className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
                            >
                              <option value="card">💳 Банковская карта</option>
                              <option value="crypto">₿ Криптовалюта</option>
                              <option value="bank">🏦 Банковский перевод</option>
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Сумма (SOL)
                            </label>
                            <input
                              type="number"
                              value={depositAmount}
                              onChange={(e) => setDepositAmount(e.target.value)}
                              placeholder="Введите сумму"
                              min="0.01"
                              step="0.01"
                              className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
                            />
                          </div>

                          {/* Формы для различных способов оплаты */}
                          {depositMethod === 'card' && (
                            <CardPaymentForm 
                              details={depositDetails} 
                              updateDetails={updateDepositDetails}
                            />
                          )}
                          
                          {depositMethod === 'crypto' && (
                            <CryptoPaymentForm 
                              details={depositDetails} 
                              updateDetails={updateDepositDetails}
                              isDeposit={true}
                            />
                          )}
                          
                          {depositMethod === 'bank' && (
                            <BankPaymentForm 
                              details={depositDetails} 
                              updateDetails={updateDepositDetails}
                              isDeposit={true}
                            />
                          )}
                          
                          <div className="pt-4 border-t border-gray-600">
                            <div className="flex justify-between text-sm text-gray-300 mb-2">
                              <span>Комиссия:</span>
                              <span>0.5%</span>
                            </div>
                            <div className="flex justify-between text-sm text-gray-300 mb-4">
                              <span>К зачислению:</span>
                              <span className="text-green-400 font-bold">
                                {depositAmount ? (parseFloat(depositAmount) * 0.995).toFixed(2) : '0.00'} SOL
                              </span>
                            </div>
                          </div>
                          
                          <button
                            onClick={handleDeposit}
                            disabled={!validateDepositForm() || isProcessing}
                            className={`w-full flex items-center justify-center rounded-[10px] font-montserrat cursor-pointer text-white hover:text-black transition-colors duration-200 min-h-[36px] ${
                              !validateDepositForm() || isProcessing
                                ? 'bg-gray-600 cursor-not-allowed'
                                : 'bg-gradient-to-r from-red-500 to-red-600'
                            }`}
                          >
                            <span className="text-center font-bold text-xs">
                              {isProcessing ? 'Обработка платежа...' : 'Пополнить баланс'}
                            </span>
                          </button>
                        </div>
                      </div>
                      
                      {/* Вывод */}
                      <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                          <span className="text-2xl">💸</span>
                          Вывести средства
                        </h3>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Способ вывода
                            </label>
                            <select
                              value={withdrawMethod}
                              onChange={(e) => setWithdrawMethod(e.target.value)}
                              className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
                            >
                              <option value="card">💳 Банковская карта</option>
                              <option value="crypto">₿ Криптовалюта</option>
                              <option value="bank">🏦 Банковский перевод</option>
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Сумма (SOL)
                            </label>
                            <input
                              type="number"
                              value={withdrawAmount}
                              onChange={(e) => setWithdrawAmount(e.target.value)}
                              placeholder="Введите сумму"
                              min="0.01"
                              step="0.01"
                              max={balance}
                              className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500"
                            />
                            <p className="text-xs text-gray-400 mt-1">
                              Доступно: {balance.toFixed(2)} SOL
                            </p>
                          </div>

                          {/* Формы для различных способов вывода */}
                          {withdrawMethod === 'card' && (
                            <CardPaymentForm 
                              details={withdrawDetails} 
                              updateDetails={updateWithdrawDetails}
                            />
                          )}
                          
                          {withdrawMethod === 'crypto' && (
                            <CryptoPaymentForm 
                              details={withdrawDetails} 
                              updateDetails={updateWithdrawDetails}
                              isDeposit={false}
                            />
                          )}
                          
                          {withdrawMethod === 'bank' && (
                            <BankPaymentForm 
                              details={withdrawDetails} 
                              updateDetails={updateWithdrawDetails}
                              isDeposit={false}
                            />
                          )}
                          
                          <div className="pt-4 border-t border-gray-600">
                            <div className="flex justify-between text-sm text-gray-300 mb-2">
                              <span>Комиссия:</span>
                              <span>1.0%</span>
                            </div>
                            <div className="flex justify-between text-sm text-gray-300 mb-4">
                              <span>К получению:</span>
                              <span className="text-green-400 font-bold">
                                {withdrawAmount ? (parseFloat(withdrawAmount) * 0.99).toFixed(2) : '0.00'} SOL
                              </span>
                            </div>
                          </div>
                          
                          <button
                            onClick={handleWithdraw}
                            disabled={!validateWithdrawForm() || isProcessing}
                            className={`w-full flex items-center justify-center rounded-[10px] font-montserrat cursor-pointer text-white hover:text-black transition-colors duration-200 min-h-[36px] ${
                              !validateWithdrawForm() || isProcessing
                                ? 'bg-gray-600 cursor-not-allowed'
                                : 'bg-gradient-to-r from-red-500 to-red-600'
                            }`}
                          >
                            <span className="text-center font-bold text-xs">
                              {isProcessing ? 'Обработка вывода...' : 'Вывести средства'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'transactions' && (
                  <div className="space-y-8">
                    <div className="text-center">
                      <h2 className="text-3xl font-bold text-white font-bebas mb-2">История транзакций</h2>
                      <p className="text-gray-400">Все ваши финансовые операции</p>
                    </div>
                    
                    <div className="space-y-4">
                      {transactions.map((transaction) => (
                        <div key={transaction.id} className="bg-gradient-to-r from-gray-800/60 to-gray-900/60 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm hover:border-gray-600/50 transition-all duration-300">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-gradient-to-br from-gray-700/80 to-gray-800/80 rounded-xl flex items-center justify-center text-2xl border border-gray-600/30">
                                {getTransactionIcon(transaction.type)}
                              </div>
                              <div>
                                <div className="text-white font-semibold text-lg">
                                  {getTransactionTypeText(transaction.type)}
                                </div>
                                <div className="text-gray-400 text-sm">
                                  {transaction.description}
                                </div>
                                <div className="text-gray-500 text-xs mt-1">
                                  {new Date(transaction.date).toLocaleDateString('ru-RU')}
                                </div>
                              </div>
                            </div>
                            
                             <div className="text-right">
                               <div className={`text-xl font-bold ${
                                 transaction.type === 'deposit'
                                   ? 'text-green-400' 
                                   : 'text-red-400'
                               }`}>
                                 {transaction.type === 'deposit' ? '+' : '-'}
                                 {transaction.amount} SOL
                               </div>
                              <div className="mt-2">
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                  transaction.status === 'completed' 
                                    ? 'bg-green-900/50 text-green-300 border border-green-500/30' 
                                    : transaction.status === 'pending'
                                    ? 'bg-yellow-900/50 text-yellow-300 border border-yellow-500/30'
                                    : 'bg-red-900/50 text-red-300 border border-red-500/30'
                                }`}>
                                  {getTransactionStatusText(transaction.status)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'settings' && (
                  <div className="space-y-8">
                    <div className="text-center">
                      <h2 className="text-3xl font-bold text-white font-bebas mb-2">Настройки</h2>
                      <p className="text-gray-400">Персонализируйте свой игровой опыт</p>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Игровые настройки */}
                      <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h3 className="text-xl font-bold text-white font-bebas mb-6 flex items-center gap-2">
                          <span className="text-2xl">🎮</span>
                          Игровые настройки
                        </h3>
                        <div className="space-y-6">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-4">
                              Скин персонажа
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                              {['default', 'red', 'blue', 'green'].map((skin) => (
                                <button
                                  key={skin}
                                  onClick={() => setSelectedSkin(skin)}
                                  className={`relative p-4 rounded-xl border-2 transition-all duration-300 hover:scale-105 ${
                                    selectedSkin === skin 
                                      ? 'border-red-500 bg-red-500/20 shadow-lg shadow-red-500/25' 
                                      : 'border-gray-600 bg-gray-700/50 hover:border-gray-500'
                                  }`}
                                >
                                  <div className={`w-full h-16 rounded-lg ${
                                    skin === 'default' ? 'bg-gradient-to-br from-gray-400 to-gray-500' :
                                    skin === 'red' ? 'bg-gradient-to-br from-red-500 to-red-600' :
                                    skin === 'blue' ? 'bg-gradient-to-br from-blue-500 to-blue-600' : 
                                    'bg-gradient-to-br from-green-500 to-green-600'
                                  }`} />
                                  <div className="text-center mt-2">
                                    <span className="text-xs text-gray-300 capitalize">{skin}</span>
                                  </div>
                                  {selectedSkin === skin && (
                                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                      <span className="text-white text-xs">✓</span>
                                    </div>
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Уведомления */}
                      <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h3 className="text-xl font-bold text-white font-bebas mb-6 flex items-center gap-2">
                          <span className="text-2xl">🔔</span>
                          Уведомления
                        </h3>
                        <div className="space-y-6">
                          {Object.entries(notifications).map(([key, value]) => (
                            <div key={key} className="flex items-center justify-between p-4 bg-gray-700/30 rounded-xl border border-gray-600/30">
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">
                                  {key === 'email' ? '📧' : key === 'push' ? '📱' : '🎮'}
                                </span>
                                <span className="text-gray-300 font-medium">
                                  {key === 'email' ? 'Email уведомления' :
                                   key === 'push' ? 'Push уведомления' : 'Игровые уведомления'}
                                </span>
                              </div>
                              <button
                                onClick={() => setNotifications(prev => ({ ...prev, [key]: !value }))}
                                className={`relative w-14 h-7 rounded-full transition-all duration-300 ${
                                  value ? 'bg-gradient-to-r from-red-500 to-red-600' : 'bg-gray-600'
                                }`}
                              >
                                <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full transition-transform duration-300 shadow-lg ${
                                  value ? 'translate-x-7' : 'translate-x-0.5'
                                }`} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex justify-center">
                      <button
                        onClick={handleSaveSettings}
                        className="group relative px-8 py-4 bg-gradient-to-r from-red-500 to-red-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-red-500/25 transition-all duration-300 hover:scale-105 min-w-[200px]"
                      >
                        <span className="relative z-10 flex items-center justify-center gap-2">
                          <span>⚙️</span>
                          Сохранить настройки
                        </span>
                        <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-red-700 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
        <Footer noUsers />
      </div>
    </Background>
  );
};

export default Profile;
