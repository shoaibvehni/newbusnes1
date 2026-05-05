import { NavLink } from 'react-router-dom';
import {
  HiOutlineHome, HiOutlineUsers, HiOutlineCalendar,
  HiOutlineCurrencyDollar, HiOutlineDocumentText, HiOutlineChartBar,
  HiOutlineUpload, HiOutlineCalculator, HiOutlineX,
} from 'react-icons/hi';

const navItems = [
  { path: '/', icon: HiOutlineHome, label: 'Dashboard', end: true },
  { path: '/clients', icon: HiOutlineUsers, label: 'Clients' },
  { path: '/bookings', icon: HiOutlineCalendar, label: 'Bookings' },
  { path: '/expenses', icon: HiOutlineCurrencyDollar, label: 'Expenses' },
  { path: '/commissions', icon: HiOutlineCalculator, label: 'Commissions' },
  { path: '/invoices', icon: HiOutlineDocumentText, label: 'Invoices' },
  { path: '/reports', icon: HiOutlineChartBar, label: 'Reports' },
  { path: '/upload', icon: HiOutlineUpload, label: 'Upload Data' },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={onClose} />
      )}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700
        transform transition-transform duration-200 ease-in-out
        ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
      `}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">ET</span>
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-900 dark:text-white">ExpenseTracker</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">Travel & Property</p>
            </div>
          </div>
          <button onClick={onClose} className="md:hidden text-gray-500 hover:text-gray-700">
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map(({ path, icon: Icon, label, end }) => (
            <NavLink
              key={path}
              to={path}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700/50'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
