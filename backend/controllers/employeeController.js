import Employee from '../models/Employee.js';
import AppError from '../utils/AppError.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const advanceDateByOneMonth = (dateInput) => {
  const base = new Date(dateInput);
  const targetMonth = base.getMonth() + 1;
  const target = new Date(base);
  target.setMonth(targetMonth);
  if (target.getMonth() !== targetMonth % 12) {
    target.setDate(0);
  }
  return target;
};

/**
 * @desc    Get all employees with optional search & payment status filter plus payroll summary
 * @route   GET /api/employees
 * @access  Private/Admin
 */
export const getEmployees = async (req, res, next) => {
  try {
    const { search = '', status = '' } = req.query;
    const filter = {};

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { fullName: regex },
        { employeeId: regex },
        { email: regex },
        { designation: regex },
      ];
    }

    if (status.trim() && ['Paid', 'Pending', 'Overdue'].includes(status.trim())) {
      filter.paymentStatus = status.trim();
    }

    const [employees, allEmployees] = await Promise.all([
      Employee.find(filter)
        .populate('createdBy', 'name email')
        .sort({ salaryDueDate: 1, createdAt: -1 }),
      Employee.find({}).select('salary salaryDueDate paymentStatus').lean(),
    ]);

    const fiveDaysFromNow = new Date();
    fiveDaysFromNow.setHours(23, 59, 59, 999);
    fiveDaysFromNow.setDate(fiveDaysFromNow.getDate() + 5);

    const summary = allEmployees.reduce(
      (acc, emp) => {
        acc.totalEmployees += 1;
        acc.totalMonthlyPayroll += Number(emp.salary) || 0;
        const isDueSoonOrPast =
          emp.paymentStatus === 'Overdue' ||
          (emp.paymentStatus !== 'Paid' &&
            emp.salaryDueDate &&
            new Date(emp.salaryDueDate) <= fiveDaysFromNow);
        if (isDueSoonOrPast) {
          acc.salariesDueCount += 1;
        }
        return acc;
      },
      { totalEmployees: 0, totalMonthlyPayroll: 0, salariesDueCount: 0 }
    );

    res.status(200).json({
      success: true,
      employees,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a new employee record
 * @route   POST /api/employees
 * @access  Private/Admin
 */
export const createEmployee = async (req, res, next) => {
  try {
    const {
      employeeId,
      fullName,
      email,
      phone,
      designation,
      department,
      joiningDate,
      salary,
      salaryDueDate,
      paymentStatus,
      address,
    } = req.body;

    const employee = await Employee.create({
      employeeId: employeeId.toUpperCase(),
      fullName,
      email,
      phone,
      designation,
      department: department?.trim() || 'Operations',
      joiningDate,
      salary: Number(salary),
      salaryDueDate,
      paymentStatus: paymentStatus || 'Pending',
      address: address || '',
      createdBy: req.user._id,
    });

    const populated = await Employee.findById(employee._id).populate(
      'createdBy',
      'name email'
    );

    res.status(201).json({
      success: true,
      message: 'Employee added successfully',
      employee: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update employee details or mark salary paymentStatus as Paid
 * @route   PUT /api/employees/:id
 * @access  Private/Admin
 */
export const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return next(new AppError('Employee not found', 404));
    }

    const {
      employeeId,
      fullName,
      email,
      phone,
      designation,
      department,
      joiningDate,
      salary,
      salaryDueDate,
      paymentStatus,
      address,
      advanceDueDate,
    } = req.body;

    if (employeeId !== undefined) employee.employeeId = employeeId.toUpperCase();
    if (fullName !== undefined) employee.fullName = fullName;
    if (email !== undefined) employee.email = email;
    if (phone !== undefined) employee.phone = phone;
    if (designation !== undefined) employee.designation = designation;
    if (department !== undefined) {
      employee.department = department.trim() || 'Operations';
    }
    if (joiningDate !== undefined) employee.joiningDate = joiningDate;
    if (salary !== undefined) employee.salary = Number(salary);
    if (address !== undefined) employee.address = address;
    if (salaryDueDate !== undefined) employee.salaryDueDate = salaryDueDate;
    if (paymentStatus !== undefined) employee.paymentStatus = paymentStatus;

    const shouldAdvance =
      paymentStatus === 'Paid' &&
      (advanceDueDate === true || advanceDueDate === 'true') &&
      salaryDueDate === undefined;

    if (shouldAdvance) {
      employee.salaryDueDate = advanceDateByOneMonth(employee.salaryDueDate);
    }

    await employee.save();

    const updated = await Employee.findById(employee._id).populate(
      'createdBy',
      'name email'
    );

    res.status(200).json({
      success: true,
      message: 'Employee updated successfully',
      employee: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an employee record
 * @route   DELETE /api/employees/:id
 * @access  Private/Admin
 */
export const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return next(new AppError('Employee not found', 404));
    }

    await employee.deleteOne();

    res.status(200).json({
      success: true,
      message: `Employee '${employee.fullName}' removed successfully`,
    });
  } catch (error) {
    next(error);
  }
};
