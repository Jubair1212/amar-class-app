import React, { useState, useEffect } from "react";

// কম্বাইন্ড ভার্সন: প্রথম কোডের সিম্পল রুটিন + দ্বিতীয় কোডের উন্নত ফিচার
export default function AmarClassShohokari() {
  const todayKey = (d = new Date()) => d.toISOString().slice(0, 10);

  const [date, setDate] = useState(todayKey());
  const [subject, setSubject] = useState("");
  const [classTime, setClassTime] = useState("");
  const [homework, setHomework] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [entries, setEntries] = useState([]);
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState(null);

  // প্রথম কোড থেকে: আজ/কালের রুটিন
  const [routine, setRoutine] = useState(() => {
    const saved = localStorage.getItem("routine");
    return saved ? JSON.parse(saved) : {};
  });
  const [day, setDay] = useState("");
  const [classList, setClassList] = useState("");
  const [today, setToday] = useState("");

  useEffect(() => {
    const now = new Date();
    const options = { weekday: "long" };
    const currentDay = now.toLocaleDateString("bn-BD", options);
    setToday(currentDay);
  }, []);

  useEffect(() => {
    localStorage.setItem("routine", JSON.stringify(routine));
  }, [routine]);

  const handleAddRoutine = () => {
    if (day && classList) {
      setRoutine({ ...routine, [day]: classList });
      setDay("");
      setClassList("");
    }
  };

  const todayClass = routine[today] || "আজ কোনো ক্লাস নেই 😴";
  const tomorrowIndex = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"].indexOf(today);
  const nextDay = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"][(tomorrowIndex + 1) % 7];
  const tomorrowClass = routine[nextDay] || "কালও কোনো ক্লাস নেই 😎";

  // দ্বিতীয় কোড থেকে: উন্নত ফিচার
  useEffect(() => {
    const raw = localStorage.getItem("amar_class_entries_v1");
    if (raw) setEntries(JSON.parse(raw));
  }, []);

  useEffect(() => {
    localStorage.setItem("amar_class_entries_v1", JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').then(() => console.log('SW registered'));
    }
  }, []);

  function addOrUpdateEntry(e) {
    e.preventDefault();
    if (!subject.trim()) return setNotice("বিষয় লিখো");
    if (dueDate && dueDate < todayKey()) return setNotice("জমাদানের তারিখ ভবিষ্যতে হতে হবে");

    const entryData = {
      date,
      subject: subject.trim(),
      classTime: classTime || "--",
      homework: homework.trim() || "",
      dueDate: dueDate || "",
      done: false,
    };

    if (editingId) {
      setEntries(entries.map(x => x.id === editingId ? { ...x, ...entryData } : x));
      setEditingId(null);
    } else {
      const newEntry = { id: Date.now(), ...entryData };
      setEntries([newEntry, ...entries]);
    }
    setSubject(""); setClassTime(""); setHomework(""); setDueDate(""); setNotice("");
  }

  function toggleDone(id) {
    setEntries(entries.map(x => x.id === id ? { ...x, done: !x.done } : x));
  }

  function removeEntry(id) {
    if (!confirm('মুছতে চাও?')) return;
    setEntries(entries.filter(x => x.id !== id));
  }

  function editEntry(id) {
    const entry = entries.find(x => x.id === id);
    if (entry) {
      setDate(entry.date);
      setSubject(entry.subject);
      setClassTime(entry.classTime === "--" ? "" : entry.classTime);
      setHomework(entry.homework);
      setDueDate(entry.dueDate);
      setEditingId(id);
    }
  }

  function exportData() {
    const dataStr = JSON.stringify(entries, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'amar_class_data.json';
    link.click();
  }

  function importData(e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          setEntries(data);
          setNotice("ডাটা ইমপোর্ট হয়েছে!");
        } catch {
          setNotice("অবৈধ ফাইল");
        }
      };
      reader.readAsText(file);
    }
  }

  function entriesFor(d) {
    return entries.filter(x => x.date === d).sort((a, b) => a.classTime.localeCompare(b.classTime));
  }

  function upcomingList() {
    const now = new Date();
    const next7 = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      next7.push(todayKey(d));
    }
    return entries.filter(x => next7.includes(x.date) || (x.dueDate && x.dueDate >= todayKey() && x.dueDate <= todayKey(new Date(Date.now() + 7 * 24 * 3600 * 1000))));
  }

  function aiSuggestion() {
    const pendingWithDue = entries.filter(x => !x.done && x.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    if (pendingWithDue.length) {
      const first = pendingWithDue[0];
      return `প্রস্তাব: '${first.subject}' — হোমওয়ার্ক: ${first.homework || 'নির্দিষ্ট নেই'} — জমা: ${first.dueDate} (প্রায়োরিটি: উচ্চ)`;
    }
    const todayPending = entries.filter(x => x.date === todayKey() && !x.done);
    if (todayPending.length) {
      return `আজকের এক্ষণকার কাজগুলি: ${todayPending.slice(0, 3).map(x => x.subject + ' (' + (x.homework || 'কোনো হোমওয়ার্ক নেই') + ')').join(' , ')}`;
    }
    return 'ভালো কাজ করছো! আজ কোনো জরুরি টাস্ক নেই — বিশ্রাম নাও বা পরের দিনের পড়া প্রস্তুত করে নাও।';
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 font-sans">
      <div className="max-w-2xl mx-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-bold">📘 আমার ক্লাস সহকারী</h1>
          <p className="text-sm text-slate-600">প্রতিদিন লিখো — অ্যাপ তোমাকে বলে দেবে কী করতে হবে। (বাংলায়)</p>
        </header>

        {/* প্রথম কোডের সেকশন: সিম্পল রুটিন */}
        <section className="bg-white p-4 rounded-xl shadow-sm mb-6">
          <h3>রুটিন যোগ করো (সিম্পল ভিউ)</h3>
          <input placeholder="দিন লিখো (যেমন: সোমবার)" value={day} onChange={(e) => setDay(e.target.value)} className="w-full border p-2 rounded mb-2" />
          <input placeholder="ক্লাস বা পড়া লিখো" value={classList} onChange={(e) => setClassList(e.target.value)} className="w-full border p-2 rounded mb-2" />
          <button onClick={handleAddRoutine} className="px-4 py-2 bg-blue-600 text-white rounded">যোগ করো</button>
          <div className="mt-4">
            <h4>📅 আজ ({today})</h4>
            <p>{todayClass}</p>
            <h4>🔮 আগামীকাল ({nextDay})</h4>
            <p>{tomorrowClass}</p>
          </div>
        </section>

        {/* দ্বিতীয় কোডের সেকশন: উন্নত ফর্ম */}
        <section className="bg-white p-4 rounded-xl shadow-sm mb-6">
          <form onSubmit={addOrUpdateEntry} className="space-y-3">
            <div className="flex gap-2 flex-wrap">
              <label className="flex-1 min-w-0">
                <div className="text-xs text-slate-500">তারিখ</div>
                <input value={date} onChange={e => setDate(e.target.value)} type="date" className="w-full border p-2 rounded" />
              </label>
              <label className="w-36">
                <div className="text-xs text-slate-500">সময় (ঐচ্ছিক)</div>
                <input value={classTime} onChange={e => setClassTime(e.target.value)} placeholder="09:00" className="w-full border p-2 rounded" />
              </label>
            </div>
            <div>
              <