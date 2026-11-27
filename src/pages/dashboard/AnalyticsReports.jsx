import { useState, useEffect } from 'react';
import {
  FileDown,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  Wallet,
  Wheat,
  Egg,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import api from '../../api/axios';
import { useFarm } from '../../context/FarmContext';

const REPORT_TYPES = [
  { id: 'batch_performance', label: 'Batch Performance & Mortality Report' },
  { id: 'sales', label: 'Sales & Customer Receivables Report' },
  { id: 'expenses', label: 'Farm Expense Ledger Report' },
];

const PIE_COLORS = ['#198754', '#0F5132', '#F59E0B', '#3B82F6', '#EF4444', '#8B5CF6'];

export default function AnalyticsReports() {
  const { activeFarm } = useFarm();
  const [range, setRange] = useState('30d');
  const [dashboardData, setDashboardData] = useState(null);
  const [financeSummary, setFinanceSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState('');

  const fetchAnalytics = async () => {
    if (!activeFarm?._id) return;
    setLoading(true);
    setError('');
    try {
      const [dashRes, summaryRes] = await Promise.allSettled([
        api.get(`/finance/dashboard?range=${range}`),
        api.get('/finance/summary'),
      ]);

      if (dashRes.status === 'fulfilled') {
        setDashboardData(dashRes.value.data);
      } else {
        setError(dashRes.reason?.response?.data?.message || 'Unable to load farm analytics.');
      }

      if (summaryRes.status === 'fulfilled') {
        setFinanceSummary(summaryRes.value.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [activeFarm?._id, range]);

  const handleDownload = async (type, format) => {
    setDownloading(`${type}_${format}`);
    try {
      const response = await api.get(`/reports/export?type=${type}&format=${format}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `poultrypro_${type}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert(err.response?.data?.message || `Failed to export ${format.toUpperCase()} report.`);
    } finally {
      setDownloading('');
    }
  };

  const kpis = dashboardData?.kpis || {};
  const charts = dashboardData?.charts || {};

  // Build Revenue vs Expenses comparison chart data
  const financialComparisonData = [
    {
      name: 'Period Totals (₦)',
      Revenue: kpis.totalRevenue || 0,
      Collected: kpis.collectedRevenue || 0,
      Expenses: kpis.totalExpenses || 0,
    },
  ];

  // Build Expense Category Breakdown Pie Chart data
  const expenseCategoryData = financeSummary?.expensesByCategory
    ? Object.entries(financeSummary.expensesByCategory).map(([name, value]) => ({
        name,
        value,
      }))
    : [];

  return (
    <div className="space-y-6">
      {/* Page Header & Range Filter */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark">Analytics & Exportable Reports</h1>
          <p className="text-sm text-gray-500">
            Visual performance analytics for <strong>{activeFarm?.name}</strong> and downloadable PDF, Excel, or CSV statements.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 focus:border-brand-primary focus:outline-none"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>

          <button
            type="button"
            onClick={fetchAnalytics}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            title="Refresh Analytics"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary KPI Strip */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-white p-5 shadow-sm" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
              <span>Period Revenue</span>
              <Wallet className="h-4 w-4 text-brand-primary" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-gray-900">
              ₦{(kpis.totalRevenue || 0).toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-gray-500">
              Collected: ₦{(kpis.collectedRevenue || 0).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
              <span>Net Profit / Margin</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p
              className={`mt-2 text-2xl font-extrabold ${
                (kpis.netProfit || 0) >= 0 ? 'text-brand-dark' : 'text-red-600'
              }`}
            >
              ₦{(kpis.netProfit || 0).toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-gray-500">
              Expenses: ₦{(kpis.totalExpenses || 0).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
              <span>Feed Consumed ({range})</span>
              <Wheat className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-gray-900">
              {(kpis.periodFeedUsedKg || 0).toLocaleString()} kg
            </p>
            <p className="mt-1 text-[11px] text-gray-500">
              In stock: {(kpis.totalFeedStockKg || 0).toLocaleString()} kg
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
              <span>Flock Mortality Rate</span>
              <Egg className="h-4 w-4 text-red-500" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-gray-900">
              {kpis.mortalityRatePct || 0}%
            </p>
            <p className="mt-1 text-[11px] text-gray-500">
              {(kpis.periodMortality || 0).toLocaleString()} birds in {range}
            </p>
          </div>
        </div>
      )}

      {/* Graphical Charts Grid (Row 1: Financials & Expense Categories) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-brand-dark">Revenue vs. Cash Collected vs. Expenses (₦)</h3>
          <p className="text-xs text-gray-400">Financial performance over the selected {range} window</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialComparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => `₦${Number(val).toLocaleString()}`} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Revenue" fill="#198754" radius={[6, 6, 0, 0]} name="Gross Revenue" />
                <Bar dataKey="Collected" fill="#3B82F6" radius={[6, 6, 0, 0]} name="Cash Collected" />
                <Bar dataKey="Expenses" fill="#EF4444" radius={[6, 6, 0, 0]} name="Total Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-brand-dark">Expense Distribution by Category</h3>
          <p className="text-xs text-gray-400">Share of spend across feed, chicks, medication & labour</p>
          <div className="mt-4 h-64">
            {expenseCategoryData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-gray-400">
                No categorized expenses recorded yet (or requires Starter+ plan).
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseCategoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {expenseCategoryData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => `₦${Number(val).toLocaleString()}`} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Graphical Charts Grid (Row 2: Feed Trend & Egg Production) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-brand-dark">Daily Feed Consumption Trend (kg)</h3>
          <div className="mt-4 h-64">
            {(charts.feedTrend || []).length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-gray-400">
                No feeding logs recorded in this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.feedTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="totalFeedKg"
                    stroke="#198754"
                    fill="#EAF7EF"
                    strokeWidth={2}
                    name="Feed Used (kg)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-brand-dark">Daily Egg Production (Good vs. Cracked)</h3>
          <div className="mt-4 h-64">
            {(charts.eggTrend || []).length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-gray-400">
                No egg production logs recorded in this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.eggTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="goodEggs" fill="#198754" radius={[4, 4, 0, 0]} name="Good Eggs" />
                  <Bar dataKey="crackedEggs" fill="#F59E0B" radius={[4, 4, 0, 0]} name="Cracked Eggs" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Exportable Reports Section */}
      <div>
        <h2 className="mb-3 text-base font-extrabold text-brand-dark">Download Formatted Statements</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {REPORT_TYPES.map((rep) => (
            <div key={rep.id} className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-brand-dark">{rep.label}</h3>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  onClick={() => handleDownload(rep.id, 'pdf')}
                  disabled={Boolean(downloading)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {downloading === `${rep.id}_pdf` ? 'Exporting...' : 'PDF'}
                </button>
                <button
                  onClick={() => handleDownload(rep.id, 'xlsx')}
                  disabled={Boolean(downloading)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3 py-2 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  {downloading === `${rep.id}_xlsx` ? 'Exporting...' : 'Excel'}
                </button>
                <button
                  onClick={() => handleDownload(rep.id, 'csv')}
                  disabled={Boolean(downloading)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gray-800 px-3 py-2 text-xs font-bold text-white hover:bg-gray-900 disabled:opacity-60"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  {downloading === `${rep.id}_csv` ? 'Exporting...' : 'CSV'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
