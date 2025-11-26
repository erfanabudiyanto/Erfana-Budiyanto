import React, { useState, useEffect } from 'react';
    import { BarChart, Users, CheckCircle, XCircle, Download, FileText } from 'lucide-react';
    import { Student, DailyLog, AttendanceStatus } from '../types';
    import { StorageService } from '../services/storage';
    import { BarChart as RechartsBar, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
    
    const Dashboard: React.FC = () => {
      const [logs, setLogs] = useState<DailyLog[]>([]);
      const [students, setStudents] = useState<Student[]>([]);
      const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
    
      useEffect(() => {
        setLogs(StorageService.getLogs());
        setStudents(StorageService.getStudents());
      }, []);
    
      // Stats Calculation
      const today = new Date().toISOString().split('T')[0];
      const todaysLogs = logs.filter(l => l.date === today);
      const totalStudents = students.length;
      const presentToday = todaysLogs.filter(l => l.attendance === AttendanceStatus.HADIR).length;
      const absentToday = totalStudents - presentToday; // Simplification (includes unset)
    
      // Chart Data: Attendance per day for selected month
      const getChartData = () => {
        const daysInMonth = new Date(
          parseInt(selectedMonth.split('-')[0]),
          parseInt(selectedMonth.split('-')[1]),
          0
        ).getDate();
    
        const data = [];
        for (let i = 1; i <= daysInMonth; i++) {
          const day = i < 10 ? `0${i}` : `${i}`;
          const dateStr = `${selectedMonth}-${day}`;
          const dayLogs = logs.filter(l => l.date === dateStr);
          
          if (dayLogs.length > 0) {
            data.push({
              date: day,
              Hadir: dayLogs.filter(l => l.attendance === AttendanceStatus.HADIR).length,
              Sakit: dayLogs.filter(l => l.attendance === AttendanceStatus.SAKIT).length,
              Izin: dayLogs.filter(l => l.attendance === AttendanceStatus.IZIN).length,
              Alpha: dayLogs.filter(l => l.attendance === AttendanceStatus.ALPHA).length,
            });
          }
        }
        return data;
      };
    
      const exportCSV = () => {
        const headers = ["Tanggal", "Nama Siswa", "Kelas", "Kehadiran", "Materi", "Catatan"];
        const rows = logs.map(log => {
          const student = students.find(s => s.id === log.studentId);
          const subjects = log.subjects.map(s => s.name).join(", ");
          return [
            log.date,
            student?.name || "Unknown",
            student?.className || "6B",
            log.attendance,
            `"${subjects}"`, // Quote to handle commas
            `"${log.note.replace(/\n/g, ' ')}"`
          ].join(",");
        });
    
        const csvContent = "data:text/csv;charset=utf-8," 
          + headers.join(",") + "\n" 
          + rows.join("\n");
    
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `jurnal_kelas_6b_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      };
    
      return (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-end gap-4">
             <div>
               <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
               <p className="text-gray-500">Ringkasan aktivitas kelas hari ini ({today})</p>
             </div>
             <button 
               onClick={exportCSV}
               className="flex items-center gap-2 bg-secondary-900 text-white px-4 py-2 rounded-lg hover:bg-secondary-500 transition-colors shadow-sm text-sm"
             >
               <Download className="w-4 h-4" /> Ekspor Data (CSV)
             </button>
          </div>
    
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Total Siswa</p>
                <p className="text-2xl font-bold text-gray-900">{totalStudents}</p>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="p-3 bg-green-50 text-green-600 rounded-lg">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Hadir Hari Ini</p>
                <p className="text-2xl font-bold text-gray-900">{presentToday}</p>
              </div>
            </div>
    
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="p-3 bg-red-50 text-red-600 rounded-lg">
                <XCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Tidak Hadir</p>
                <p className="text-2xl font-bold text-gray-900">{todaysLogs.length > 0 ? (totalStudents - presentToday) : '-'}</p>
              </div>
            </div>
    
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Laporan Terkirim</p>
                <p className="text-2xl font-bold text-gray-900">{todaysLogs.filter(l => l.isSent).length}</p>
              </div>
            </div>
          </div>
    
          {/* Chart Section */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
             <div className="flex justify-between items-center mb-6">
               <h3 className="font-bold text-gray-800 flex items-center gap-2">
                 <BarChart className="w-5 h-5 text-gray-500" />
                 Statistik Kehadiran Bulanan
               </h3>
               <input 
                 type="month" 
                 value={selectedMonth}
                 onChange={(e) => setSelectedMonth(e.target.value)}
                 className="text-sm border rounded-md px-2 py-1 outline-none text-gray-600"
               />
             </div>
             
             <div className="h-64 w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <RechartsBar data={getChartData()} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} />
                   <XAxis dataKey="date" />
                   <YAxis allowDecimals={false} />
                   <Tooltip 
                     contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                   />
                   <Bar dataKey="Hadir" stackId="a" fill="#22c55e" />
                   <Bar dataKey="Sakit" stackId="a" fill="#eab308" />
                   <Bar dataKey="Izin" stackId="a" fill="#3b82f6" />
                   <Bar dataKey="Alpha" stackId="a" fill="#ef4444" />
                 </RechartsBar>
               </ResponsiveContainer>
             </div>
             <div className="flex justify-center gap-4 mt-4 text-xs text-gray-500">
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-500 rounded-sm"></div> Hadir</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-yellow-500 rounded-sm"></div> Sakit</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-blue-500 rounded-sm"></div> Izin</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-500 rounded-sm"></div> Alpha</div>
             </div>
          </div>
    
          {/* Recent Activity Table (Last 5 logs) */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
             <div className="p-4 border-b border-gray-100">
                <h3 className="font-bold text-gray-800">Riwayat Laporan Terakhir</h3>
             </div>
             <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600 font-medium">
                   <tr>
                      <th className="px-6 py-3">Tanggal</th>
                      <th className="px-6 py-3">Nama Siswa</th>
                      <th className="px-6 py-3">Kehadiran</th>
                      <th className="px-6 py-3">Status Kirim</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                   {logs.slice().reverse().slice(0, 5).map(log => {
                      const student = students.find(s => s.id === log.studentId);
                      return (
                         <tr key={log.id} className="hover:bg-gray-50">
                            <td className="px-6 py-3 text-gray-600">{log.date}</td>
                            <td className="px-6 py-3 font-medium text-gray-900">{student?.name || 'Unknown'}</td>
                            <td className="px-6 py-3 text-gray-600">{log.attendance}</td>
                            <td className="px-6 py-3">
                               {log.isSent ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 rounded-full text-xs">
                                     <CheckCircle className="w-3 h-3" /> Terkirim
                                  </span>
                               ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-500 rounded-full text-xs">
                                     Belum
                                  </span>
                               )}
                            </td>
                         </tr>
                      )
                   })}
                   {logs.length === 0 && (
                      <tr>
                         <td colSpan={4} className="p-6 text-center text-gray-400">Belum ada riwayat aktivitas.</td>
                      </tr>
                   )}
                </tbody>
             </table>
          </div>
        </div>
      );
    };
    
    export default Dashboard;