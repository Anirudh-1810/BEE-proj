import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Edit3,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/formatters';
import Spinner from '../components/Spinner';
import EmployeeModal from '../components/EmployeeModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

const statusBadgeClasses = {
  Paid: 'bg-emerald-100 text-emerald-700',
  Pending: 'bg-amber-100 text-amber-800',
  Overdue: 'bg-rose-100 text-rose-700',
};

const getDueHighlight = (dueDate, paymentStatus) => {
  if (!dueDate || paymentStatus === 'Paid') {
    return { textClass: 'text-slate-600', label: '' };
  }
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dueDate);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0 || paymentStatus === 'Overdue') {
    return { textClass: 'font-semibold text-rose-600', label: 'Overdue' };
  }
  if (diffDays <= 5) {
    return {
      textClass: 'font-semibold text-amber-700',
      label: diffDays === 0 ? 'Due today' : `Due in ${diffDays}d`,
    };
  }
  return { textClass: 'text-slate-600', label: '' };
};

const EmployeesPage = () => {
  const toast = useToast();

  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState({
    totalEmployees: 0,
    totalMonthlyPayroll: 0,
    salariesDueCount: 0,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payingId, setPayingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;

      const { data } = await api.get('/employees', { params });
      setEmployees(data.employees || []);
      setSummary(
        data.summary || {
          totalEmployees: 0,
          totalMonthlyPayroll: 0,
          salariesDueCount: 0,
        }
      );
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load employees');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleMarkPaid = async (employee) => {
    if (payingId === employee._id) return;
    setPayingId(employee._id);
    try {
      await api.put(`/employees/${employee._id}`, {
        paymentStatus: 'Paid',
        advanceDueDate: true,
      });
      toast.success(
        `Marked ${employee.fullName} as Paid and advanced due date by 1 month`
      );
      fetchEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update payroll status'));
    } finally {
      setPayingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/employees/${deleteTarget._id}`);
      toast.success(`Removed ${deleteTarget.fullName}`);
      setDeleteTarget(null);
      fetchEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete employee'));
    } finally {
      setDeleting(false);
    }
  };

  const openAddModal = () => {
    setEditingEmployee(null);
    setModalOpen(true);
  };

  const openEditModal = (employee) => {
    setEditingEmployee(employee);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employees & Payroll</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage warehouse staff profiles, monthly salaries, and payout schedules
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Employee
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Total Employees</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {summary.totalEmployees.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">Active payroll records</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Total Monthly Payroll</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalMonthlyPayroll)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Combined monthly salary obligation</p>
        </div>

        <div
          className={`rounded-2xl border bg-white p-5 shadow-sm ${
            summary.salariesDueCount > 0 ? 'border-rose-200' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Upcoming / Overdue Salaries
            </p>
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                summary.salariesDueCount > 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <AlertCircle className="h-5 w-5" />
            </div>
          </div>
          <p
            className={`mt-3 text-2xl font-bold ${
              summary.salariesDueCount > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {summary.salariesDueCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">Due within 5 days or overdue</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by employee name, ID, email, or designation..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="sm:w-48">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by payment status"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Employee Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <Spinner size="lg" label="Loading employees..." />
          </div>
        ) : employees.length === 0 ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              No employees found
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {debouncedSearch || statusFilter
                ? 'Try clearing your search or status filter.'
                : 'Add your first employee to track payroll and due dates.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Employee ID</th>
                  <th className="px-5 py-3.5">Full Name & Contact</th>
                  <th className="px-5 py-3.5">Designation</th>
                  <th className="px-5 py-3.5">Joining Date</th>
                  <th className="px-5 py-3.5 text-right">Monthly Salary</th>
                  <th className="px-5 py-3.5">Salary Due Date</th>
                  <th className="px-5 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {employees.map((emp) => {
                  const dueInfo = getDueHighlight(emp.salaryDueDate, emp.paymentStatus);
                  const isPaying = payingId === emp._id;
                  return (
                    <tr key={emp._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-indigo-700 whitespace-nowrap">
                        {emp.employeeId}
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{emp.fullName}</p>
                        <p className="text-xs text-slate-500">
                          {emp.email} • {emp.phone}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800">{emp.designation}</p>
                        <p className="text-xs text-slate-400">{emp.department}</p>
                      </td>

                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatDate(emp.joiningDate)}
                      </td>

                      <td className="px-5 py-3.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(emp.salary)}
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className={dueInfo.textClass}>{formatDate(emp.salaryDueDate)}</p>
                        {dueInfo.label && (
                          <span
                            className={`inline-block text-[11px] font-semibold ${
                              dueInfo.label === 'Overdue'
                                ? 'text-rose-600'
                                : 'text-amber-700'
                            }`}
                          >
                            {dueInfo.label}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            statusBadgeClasses[emp.paymentStatus] ||
                            statusBadgeClasses.Pending
                          }`}
                        >
                          {emp.paymentStatus}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {emp.paymentStatus !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => handleMarkPaid(emp)}
                              disabled={isPaying}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 transition-colors"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {isPaying ? 'Saving...' : 'Mark Paid'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditModal(emp)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(emp)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <EmployeeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        employee={editingEmployee}
        onSaved={fetchEmployees}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Employee"
        itemName={deleteTarget?.fullName}
        itemCode={deleteTarget?.employeeId}
        confirmLabel="Delete Employee"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        deleting={deleting}
      />
    </div>
  );
};

export default EmployeesPage;
