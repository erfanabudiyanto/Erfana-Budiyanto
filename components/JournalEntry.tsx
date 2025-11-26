import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, Send, Wand2, CheckCircle2, AlertCircle, Users, X, ChevronRight } from 'lucide-react';
import { Student, DailyLog, Subject, AttendanceStatus } from '../types';
import { StorageService } from '../services/storage';
import { generateDailyNote } from '../services/geminiService';

const SUBJECT_OPTIONS = ['Matematika', 'Bahasa Indonesia', 'IPA', 'IPS', 'PPKn', 'Seni Budaya', 'PJOK', 'Bahasa Inggris', 'Bahasa Jawa', 'Agama'];

const JournalEntry: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState<Student[]>([]);
  
  // Global Subjects for the day (applied to all students initially)
  const [globalSubjects, setGlobalSubjects] = useState<Subject[]>([]);
  const [newSubject, setNewSubject] = useState({ name: SUBJECT_OPTIONS[0], topic: '' });

  // Logs state
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [isLoadingAI, setIsLoadingAI] = useState<string | null>(null); // ID of student being generated

  // Bulk Send State
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [bulkIndex, setBulkIndex] = useState(0);

  useEffect(() => {
    const loadedStudents = StorageService.getStudents();
    setStudents(loadedStudents);
    loadLogsForDate(selectedDate, loadedStudents);
  }, [selectedDate]);

  const loadLogsForDate = (date: string, studentList: Student[]) => {
    const existingLogs = StorageService.getLogsByDate(date);
    
    // Merge existing logs with potential missing logs for students
    const mergedLogs: DailyLog[] = studentList.map(student => {
      const found = existingLogs.find(l => l.studentId === student.id);
      if (found) return found;
      
      // Default template
      return {
        id: `${date}-${student.id}`,
        date: date,
        studentId: student.id,
        attendance: AttendanceStatus.HADIR,
        subjects: [], // Starts empty, will be filled by global if not modified
        note: '',
        isSent: false
      };
    });
    setLogs(mergedLogs);
  };

  const addGlobalSubject = () => {
    if (!newSubject.topic) return;
    const subject: Subject = {
      id: Date.now().toString(),
      name: newSubject.name,
      topic: newSubject.topic
    };
    
    setGlobalSubjects([...globalSubjects, subject]);
    setNewSubject({ ...newSubject, topic: '' });

    // Also update all logs that don't have subjects yet (optional UX choice)
    setLogs(prevLogs => prevLogs.map(log => {
      // Only add to logs that haven't been customized heavily or sent? 
      // For simplicity, we append to all present logs for this session view
      const exists = log.subjects.find(s => s.name === subject.name && s.topic === subject.topic);
      if (!exists) {
        return { ...log, subjects: [...log.subjects, subject] };
      }
      return log;
    }));
  };

  const removeGlobalSubject = (id: string) => {
    setGlobalSubjects(globalSubjects.filter(s => s.id !== id));
    // We don't remove from individual logs to preserve history if they edited it
  };

  const updateLog = (studentId: string, updates: Partial<DailyLog>) => {
    setLogs(prevLogs => {
      const newLogs = prevLogs.map(log => 
        log.studentId === studentId ? { ...log, ...updates } : log
      );
      // Auto-save to storage on change
      const targetLog = newLogs.find(l => l.studentId === studentId);
      if(targetLog) StorageService.saveLog(targetLog);
      return newLogs;
    });
  };

  const handleGenerateAINote = async (log: DailyLog, studentName: string) => {
    setIsLoadingAI(log.studentId);
    const generatedNote = await generateDailyNote(studentName, log.attendance, log.subjects);
    updateLog(log.studentId, { note: generatedNote });
    setIsLoadingAI(null);
  };

  const sendWhatsApp = (log: DailyLog, student: Student) => {
    let phoneNumber = student.parentPhone.replace(/\D/g, '');
    if (phoneNumber.startsWith('0')) {
      phoneNumber = '62' + phoneNumber.slice(1);
    }

    const subjectText = log.subjects.length > 0 
      ? log.subjects.map(s => `- ${s.name}: ${s.topic}`).join('\n')
      : '- Tidak ada materi khusus';

    const message = `Assalamu’alaikum, Bapak/Ibu Wali Murid dari *${student.name}*.

Berikut laporan kegiatan belajar hari ini:
📅 Tanggal: ${log.date}
🏫 Kelas: ${student.className}
📝 Kehadiran: *${log.attendance}*

📚 Materi Pelajaran Hari Ini:
${subjectText}

📌 Catatan:
${log.note || '-'}

Terima kasih atas kerja samanya.
Wali Kelas 6B - SD N Ngablak`;

    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
    
    // Mark as sent
    updateLog(log.studentId, { isSent: true });
    
    window.open(url, '_blank');
  };

  // --- Bulk Send Logic ---
  const startBulkSend = () => {
    if (students.length === 0) {
      alert("Tidak ada siswa untuk dikirimkan laporan.");
      return;
    }
    setBulkIndex(0);
    setIsBulkMode(true);
  };

  const closeBulkMode = () => {
    setIsBulkMode(false);
    setBulkIndex(0);
  };

  const getCurrentBulkStudent = () => students[bulkIndex];
  const getCurrentBulkLog = () => {
    const s = getCurrentBulkStudent();
    return logs.find(l => l.studentId === s.id);
  };

  const nextBulkStudent = () => {
    if (bulkIndex < students.length - 1) {
      setBulkIndex(bulkIndex + 1);
    } else {
      setIsBulkMode(false);
      alert("Proses pengiriman masal selesai!");
    }
  };

  const handleBulkSendCurrent = () => {
    const student = getCurrentBulkStudent();
    const log = getCurrentBulkLog();
    if (student && log) {
      sendWhatsApp(log, student);
      // Small delay to allow tab to open before switching UI
      setTimeout(() => {
        nextBulkStudent();
      }, 500);
    }
  };

  return (
    <div className="space-y-8 relative">
      {/* Header & Date */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Jurnal Harian</h2>
          <p className="text-gray-500">Isi materi dan kirim laporan ke wali murid</p>
        </div>
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200">
          <Calendar className="w-5 h-5 text-gray-500" />
          <input 
            type="date" 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="outline-none text-gray-700 bg-transparent font-medium"
          />
        </div>
      </div>

      {/* Global Subject Input */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          📚 Materi Pelajaran Hari Ini (Global)
        </h3>
        
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <select 
            className="px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-primary-500 outline-none"
            value={newSubject.name}
            onChange={e => setNewSubject({...newSubject, name: e.target.value})}
          >
            {SUBJECT_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
          </select>
          <input 
            type="text" 
            placeholder="Topik / Bahasan (misal: FPB & KPK)"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            value={newSubject.topic}
            onChange={e => setNewSubject({...newSubject, topic: e.target.value})}
            onKeyDown={e => e.key === 'Enter' && addGlobalSubject()}
          />
          <button 
            onClick={addGlobalSubject}
            disabled={!newSubject.topic}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Tambah Mapel
          </button>
        </div>

        {globalSubjects.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {globalSubjects.map(sub => (
              <span key={sub.id} className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm border border-blue-100">
                <span className="font-semibold">{sub.name}:</span> {sub.topic}
                <button onClick={() => removeGlobalSubject(sub.id)} className="hover:text-red-500">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Bulk Send Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
         <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
           Daftar Siswa <span className="text-sm font-normal text-gray-500">({students.length} siswa)</span>
         </h3>
         
         {students.length > 0 && (
           <button 
             onClick={startBulkSend}
             className="flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 shadow-sm transition-all font-medium text-sm"
           >
             <Users className="w-4 h-4" /> Kirim ke Semua Wali Murid
           </button>
         )}
      </div>

      {/* Student List & Actions */}
      <div className="grid grid-cols-1 gap-6">
        {students.map(student => {
          const log = logs.find(l => l.studentId === student.id);
          if (!log) return null;

          return (
            <div key={student.id} className={`bg-white rounded-xl shadow-sm border transition-all ${log.isSent ? 'border-green-200 bg-green-50/30' : 'border-gray-200'}`}>
              <div className="p-4 md:p-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                  <div>
                    <h4 className="text-lg font-bold text-gray-900">{student.name}</h4>
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                       {student.className} • {student.parentPhone}
                       {log.isSent && <span className="text-green-600 font-medium flex items-center gap-1 ml-2"><CheckCircle2 className="w-3 h-3"/> Terkirim</span>}
                    </p>
                  </div>
                  
                  <div className="flex gap-2">
                    {Object.values(AttendanceStatus).map(status => (
                      <button
                        key={status}
                        onClick={() => updateLog(student.id, { attendance: status })}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                          log.attendance === status 
                          ? status === AttendanceStatus.HADIR ? 'bg-green-100 text-green-700 border-green-200'
                            : status === AttendanceStatus.SAKIT ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
                            : status === AttendanceStatus.IZIN ? 'bg-blue-100 text-blue-700 border-blue-200'
                            : 'bg-red-100 text-red-700 border-red-200'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {/* Subjects View (Read-onlyish here for simplicity, edit in global) */}
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 text-sm">
                    <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider mb-2">Materi Siswa Ini</p>
                    {log.subjects.length > 0 ? (
                      <ul className="space-y-1">
                        {log.subjects.map((s, idx) => (
                          <li key={idx} className="text-gray-700">• <span className="font-medium">{s.name}</span>: {s.topic}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-gray-400 italic">Belum ada materi (tambah di atas)</p>
                    )}
                  </div>

                  {/* Notes Section */}
                  <div>
                     <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Catatan Harian</label>
                        <button 
                          onClick={() => handleGenerateAINote(log, student.name)}
                          disabled={isLoadingAI === student.id}
                          className="text-xs flex items-center gap-1 text-purple-600 hover:text-purple-700 font-medium disabled:opacity-50"
                        >
                          <Wand2 className="w-3 h-3" /> 
                          {isLoadingAI === student.id ? 'Membuat...' : 'Bantu Buat Catatan (AI)'}
                        </button>
                     </div>
                     <textarea 
                        className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none h-24 resize-none"
                        placeholder="Catatan khusus untuk siswa ini..."
                        value={log.note}
                        onChange={(e) => updateLog(student.id, { note: e.target.value })}
                     />
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                   <button 
                      onClick={() => sendWhatsApp(log, student)}
                      className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-white font-medium transition-all shadow-md active:scale-95 ${
                        log.isSent ? 'bg-green-600 hover:bg-green-700' : 'bg-primary-600 hover:bg-primary-700'
                      }`}
                   >
                      <Send className="w-4 h-4" /> 
                      {log.isSent ? 'Kirim Ulang WA' : 'Kirim WA ke Wali Murid'}
                   </button>
                </div>
              </div>
            </div>
          );
        })}

        {students.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
            <AlertCircle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">Belum ada data siswa.</p>
            <p className="text-sm text-gray-400">Silakan masuk ke menu Data Siswa untuk menambahkan.</p>
          </div>
        )}
      </div>

      {/* Bulk Send Modal */}
      {isBulkMode && students.length > 0 && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-gray-900">Kirim Laporan Masal</h3>
                    <button onClick={closeBulkMode} className="p-1 hover:bg-gray-100 rounded-full">
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2 mb-6 overflow-hidden">
                    <div 
                        className="bg-green-500 h-2 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${((bulkIndex + 1) / students.length) * 100}%` }}
                    ></div>
                </div>

                <div className="text-center mb-8">
                    <p className="text-gray-500 text-sm mb-1 font-medium tracking-wide uppercase">
                        Antrean Ke-{bulkIndex + 1} dari {students.length}
                    </p>
                    <h4 className="text-2xl font-bold text-gray-900 mb-2">{getCurrentBulkStudent()?.name}</h4>
                    <div className="flex items-center justify-center gap-2">
                        <span className="text-sm text-gray-500">Status Laporan:</span>
                        {getCurrentBulkLog()?.isSent 
                            ? <span className="text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded text-sm">Sudah Terkirim</span> 
                            : <span className="text-orange-500 font-bold bg-orange-50 px-2 py-0.5 rounded text-sm">Belum Terkirim</span>
                        }
                    </div>
                </div>

                <div className="space-y-3">
                    <button 
                        onClick={handleBulkSendCurrent}
                        className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 text-lg shadow-lg shadow-green-200 transition-all active:scale-95"
                    >
                        <Send className="w-5 h-5" /> 
                        {getCurrentBulkLog()?.isSent ? 'Kirim Ulang & Lanjut' : 'Buka WhatsApp & Kirim'}
                    </button>
                    
                    <button 
                        onClick={nextBulkStudent}
                        className="w-full py-3 bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl font-medium flex items-center justify-center gap-2"
                    >
                        Lewati Siswa Ini <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
                
                <p className="text-xs text-center text-gray-400 mt-6">
                    Tips: Setelah WhatsApp terbuka, tekan tombol kirim di aplikasi WA, lalu kembali ke sini untuk siswa berikutnya.
                </p>
            </div>
        </div>
      )}
    </div>
  );
};

export default JournalEntry;