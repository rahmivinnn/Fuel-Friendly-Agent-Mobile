import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { ChevronLeftIcon, WalletIcon, TrendingUpIcon, TrendingDownIcon, CreditCardIcon, BanknoteIcon } from "lucide-react";
import { BottomNavigation } from "@/components/BottomNavigation";

interface Transaction {
  id: string;
  type: 'earning' | 'withdrawal' | 'bonus';
  amount: number;
  currency: string;
  description: string;
  date: string;
  status: 'completed' | 'pending';
}

interface WalletStats {
  totalBalance: number;
  todayEarnings: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  completedOrders: number;
  pendingAmount: number;
}

export const AgentWallet = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode } = useTheme();
  const [selectedTab, setSelectedTab] = useState<'overview' | 'transactions'>('overview');

  const walletStats: WalletStats = {
    totalBalance: 2284000,
    todayEarnings: 350000,
    weeklyEarnings: 1850000,
    monthlyEarnings: 7240000,
    completedOrders: 127,
    pendingAmount: 450000
  };

  const recentTransactions: Transaction[] = [
    {
      id: "TXN-001",
      type: "earning",
      amount: 350000,
      currency: "IDR",
      description: "Order #ORD-002 - Regular 25L",
      date: "1 hour ago",
      status: "completed"
    },
    {
      id: "TXN-002",
      type: "earning",
      amount: 450000,
      currency: "IDR",
      description: "Order #ORD-001 - Premium 30L",
      date: "2 hours ago",
      status: "pending"
    },
    {
      id: "TXN-003",
      type: "bonus",
      amount: 50000,
      currency: "IDR",
      description: "Weekly performance bonus",
      date: "1 day ago",
      status: "completed"
    },
    {
      id: "TXN-004",
      type: "withdrawal",
      amount: 1000000,
      currency: "IDR",
      description: "Bank transfer to BCA ***1234",
      date: "2 days ago",
      status: "completed"
    },
    {
      id: "TXN-005",
      type: "earning",
      amount: 520000,
      currency: "IDR",
      description: "Order #ORD-003 - Diesel 40L",
      date: "3 days ago",
      status: "completed"
    }
  ];

  const formatCurrency = (amount: number, currency: string = "IDR") => {
    if (currency === "IDR") {
      return `Rp ${amount.toLocaleString('id-ID')}`;
    }
    return `${currency} ${amount.toLocaleString()}`;
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'earning': return <TrendingUpIcon className="w-5 h-5 text-green-500" />;
      case 'withdrawal': return <TrendingDownIcon className="w-5 h-5 text-red-500" />;
      case 'bonus': return <BanknoteIcon className="w-5 h-5 text-blue-500" />;
      default: return <WalletIcon className="w-5 h-5 text-gray-500" />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'earning': return 'text-green-600';
      case 'withdrawal': return 'text-red-600';
      case 'bonus': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} transition-colors duration-200`}>
      {/* Header */}
      <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} p-4 shadow-sm border-b transition-colors duration-200`}>
        <div className="flex items-center gap-3">
          <button onClick={() => setLocation('/agent-waiting')}>
            <ChevronLeftIcon className={`w-6 h-6 ${isDarkMode ? 'text-white' : 'text-gray-700'}`} />
          </button>
          <h1 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            My Wallet
          </h1>
        </div>
      </div>

      {/* Balance Card */}
      <div className="p-4">
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white mb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-green-100 text-sm">Total Balance</p>
              <p className="text-3xl font-bold">{formatCurrency(walletStats.totalBalance)}</p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <WalletIcon className="w-6 h-6" />
            </div>
          </div>
          <div className="flex gap-4">
            <Button 
              onClick={() => {/* Handle withdraw */}}
              className="flex-1 bg-white/20 hover:bg-white/30 text-white border-0 py-2"
            >
              Withdraw
            </Button>
            <Button 
              onClick={() => {/* Handle payment methods */}}
              className="flex-1 bg-white/20 hover:bg-white/30 text-white border-0 py-2"
            >
              <CreditCardIcon className="w-4 h-4 mr-2" />
              Cards
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-1 flex mb-4 transition-colors duration-200`}>
          <button
            onClick={() => setSelectedTab('overview')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              selectedTab === 'overview'
                ? 'bg-green-500 text-white'
                : `${isDarkMode ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setSelectedTab('transactions')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              selectedTab === 'transactions'
                ? 'bg-green-500 text-white'
                : `${isDarkMode ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`
            }`}
          >
            Transactions
          </button>
        </div>
      </div>

      {selectedTab === 'overview' ? (
        /* Overview Content */
        <div className="px-4 pb-20">
          {/* Earnings Stats */}
          <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm mb-4 transition-colors duration-200`}>
            <h3 className={`font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Earnings Overview
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {formatCurrency(walletStats.todayEarnings)}
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Today</p>
              </div>
              <div className="text-center">
                <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {formatCurrency(walletStats.weeklyEarnings)}
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>This Week</p>
              </div>
              <div className="text-center">
                <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {formatCurrency(walletStats.monthlyEarnings)}
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>This Month</p>
              </div>
              <div className="text-center">
                <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {walletStats.completedOrders}
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Orders</p>
              </div>
            </div>
          </div>

          {/* Pending Amount */}
          <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm mb-4 transition-colors duration-200`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Pending Amount
                </h3>
                <p className={`text-xl font-bold text-orange-600`}>
                  {formatCurrency(walletStats.pendingAmount)}
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Will be available after completion
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <TrendingUpIcon className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm transition-colors duration-200`}>
            <h3 className={`font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <Button className="bg-blue-500 hover:bg-blue-600 text-white py-3">
                View Bank Details
              </Button>
              <Button className="bg-purple-500 hover:bg-purple-600 text-white py-3">
                Transaction History
              </Button>
              <Button className="bg-green-500 hover:bg-green-600 text-white py-3">
                Withdraw Funds
              </Button>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white py-3">
                Earnings Report
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* Transactions Content */
        <div className="px-4 pb-20">
          <div className="space-y-3">
            {recentTransactions.map((transaction) => (
              <div key={transaction.id} className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm transition-colors duration-200`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      {getTransactionIcon(transaction.type)}
                    </div>
                    <div>
                      <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                        {transaction.description}
                      </p>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        {transaction.date}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${getTransactionColor(transaction.type)}`}>
                      {transaction.type === 'withdrawal' ? '-' : '+'}
                      {formatCurrency(transaction.amount, transaction.currency)}
                    </p>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${
                      transaction.status === 'completed' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {transaction.status}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <BottomNavigation activeTab="wallet" />
    </div>
  );
};