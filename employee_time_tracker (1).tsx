import React, { useState, useEffect } from 'react';
import { Clock, Users, Calendar, Download, Trash2, Edit2, Umbrella } from 'lucide-react';

export default function EmployeeTimeTracker() {
  const [employees, setEmployees] = useState([]);
  const [timeEntries, setTimeEntries] = useState([]);
  const [leaveEntries, setLeaveEntries] = useState([]);
  const [activeEmployee, setActiveEmployee] = useState(null);
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [newEmployeeDesignation, setNewEmployeeDesignation] = useState('');
  const [editingEntry, setEditingEntry] = useState(null);
  const [view, setView] = useState('tracker'); // 'tracker', 'reports', or 'leave'
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    employeeId: null,
    startDate: '',
    endDate: '',
    reason: '',
    type: 'vacation'
  });

  // Load data from memory on mount
  useEffect(() => {
    const savedEmployees = localStorage.getItem('employees');
    const savedEntries = localStorage.getItem('timeEntries');
    const savedLeave = localStorage.getItem('leaveEntries');
    if (savedEmployees) setEmployees(JSON.parse(savedEmployees));
    if (savedEntries) setTimeEntries(JSON.parse(savedEntries));
    if (savedLeave) setLeaveEntries(JSON.parse(savedLeave));
  }, []);

  // Save data whenever it changes
  useEffect(() => {
    localStorage.setItem('employees', JSON.stringify(employees));
  }, [employees]);

  useEffect(() => {
    localStorage.setItem('timeEntries', JSON.stringify(timeEntries));
  }, [timeEntries]);

  useEffect(() => {
    localStorage.setItem('leaveEntries', JSON.stringify(leaveEntries));
  }, [leaveEntries]);

  const addEmployee = () => {
    if (newEmployeeName.trim()) {
      const newEmployee = {
        id: Date.now(),
        name: newEmployeeName.trim(),
        designation: newEmployeeDesignation.trim() || 'Employee',
        isClockedIn: false
      };
      setEmployees([...employees, newEmployee]);
      setNewEmployeeName('');
      setNewEmployeeDesignation('');
    }
  };

  const clockIn = (employeeId) => {
    const employee = employees.find(e => e.id === employeeId);
    const entry = {
      id: Date.now(),
      employeeId,
      employeeName: employee.name,
      employeeDesignation: employee.designation,
      clockIn: new Date().toISOString(),
      clockOut: null
    };
    setTimeEntries([...timeEntries, entry]);
    setEmployees(employees.map(e => 
      e.id === employeeId ? { ...e, isClockedIn: true } : e
    ));
  };

  const clockOut = (employeeId) => {
    const now = new Date().toISOString();
    setTimeEntries(timeEntries.map(entry => {
      if (entry.employeeId === employeeId && !entry.clockOut) {
        return { ...entry, clockOut: now };
      }
      return entry;
    }));
    setEmployees(employees.map(e => 
      e.id === employeeId ? { ...e, isClockedIn: false } : e
    ));
  };

  const deleteEmployee = (employeeId) => {
    setEmployees(employees.filter(e => e.id !== employeeId));
    setTimeEntries(timeEntries.filter(e => e.employeeId !== employeeId));
  };

  const deleteEntry = (entryId) => {
    setTimeEntries(timeEntries.filter(e => e.id !== entryId));
  };

  const openLeaveModal = (employeeId) => {
    const employee = employees.find(e => e.id === employeeId);
    setLeaveForm({
      employeeId,
      employeeName: employee.name,
      startDate: '',
      endDate: '',
      reason: '',
      type: 'vacation'
    });
    setShowLeaveModal(true);
  };

  const submitLeave = () => {
    if (leaveForm.startDate && leaveForm.endDate) {
      const newLeave = {
        id: Date.now(),
        ...leaveForm,
        status: 'pending',
        submittedAt: new Date().toISOString()
      };
      setLeaveEntries([...leaveEntries, newLeave]);
      setShowLeaveModal(false);
      setLeaveForm({
        employeeId: null,
        startDate: '',
        endDate: '',
        reason: '',
        type: 'vacation'
      });
    }
  };

  const updateLeaveStatus = (leaveId, status) => {
    setLeaveEntries(leaveEntries.map(leave =>
      leave.id === leaveId ? { ...leave, status } : leave
    ));
  };

  const deleteLeave = (leaveId) => {
    setLeaveEntries(leaveEntries.filter(l => l.id !== leaveId));
  };

  const calculateLeaveDays = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  const calculateDuration = (clockIn, clockOut) => {
    if (!clockOut) return 'Active';
    const diff = new Date(clockOut) - new Date(clockIn);
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const getTotalHours = (employeeId) => {
    const entries = timeEntries.filter(e => e.employeeId === employeeId && e.clockOut);
    const total = entries.reduce((sum, entry) => {
      return sum + (new Date(entry.clockOut) - new Date(entry.clockIn));
    }, 0);
    return (total / (1000 * 60 * 60)).toFixed(2);
  };

  const exportToCSV = () => {
    const headers = ['Employee', 'Designation', 'Clock In', 'Clock Out', 'Duration'];
    const rows = timeEntries.map(entry => [
      entry.employeeName,
      entry.employeeDesignation || 'N/A',
      new Date(entry.clockIn).toLocaleString(),
      entry.clockOut ? new Date(entry.clockOut).toLocaleString() : 'Active',
      calculateDuration(entry.clockIn, entry.clockOut)
    ]);
    
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheet_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const exportToExcel = () => {
    // Create workbook data
    const headers = ['Employee', 'Designation', 'Clock In', 'Clock Out', 'Duration', 'Hours'];
    const rows = timeEntries.map(entry => {
      const duration = calculateDuration(entry.clockIn, entry.clockOut);
      const hours = entry.clockOut 
        ? ((new Date(entry.clockOut) - new Date(entry.clockIn)) / (1000 * 60 * 60)).toFixed(2)
        : 'Active';
      
      return [
        entry.employeeName,
        entry.employeeDesignation || 'N/A',
        new Date(entry.clockIn).toLocaleString(),
        entry.clockOut ? new Date(entry.clockOut).toLocaleString() : 'Active',
        duration,
        hours
      ];
    });

    // Add summary section
    const summaryRows = [
      [''],
      ['EMPLOYEE SUMMARY'],
      ['Employee', 'Designation', 'Total Hours'],
      ...employees.map(emp => [
        emp.name,
        emp.designation,
        getTotalHours(emp.id)
      ])
    ];

    // Combine all data
    const allRows = [headers, ...rows, ...summaryRows];

    // Create HTML table
    let tableHTML = '<table border="1" cellpadding="5" cellspacing="0">';
    allRows.forEach((row, index) => {
      tableHTML += '<tr>';
      row.forEach(cell => {
        const tag = index === 0 || index === rows.length + 2 ? 'th' : 'td';
        tableHTML += `<${tag}>${cell}</${tag}>`;
      });
      tableHTML += '</tr>';
    });
    tableHTML += '</table>';

    // Create blob and download
    const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheet_report_${new Date().toISOString().split('T')[0]}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportToPDF = () => {
    const currentDate = new Date().toLocaleDateString();
    
    // Create HTML content for PDF
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .header { text-align: center; margin-bottom: 30px; }
          .header h1 { color: #7c3aed; margin: 0; }
          .header p { color: #666; margin: 5px 0; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th { background-color: #7c3aed; color: white; padding: 12px; text-align: left; }
          td { padding: 10px; border-bottom: 1px solid #ddd; }
          tr:hover { background-color: #f5f5f5; }
          .summary { margin-top: 30px; }
          .summary h2 { color: #7c3aed; border-bottom: 2px solid #7c3aed; padding-bottom: 10px; }
          .footer { margin-top: 50px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>NemTech Campus</h1>
          <p>Employee Time Tracker Report</p>
          <p>Generated on: ${currentDate}</p>
        </div>
        
        <h2>Time Entries</h2>
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Designation</th>
              <th>Clock In</th>
              <th>Clock Out</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
    `;
    
    timeEntries.forEach(entry => {
      htmlContent += `
        <tr>
          <td>${entry.employeeName}</td>
          <td>${entry.employeeDesignation || 'N/A'}</td>
          <td>${new Date(entry.clockIn).toLocaleString()}</td>
          <td>${entry.clockOut ? new Date(entry.clockOut).toLocaleString() : 'Active'}</td>
          <td>${calculateDuration(entry.clockIn, entry.clockOut)}</td>
        </tr>
      `;
    });
    
    htmlContent += `
          </tbody>
        </table>
        
        <div class="summary">
          <h2>Employee Summary</h2>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Designation</th>
                <th>Total Hours</th>
              </tr>
            </thead>
            <tbody>
    `;
    
    employees.forEach(emp => {
      htmlContent += `
        <tr>
          <td>${emp.name}</td>
          <td>${emp.designation}</td>
          <td>${getTotalHours(emp.id)} hours</td>
        </tr>
      `;
    });
    
    htmlContent += `
            </tbody>
          </table>
        </div>
        
        <div class="footer">
          <p>NemTech Campus - Learn. Grow. Lead.</p>
        </div>
      </body>
      </html>
    `;
    
    // Create blob and download
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheet_report_${new Date().toISOString().split('T')[0]}.html`;
    a.click();
    URL.revokeObjectURL(url);
    
    // Open in new window for printing to PDF
    const printWindow = window.open(url, '_blank');
    setTimeout(() => {
      if (printWindow) {
        printWindow.print();
      }
    }, 500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-purple-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Logo */}
              <div className="flex-shrink-0">
                <img 
                  src="https://i.imgur.com/YourLogoURL.png" 
                  alt="NemTech Campus Logo"
                  className="w-16 h-16 rounded-full"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-purple-800 items-center justify-center text-white font-bold text-xl hidden">
                  NT
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Clock className="w-6 h-6 text-purple-600" />
                  <h1 className="text-3xl font-bold text-gray-800">Employee Time Tracker</h1>
                </div>
                <p className="text-sm text-purple-600 font-medium mt-1">NemTech Campus - Learn. Grow. Lead.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setView('tracker')}
                className={`px-4 py-2 rounded-lg font-medium ${
                  view === 'tracker' 
                    ? 'bg-purple-600 text-white' 
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                Tracker
              </button>
              <button
                onClick={() => setView('leave')}
                className={`px-4 py-2 rounded-lg font-medium ${
                  view === 'leave' 
                    ? 'bg-purple-600 text-white' 
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                Leave
              </button>
              <button
                onClick={() => setView('reports')}
                className={`px-4 py-2 rounded-lg font-medium ${
                  view === 'reports' 
                    ? 'bg-purple-600 text-white' 
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                Reports
              </button>
            </div>
          </div>
        </div>

        {view === 'tracker' ? (
          <>
            {/* Add Employee */}
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Add Employee
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                <input
                  type="text"
                  value={newEmployeeName}
                  onChange={(e) => setNewEmployeeName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addEmployee()}
                  placeholder="Enter employee name"
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <input
                  type="text"
                  value={newEmployeeDesignation}
                  onChange={(e) => setNewEmployeeDesignation(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addEmployee()}
                  placeholder="Enter designation (e.g., Manager, Developer)"
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <button
                onClick={addEmployee}
                className="w-full md:w-auto px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium"
              >
                Add Employee
              </button>
            </div>

            {/* Employee List */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Active Employees</h2>
              {employees.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No employees added yet</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {employees.map(employee => (
                    <div key={employee.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-lg">{employee.name}</h3>
                          <p className="text-sm text-gray-600">{employee.designation}</p>
                        </div>
                        <button
                          onClick={() => deleteEmployee(employee.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="mb-3">
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                          employee.isClockedIn 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {employee.isClockedIn ? '🟢 Clocked In' : '⚪ Clocked Out'}
                        </span>
                      </div>
                      <button
                        onClick={() => employee.isClockedIn ? clockOut(employee.id) : clockIn(employee.id)}
                        className={`w-full py-2 rounded-lg font-medium mb-2 ${
                          employee.isClockedIn
                            ? 'bg-red-500 hover:bg-red-600 text-white'
                            : 'bg-green-500 hover:bg-green-600 text-white'
                        }`}
                      >
                        {employee.isClockedIn ? 'Clock Out' : 'Clock In'}
                      </button>
                      <button
                        onClick={() => openLeaveModal(employee.id)}
                        className="w-full py-2 rounded-lg font-medium bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center gap-2"
                      >
                        <Umbrella className="w-4 h-4" />
                        Request Leave
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : view === 'leave' ? (
          <>
            {/* Leave Management View */}
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Umbrella className="w-5 h-5" />
                Leave Requests
              </h2>
              
              {leaveEntries.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No leave requests yet</p>
              ) : (
                <div className="space-y-4">
                  {leaveEntries.map(leave => (
                    <div key={leave.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-lg">{leave.employeeName}</h3>
                          <p className="text-sm text-gray-600">{leave.type.charAt(0).toUpperCase() + leave.type.slice(1)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                            leave.status === 'approved' ? 'bg-green-100 text-green-800' :
                            leave.status === 'rejected' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                          </span>
                          <button
                            onClick={() => deleteLeave(leave.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
                        <div>
                          <p className="text-gray-600">Start Date</p>
                          <p className="font-medium">{new Date(leave.startDate).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">End Date</p>
                          <p className="font-medium">{new Date(leave.endDate).toLocaleDateString()}</p>
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <p className="text-sm text-gray-600">Duration</p>
                        <p className="font-medium">{calculateLeaveDays(leave.startDate, leave.endDate)} days</p>
                      </div>
                      
                      {leave.reason && (
                        <div className="mb-3">
                          <p className="text-sm text-gray-600">Reason</p>
                          <p className="text-sm">{leave.reason}</p>
                        </div>
                      )}
                      
                      {leave.status === 'pending' && (
                        <div className="flex gap-2 mt-4">
                          <button
                            onClick={() => updateLeaveStatus(leave.id, 'approved')}
                            className="flex-1 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => updateLeaveStatus(leave.id, 'rejected')}
                            className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Reports View */}
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Time Entries
                </h2>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={exportToPDF}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Export PDF
                  </button>
                  <button
                    onClick={exportToExcel}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Export Excel
                  </button>
                  <button
                    onClick={exportToCSV}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Export CSV
                  </button>
                </div>
              </div>
              
              {timeEntries.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No time entries recorded yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Employee</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Designation</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Clock In</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Clock Out</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Duration</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {timeEntries.map(entry => (
                        <tr key={entry.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{entry.employeeName}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{entry.employeeDesignation || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {new Date(entry.clockIn).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {entry.clockOut ? new Date(entry.clockOut).toLocaleString() : '—'}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium">
                            {calculateDuration(entry.clockIn, entry.clockOut)}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => deleteEntry(entry.id)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Summary Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {employees.map(employee => (
                <div key={employee.id} className="bg-white rounded-lg shadow-lg p-6">
                  <h3 className="font-semibold text-lg mb-1">{employee.name}</h3>
                  <p className="text-sm text-gray-600 mb-3">{employee.designation}</p>
                  <div className="text-3xl font-bold text-purple-600 mb-1">
                    {getTotalHours(employee.id)}h
                  </div>
                  <p className="text-sm text-gray-600">Total Hours Logged</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Leave Request Modal */}
        {showLeaveModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <h3 className="text-xl font-semibold mb-4">Request Leave</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Leave Type
                  </label>
                  <select
                    value={leaveForm.type}
                    onChange={(e) => setLeaveForm({...leaveForm, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="vacation">Vacation</option>
                    <option value="sick">Sick Leave</option>
                    <option value="personal">Personal</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={leaveForm.startDate}
                    onChange={(e) => setLeaveForm({...leaveForm, startDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={leaveForm.endDate}
                    onChange={(e) => setLeaveForm({...leaveForm, endDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason (Optional)
                  </label>
                  <textarea
                    value={leaveForm.reason}
                    onChange={(e) => setLeaveForm({...leaveForm, reason: e.target.value})}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter reason for leave..."
                  />
                </div>
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowLeaveModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={submitLeave}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium"
                >
                  Submit Request
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}