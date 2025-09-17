import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ArrowLeft, BarChart3, TrendingUp, TrendingDown, Users, MapPin, Calendar, FileText } from 'lucide-react';
import { BottomMenu } from './BottomMenu';

interface CustomerInsightPageProps {
  walletAddress: string;
  accessToken: string;
  customerData?: any;
  onBack: () => void;
  onNavigate?: (page: string) => void;
}

export function CustomerInsightPage({ walletAddress, accessToken, customerData, onBack, onNavigate }: CustomerInsightPageProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('month');
  const [showFullReport, setShowFullReport] = useState(false);

  const formatPrice = (price: number) => {
    return '$' + new Intl.NumberFormat('en-US').format(price);
  };

  const getTotalCartItems = () => {
    return customerData?.cart?.reduce((total: number, item: any) => total + item.quantity, 0) || 0;
  };

  // Mock data for demonstration
  const monthlySpending = {
    total: 485000,
    categories: [
      { name: 'Food & Dining', amount: 280000, percentage: 58, color: 'from-purple-500 to-purple-600' },
      { name: 'Shopping', amount: 125000, percentage: 26, color: 'from-cyan-500 to-cyan-600' },
      { name: 'Entertainment', amount: 50000, percentage: 10, color: 'from-green-500 to-green-600' },
      { name: 'Transportation', amount: 30000, percentage: 6, color: 'from-orange-500 to-orange-600' }
    ],
    comparison: {
      vsLastMonth: +12,
      vsAverage: -5
    }
  };

  const regionComparison = {
    mySpending: 485000,
    regionAverage: 520000,
    ageGroupAverage: 465000,
    percentile: 68
  };

  const trends = [
    { month: 'Aug', amount: 420000 },
    { month: 'Sep', amount: 385000 },
    { month: 'Oct', amount: 445000 },
    { month: 'Nov', amount: 485000 }
  ];

  const insights = [
    {
      icon: TrendingUp,
      title: 'Increased Dining Out',
      description: 'You spent 15% more on restaurants this month',
      type: 'trend',
      color: 'text-blue-600'
    },
    {
      icon: TrendingDown,
      title: 'Reduced Shopping',
      description: 'Shopping expenses decreased by 20% compared to last month',
      type: 'saving',
      color: 'text-green-600'
    },
    {
      icon: Users,
      title: 'Social Spending',
      description: '60% of dining expenses were group orders',
      type: 'social',
      color: 'text-purple-600'
    }
  ];

  const nationalTrends = {
    popularCategories: [
      { name: 'Delivery Food', growth: '+25%' },
      { name: 'Coffee Shops', growth: '+18%' },
      { name: 'Convenience Stores', growth: '+12%' }
    ],
    regionalTrends: [
      { region: 'Gangnam', avgSpending: 580000 },
      { region: 'Hongdae', avgSpending: 420000 },
      { region: 'Itaewon', avgSpending: 650000 }
    ]
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50 pb-20">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border-b border-purple-200/30 sticky top-0 z-10 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="p-2 hover:bg-purple-50"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Spending Insights</h1>
                <p className="text-sm text-purple-600">Financial analytics</p>
              </div>
            </div>
            <Button
              onClick={() => setShowFullReport(!showFullReport)}
              variant="outline"
              size="sm"
              className="border-purple-200 text-purple-600 hover:bg-purple-50"
            >
              <FileText className="w-4 h-4 mr-2" />
              {showFullReport ? 'Hide' : 'Full'} Report
            </Button>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Period Selection */}
        <div className="flex space-x-2 bg-white/50 p-1 rounded-xl border border-purple-100">
          {(['week', 'month', 'year'] as const).map((period) => (
            <Button
              key={period}
              variant={selectedPeriod === period ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setSelectedPeriod(period)}
              className={`flex-1 capitalize ${
                selectedPeriod === period 
                  ? 'bg-gradient-to-r from-purple-500 to-cyan-500 text-white' 
                  : 'text-purple-600 hover:bg-purple-50'
              }`}
            >
              {period}
            </Button>
          ))}
        </div>

        {/* Monthly Summary */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-gray-900">
              <span>This Month's Spending</span>
              <div className="text-right">
                <p className="text-2xl font-bold text-purple-600">{formatPrice(monthlySpending.total)}</p>
                <div className="flex items-center space-x-1 text-sm">
                  {monthlySpending.comparison.vsLastMonth > 0 ? (
                    <TrendingUp className="w-4 h-4 text-red-500" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-green-500" />
                  )}
                  <span className={monthlySpending.comparison.vsLastMonth > 0 ? 'text-red-600' : 'text-green-600'}>
                    {Math.abs(monthlySpending.comparison.vsLastMonth)}% vs last month
                  </span>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
        </Card>

        {/* Category Breakdown */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader>
            <CardTitle className="text-gray-900">Spending by Category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {monthlySpending.categories.map((category, index) => (
              <div key={index} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">{category.name}</span>
                  <div className="text-right">
                    <span className="font-semibold text-gray-900">{formatPrice(category.amount)}</span>
                    <span className="text-sm text-purple-600 ml-2">{category.percentage}%</span>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`bg-gradient-to-r ${category.color} h-2 rounded-full transition-all duration-300`}
                    style={{ width: `${category.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Regional Comparison */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-gray-900">
              <MapPin className="w-5 h-5 text-purple-600" />
              <span>Regional Comparison</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-gradient-to-r from-purple-50 to-cyan-50 rounded-xl">
                <p className="text-sm text-purple-600 mb-1">Your Spending</p>
                <p className="text-xl font-bold text-gray-900">{formatPrice(regionComparison.mySpending)}</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-600 mb-1">Region Average</p>
                <p className="text-xl font-bold text-gray-700">{formatPrice(regionComparison.regionAverage)}</p>
              </div>
            </div>
            
            <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200">
              <div className="flex items-center space-x-2 mb-2">
                <Users className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-800">You're in the {regionComparison.percentile}th percentile</span>
              </div>
              <p className="text-sm text-green-700">
                You spend {formatPrice(regionComparison.regionAverage - regionComparison.mySpending)} less than average
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Spending Trends */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-gray-900">
              <BarChart3 className="w-5 h-5 text-purple-600" />
              <span>Spending Trend</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {trends.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center">
                      <span className="text-xs font-medium text-white">{item.month}</span>
                    </div>
                    <span className="font-medium text-gray-900">{formatPrice(item.amount)}</span>
                  </div>
                  <div className="w-32 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-purple-500 to-cyan-500 h-2 rounded-full"
                      style={{ width: `${(item.amount / Math.max(...trends.map(t => t.amount))) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Insights */}
        <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
          <CardHeader>
            <CardTitle className="text-gray-900">Personal Insights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {insights.map((insight, index) => {
              const IconComponent = insight.icon;
              return (
                <div key={index} className="flex items-start space-x-3 p-3 bg-white/50 rounded-xl border border-purple-100/30">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-r ${
                    insight.type === 'trend' ? 'from-blue-100 to-blue-200' :
                    insight.type === 'saving' ? 'from-green-100 to-green-200' :
                    'from-purple-100 to-purple-200'
                  }`}>
                    <IconComponent className={`w-5 h-5 ${insight.color}`} />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{insight.title}</h4>
                    <p className="text-sm text-purple-600">{insight.description}</p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* National Trends */}
        {showFullReport && (
          <div className="space-y-4">
            <Card className="border-0 bg-white/70 backdrop-blur-sm shadow-lg rounded-2xl border border-purple-100/50">
              <CardHeader>
                <CardTitle className="text-gray-900">National Trends</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Popular Categories This Month</h4>
                  <div className="space-y-2">
                    {nationalTrends.popularCategories.map((category, index) => (
                      <div key={index} className="flex justify-between items-center p-3 bg-gradient-to-r from-purple-50 to-cyan-50 rounded-lg">
                        <span className="text-gray-700">{category.name}</span>
                        <span className="font-medium text-green-600">{category.growth}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Regional Spending Averages</h4>
                  <div className="space-y-2">
                    {nationalTrends.regionalTrends.map((region, index) => (
                      <div key={index} className="flex justify-between items-center p-3 bg-white/50 rounded-lg border border-purple-100/30">
                        <span className="text-gray-700">{region.region}</span>
                        <span className="font-medium text-purple-600">{formatPrice(region.avgSpending)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-gradient-to-r from-purple-50 to-cyan-50 shadow-lg rounded-2xl border border-purple-200">
              <CardContent className="p-6 text-center">
                <Calendar className="w-12 h-12 text-purple-600 mx-auto mb-4" />
                <h3 className="font-semibold text-purple-800 mb-2">Monthly Report</h3>
                <p className="text-sm text-purple-700 mb-4">
                  Get detailed analysis delivered monthly
                </p>
                <Button className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white">
                  Subscribe to Reports
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Bottom Menu */}
        <BottomMenu 
          currentPage="customer-insight"
          onNavigate={(page: string) => {
            if (page === 'customer-payment') {
              onBack();
            } else if (onNavigate) {
              onNavigate(page);
            }
          }}
          cartItemCount={getTotalCartItems()}
        />
      </div>
    </div>
  );
}