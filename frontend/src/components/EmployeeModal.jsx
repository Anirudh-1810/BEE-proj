import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';
import Spinner from './Spinner';

const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

const getDefaultDates = () => {
  const today = new Date();
  const nextDue = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  return {
    joiningDate: toDateInputValue(today),
    salaryDueDate: toDateInputValue(nextDue),
  };
};

const buildInitialForm = () => {
  const defaults = getDefaultDates();
  return {
    employeeId: '',
    fullName: '',
    email: '',
    phone: '',
    designation: '',
    department: 'Operations',
    joiningDate: defaults.joiningDate,
    salary: '',
    salaryDueDate: defaults.salaryDueDate,
    paymentStatus: 'Pending',
    address: '',
  };
};

const EmployeeModal = ({ isOpen, onClose, employee, onSaved }) => {
  const isEditing = Boolean(employee);
  const toast = useToast();

  const [formData, setFormData] = useState(buildInitialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (employee) {
      setFormData({
        employeeId: employee.employeeId || '',
        fullName: employee.fullName || '',
        email: employee.email || '',
        phone: employee.phone || '',
        designation: employee.designation || '',
        department: employee.department || 'Operations',
        joiningDate: toDateInputValue(employee.joiningDate),
        salary: String(employee.salary ?? ''),
        salaryDueDate: toDateInputValue(employee.salaryDueDate),
        paymentStatus: employee.paymentStatus || 'Pending',
        address: employee.address || '',
      });
    } else {
      setFormData(buildInitialForm());
    }
    setError('');
  }, [isOpen, employee]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setError('');
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const validate = () => {
    if (!formData.employeeId.trim()) return 'Employee ID is required.';
    if (!formData.fullName.trim()) return 'Full name is required.';
    if (!formData.email.trim()) return 'Email is required.';
    if (!formData.phone.trim()) return 'Phone number is required.';
    if (!formData.designation.trim()) return 'Designation is required.';
    if (!formData.joiningDate) return 'Joining date is required.';
    if (formData.salary === '' || Number(formData.salary) < 0) {
      return 'Monthly salary must be 0 or greater.';
    }
    if (!formData.salaryDueDate) return 'Salary due date is required.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      employeeId: formData.employeeId.trim().toUpperCase(),
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      designation: formData.designation.trim(),
      department: formData.department.trim() || 'Operations',
      joiningDate: formData.joiningDate,
      salary: Number(formData.salary),
      salaryDueDate: formData.salaryDueDate,
      paymentStatus: formData.paymentStatus,
      address: formData.address.trim(),
    };

    setSubmitting(true);
    setError('');

    try {
      if (isEditing) {
        await api.put(`/employees/${employee._id}`, payload);
        toast.success('Employee record updated');
      } else {
        await api.post('/employees', payload);
        toast.success('Employee added successfully');
      }
      onSaved();
      onClose();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to save employee');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {isEditing ? 'Edit Employee' : 'Add New Employee'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Employee ID *
              </label>
              <input
                name="employeeId"
                type="text"
                value={formData.employeeId}
                onChange={handleChange}
                placeholder="EMP-101"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Full Name *
              </label>
              <input
                name="fullName"
                type="text"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Jordan Lee"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Email *
              </label>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="jordan@stockpulse.io"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Phone *
              </label>
              <input
                name="phone"
                type="text"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+1 555-0192"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Designation *
              </label>
              <input
                name="designation"
                type="text"
                value={formData.designation}
                onChange={handleChange}
                placeholder="Warehouse Manager"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Department
              </label>
              <input
                name="department"
                type="text"
                value={formData.department}
                onChange={handleChange}
                placeholder="Operations"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Joining Date *
              </label>
              <input
                name="joiningDate"
                type="date"
                value={formData.joiningDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Monthly Salary ($) *
              </label>
              <input
                name="salary"
                type="number"
                min="0"
                step="0.01"
                value={formData.salary}
                onChange={handleChange}
                placeholder="3200"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Salary Due Date *
              </label>
              <input
                name="salaryDueDate"
                type="date"
                value={formData.salaryDueDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Payment Status
              </label>
              <select
                name="paymentStatus"
                value={formData.paymentStatus}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Address
              </label>
              <input
                name="address"
                type="text"
                value={formData.address}
                onChange={handleChange}
                placeholder="Street, City, State"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Spinner size="sm" />
                  <span>Saving...</span>
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Add Employee'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EmployeeModal;
