"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { supabase } from "@/lib/supabase";

// Shift type interface with hex codes for guaranteed color rendering
interface ShiftType {
  id: string;
  label: string;
  bgHex: string;
  textHex: string;
  borderHex: string;
  printClass: string;
}

// Employee interface
interface Employee {
  id: string;
  name: string;
  schedule: {
    [day: string]: string; // day -> shift.id
  };
}

const DAYS = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];

// Default Shift Types - exact hex colors matching screenshot
const DEFAULT_SHIFT_TYPES: ShiftType[] = [
  {
    id: "PAGI",
    label: "PAGI",
    bgHex: "#e0f2fe", // Sky 100
    textHex: "#0369a1", // Sky 700
    borderHex: "#bae6fd", // Sky 200
    printClass: "print-bg-pagi"
  },
  {
    id: "MALAM",
    label: "MALAM",
    bgHex: "#f1f5f9", // Slate 100
    textHex: "#334155", // Slate 700
    borderHex: "#e2e8f0", // Slate 200
    printClass: "print-bg-malam"
  },
  {
    id: "OFF",
    label: "OFF",
    bgHex: "#ffe4e6", // Rose 100
    textHex: "#be123c", // Rose 700
    borderHex: "#fecdd3", // Rose 200
    printClass: "print-bg-off"
  }
];

// Presets for Custom Shift Color schemes - beautiful solid pastel hex values
const SHIFT_COLOR_PRESETS = [
  {
    name: "Emerald",
    bgHex: "#d1fae5", // Emerald 100
    textHex: "#047857", // Emerald 700
    borderHex: "#a7f3d0", // Emerald 200
    printClass: "bg-[#d1fae5] text-[#047857]"
  },
  {
    name: "Amber",
    bgHex: "#fef3c7", // Amber 100
    textHex: "#b45309", // Amber 700
    borderHex: "#fde68a", // Amber 200
    printClass: "bg-[#fef3c7] text-[#b45309]"
  },
  {
    name: "Violet",
    bgHex: "#ede9fe", // Violet 100
    textHex: "#6d28d9", // Violet 700
    borderHex: "#ddd6fe", // Violet 200
    printClass: "bg-[#ede9fe] text-[#6d28d9]"
  },
  {
    name: "Fuchsia",
    bgHex: "#fae8ff", // Fuchsia 100
    textHex: "#a21caf", // Fuchsia 700
    borderHex: "#f5d0fe", // Fuchsia 200
    printClass: "bg-[#fae8ff] text-[#a21caf]"
  },
  {
    name: "Orange",
    bgHex: "#ffedd5", // Orange 100
    textHex: "#c2410c", // Orange 700
    borderHex: "#fed7aa", // Orange 200
    printClass: "bg-[#ffedd5] text-[#c2410c]"
  }
];

// Initial Data matching the screenshot
const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: "emp-1",
    name: "REVA",
    schedule: {
      SENIN: "PAGI",
      SELASA: "MALAM",
      RABU: "OFF",
      KAMIS: "MALAM",
      JUMAT: "OFF",
      SABTU: "PAGI",
      MINGGU: "OFF"
    }
  },
  {
    id: "emp-2",
    name: "BUNGA",
    schedule: {
      SENIN: "MALAM",
      SELASA: "OFF",
      RABU: "PAGI",
      KAMIS: "MALAM",
      JUMAT: "OFF",
      SABTU: "MALAM",
      MINGGU: "OFF"
    }
  },
  {
    id: "emp-3",
    name: "WULAN",
    schedule: {
      SENIN: "MALAM",
      SELASA: "OFF",
      RABU: "MALAM",
      KAMIS: "OFF",
      JUMAT: "PAGI",
      SABTU: "MALAM",
      MINGGU: "OFF"
    }
  },
  {
    id: "emp-4",
    name: "TIARA",
    schedule: {
      SENIN: "OFF",
      SELASA: "PAGI",
      RABU: "MALAM",
      KAMIS: "OFF",
      JUMAT: "MALAM",
      SABTU: "OFF",
      MINGGU: "PAGI"
    }
  },
  {
    id: "emp-5",
    name: "SABRINA",
    schedule: {
      SENIN: "OFF",
      SELASA: "MALAM",
      RABU: "OFF",
      KAMIS: "PAGI",
      JUMAT: "MALAM",
      SABTU: "OFF",
      MINGGU: "MALAM"
    }
  }
];

export default function Home() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [shiftTypes, setShiftTypes] = useState<ShiftType[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSupabaseMode, setIsSupabaseMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Custom Shift Creator states
  const [showShiftCreator, setShowShiftCreator] = useState(false);
  const [newShiftLabel, setNewShiftLabel] = useState("");
  const [selectedColorPreset, setSelectedColorPreset] = useState(0);

  // Active Dropdowns state
  const [activeShiftDropdown, setActiveShiftDropdown] = useState<{
    employeeId: string;
    day: string;
  } | null>(null);

  const [activeNameEdit, setActiveNameEdit] = useState<string | null>(null);
  const [tempNameText, setTempNameText] = useState("");

  const editInputRef = useRef<HTMLInputElement>(null);

  // Initialize data on component mount (detect environment)
  useEffect(() => {
    const dbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const dbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const hasSupabase = dbUrl && dbUrl !== "" && dbKey && dbKey !== "";

    async function initData() {
      if (hasSupabase) {
        try {
          // 1. Fetch shift types from Supabase
          const { data: shifts, error: shiftErr } = await supabase
            .from("shift_types")
            .select("*");
          
          // 2. Fetch employees from Supabase ordered by created_at and id
          const { data: emps, error: empErr } = await supabase
            .from("employees")
            .select("*")
            .order("created_at", { ascending: true })
            .order("id", { ascending: true });

          if (shiftErr || empErr) {
            console.warn("Gagal terhubung dengan Supabase API, menggunakan LocalStorage fallback:", shiftErr || empErr);
            loadLocalFallback();
            return;
          }

          setIsSupabaseMode(true);

          if (shifts && shifts.length > 0) {
            const mappedShifts: ShiftType[] = shifts.map((s: any) => ({
              id: s.id,
              label: s.label,
              bgHex: s.bg_hex,
              textHex: s.text_hex,
              borderHex: s.border_hex,
              printClass: s.print_class
            }));
            setShiftTypes(mappedShifts);
          } else {
            // Seed default shifts to Supabase
            const dbShifts = DEFAULT_SHIFT_TYPES.map((s) => ({
              id: s.id,
              label: s.label,
              bg_hex: s.bgHex,
              text_hex: s.textHex,
              border_hex: s.borderHex,
              print_class: s.printClass
            }));
            await supabase.from("shift_types").insert(dbShifts);
            setShiftTypes(DEFAULT_SHIFT_TYPES);
          }

          if (emps && emps.length > 0) {
            setEmployees(emps);
          } else {
            // Seed default employees to Supabase
            await supabase.from("employees").insert(INITIAL_EMPLOYEES);
            setEmployees(INITIAL_EMPLOYEES);
          }
        } catch (err) {
          console.warn("Koneksi Supabase error, menggunakan LocalStorage fallback:", err);
          loadLocalFallback();
        } finally {
          setIsLoading(false);
        }
      } else {
        loadLocalFallback();
        setIsLoading(false);
      }
    }

    function loadLocalFallback() {
      setIsSupabaseMode(false);
      const savedEmployees = localStorage.getItem("schedule_employees");
      const savedShifts = localStorage.getItem("schedule_shift_types");

      if (savedEmployees) {
        setEmployees(JSON.parse(savedEmployees));
      } else {
        setEmployees(INITIAL_EMPLOYEES);
      }

      if (savedShifts) {
        try {
          const parsed = JSON.parse(savedShifts);
          if (parsed.length > 0 && parsed[0].bgHex !== undefined) {
            setShiftTypes(parsed);
          } else {
            setShiftTypes(DEFAULT_SHIFT_TYPES);
          }
        } catch (err) {
          setShiftTypes(DEFAULT_SHIFT_TYPES);
        }
      } else {
        setShiftTypes(DEFAULT_SHIFT_TYPES);
      }
    }

    initData();
  }, []);

  // Save to localStorage (Local mode fallback only)
  const saveState = (updatedEmployees: Employee[], updatedShifts: ShiftType[]) => {
    localStorage.setItem("schedule_employees", JSON.stringify(updatedEmployees));
    localStorage.setItem("schedule_shift_types", JSON.stringify(updatedShifts));
  };

  // Add Employee
  const handleAddEmployee = async () => {
    const newId = `emp-${Date.now()}`;
    const newEmp: Employee = {
      id: newId,
      name: "KARYAWAN BARU",
      schedule: DAYS.reduce((acc, day) => {
        acc[day] = "OFF";
        return acc;
      }, {} as { [key: string]: string })
    };

    if (isSupabaseMode) {
      const { error } = await supabase.from("employees").insert([newEmp]);
      if (error) {
        alert("Gagal menambahkan karyawan ke Supabase: " + error.message);
        return;
      }
    }

    const updated = [...employees, newEmp];
    setEmployees(updated);
    if (!isSupabaseMode) {
      saveState(updated, shiftTypes);
    }

    // Auto-open edit mode for the newly added employee
    setActiveNameEdit(newId);
    setTempNameText("KARYAWAN BARU");
    
    // Focus after render
    setTimeout(() => {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }, 50);
  };

  // Delete Employee
  const handleDeleteEmployee = async (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus karyawan ini?")) {
      if (isSupabaseMode) {
        const { error } = await supabase.from("employees").delete().eq("id", id);
        if (error) {
          alert("Gagal menghapus karyawan dari Supabase: " + error.message);
          return;
        }
      }

      const updated = employees.filter((emp) => emp.id !== id);
      setEmployees(updated);
      if (!isSupabaseMode) {
        saveState(updated, shiftTypes);
      }
      setActiveNameEdit(null);
    }
  };

  // Save Employee Name Change
  const handleSaveName = async (id: string) => {
    const trimmed = tempNameText.trim().toUpperCase();
    if (!trimmed) return;

    if (isSupabaseMode) {
      const { error } = await supabase
        .from("employees")
        .update({ name: trimmed })
        .eq("id", id);
      if (error) {
        alert("Gagal menyimpan nama ke Supabase: " + error.message);
        return;
      }
    }

    const updated = employees.map((emp) => {
      if (emp.id === id) {
        return { ...emp, name: trimmed };
      }
      return emp;
    });

    setEmployees(updated);
    if (!isSupabaseMode) {
      saveState(updated, shiftTypes);
    }
    setActiveNameEdit(null);
  };

  // Update a single cell's shift
  const handleUpdateShift = async (employeeId: string, day: string, shiftId: string) => {
    const target = employees.find((e) => e.id === employeeId);
    if (!target) return;

    const updatedSchedule = { ...target.schedule, [day]: shiftId };

    if (isSupabaseMode) {
      const { error } = await supabase
        .from("employees")
        .update({ schedule: updatedSchedule })
        .eq("id", employeeId);
      if (error) {
        alert("Gagal memperbarui shift ke Supabase: " + error.message);
        return;
      }
    }

    const updated = employees.map((emp) => {
      if (emp.id === employeeId) {
        return { ...emp, schedule: updatedSchedule };
      }
      return emp;
    });

    setEmployees(updated);
    if (!isSupabaseMode) {
      saveState(updated, shiftTypes);
    }
    setActiveShiftDropdown(null);
  };

  // Reset to default settings
  const handleResetData = async () => {
    if (confirm("Apakah Anda yakin ingin meriset jadwal ke data awal? Semua perubahan kustom Anda akan terhapus.")) {
      if (isSupabaseMode) {
        // Clear all and re-insert initial values
        const { error: delEmpErr } = await supabase.from("employees").delete().neq("id", "");
        const { error: insEmpErr } = await supabase.from("employees").insert(INITIAL_EMPLOYEES);

        const { error: delShiftErr } = await supabase.from("shift_types").delete().neq("id", "");
        
        const dbShifts = DEFAULT_SHIFT_TYPES.map((s) => ({
          id: s.id,
          label: s.label,
          bg_hex: s.bgHex,
          text_hex: s.textHex,
          border_hex: s.borderHex,
          print_class: s.printClass
        }));
        const { error: insShiftErr } = await supabase.from("shift_types").insert(dbShifts);

        if (delEmpErr || insEmpErr || delShiftErr || insShiftErr) {
          alert("Gagal meriset data Supabase. Pastikan RLS dinonaktifkan atau diizinkan.");
          return;
        }

        setShiftTypes(DEFAULT_SHIFT_TYPES);
      }

      setEmployees(INITIAL_EMPLOYEES);
      if (!isSupabaseMode) {
        setShiftTypes(DEFAULT_SHIFT_TYPES);
        localStorage.setItem("schedule_employees", JSON.stringify(INITIAL_EMPLOYEES));
        localStorage.setItem("schedule_shift_types", JSON.stringify(DEFAULT_SHIFT_TYPES));
      }
    }
  };

  // Clear all data
  const handleClearAll = async () => {
    if (confirm("Apakah Anda yakin ingin menghapus seluruh daftar karyawan?")) {
      if (isSupabaseMode) {
        const { error } = await supabase.from("employees").delete().neq("id", "");
        if (error) {
          alert("Gagal menghapus data dari Supabase: " + error.message);
          return;
        }
      }

      setEmployees([]);
      if (!isSupabaseMode) {
        saveState([], shiftTypes);
      }
    }
  };

  // Randomize schedule for all employees matching the rules:
  // - Exactly 4 days working, 3 days OFF
  // - Working days must contain at least 1 PAGI and 1 MALAM (no full PAGI or full MALAM)
  const handleRandomizeSchedule = async () => {
    const updatedEmployees = employees.map((emp) => {
      // 1. Shuffle the 7 days of the week
      const shuffledDays = [...DAYS].sort(() => Math.random() - 0.5);
      
      // 2. Select 3 days to be OFF, and remaining 4 days to be working
      const offDays = shuffledDays.slice(0, 3);
      const workingDays = shuffledDays.slice(3); // Exactly 4 days

      // 3. Prepare shifts: must have at least one PAGI and at least one MALAM
      const workingShifts: string[] = ["PAGI", "MALAM"];
      
      // The other 2 working days are randomly assigned either PAGI or MALAM
      for (let i = 0; i < 2; i++) {
        workingShifts.push(Math.random() < 0.5 ? "PAGI" : "MALAM");
      }

      // Shuffle the 4 shifts so their distribution is random
      const shuffledShifts = workingShifts.sort(() => Math.random() - 0.5);

      // 4. Construct the schedule map
      const newSchedule: { [day: string]: string } = {};
      offDays.forEach((day) => {
        newSchedule[day] = "OFF";
      });
      workingDays.forEach((day, index) => {
        newSchedule[day] = shuffledShifts[index];
      });

      return {
        ...emp,
        schedule: newSchedule
      };
    });

    if (isSupabaseMode) {
      // Bulk update schedules in Supabase
      const promises = updatedEmployees.map((emp) =>
        supabase
          .from("employees")
          .update({ schedule: emp.schedule })
          .eq("id", emp.id)
      );
      const results = await Promise.all(promises);
      const failed = results.find((r) => r.error);
      if (failed) {
        alert("Gagal melakukan pengacakan jadwal di Supabase: " + failed.error?.message);
        return;
      }
    }

    setEmployees(updatedEmployees);
    if (!isSupabaseMode) {
      saveState(updatedEmployees, shiftTypes);
    }
  };

  // Create new Custom Shift Type
  const handleCreateShiftType = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = newShiftLabel.trim().toUpperCase().replace(/\s+/g, "_");
    if (!id || shiftTypes.some((s) => s.id === id)) {
      alert("Nama shift tidak valid atau sudah ada.");
      return;
    }

    const preset = SHIFT_COLOR_PRESETS[selectedColorPreset];
    const newShift: ShiftType = {
      id,
      label: newShiftLabel.trim().toUpperCase(),
      bgHex: preset.bgHex,
      textHex: preset.textHex,
      borderHex: preset.borderHex,
      printClass: preset.printClass
    };

    if (isSupabaseMode) {
      const dbShift = {
        id: newShift.id,
        label: newShift.label,
        bg_hex: newShift.bgHex,
        text_hex: newShift.textHex,
        border_hex: newShift.borderHex,
        print_class: newShift.printClass
      };
      const { error } = await supabase.from("shift_types").insert([dbShift]);
      if (error) {
        alert("Gagal menambahkan shift ke Supabase: " + error.message);
        return;
      }
    }

    const updatedShifts = [...shiftTypes, newShift];
    setShiftTypes(updatedShifts);
    if (!isSupabaseMode) {
      saveState(employees, updatedShifts);
    }

    setNewShiftLabel("");
    setShowShiftCreator(false);
  };

  // Delete a custom shift type
  const handleDeleteShiftType = async (shiftId: string) => {
    if (["PAGI", "MALAM", "OFF"].includes(shiftId)) {
      alert("Shift utama (PAGI, MALAM, OFF) tidak dapat dihapus.");
      return;
    }

    if (
      confirm(
        `Apakah Anda yakin ingin menghapus shift ${shiftId}? Karyawan dengan shift ini akan otomatis diubah ke OFF.`
      )
    ) {
      const updatedShifts = shiftTypes.filter((s) => s.id !== shiftId);
      const updatedEmployees = employees.map((emp) => {
        const newSchedule = { ...emp.schedule };
        DAYS.forEach((day) => {
          if (newSchedule[day] === shiftId) {
            newSchedule[day] = "OFF";
          }
        });
        return { ...emp, schedule: newSchedule };
      });

      if (isSupabaseMode) {
        const { error: delShiftErr } = await supabase.from("shift_types").delete().eq("id", shiftId);
        if (delShiftErr) {
          alert("Gagal menghapus shift di Supabase: " + delShiftErr.message);
          return;
        }

        const promises = updatedEmployees.map((emp) =>
          supabase.from("employees").update({ schedule: emp.schedule }).eq("id", emp.id)
        );
        await Promise.all(promises);
      }

      setShiftTypes(updatedShifts);
      setEmployees(updatedEmployees);
      if (!isSupabaseMode) {
        saveState(updatedEmployees, updatedShifts);
      }
    }
  };

  // Filtered employees list based on search bar
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) =>
      emp.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [employees, searchQuery]);

  // Statistics calculation
  const stats = useMemo(() => {
    const counts: { [shiftId: string]: number } = {};
    shiftTypes.forEach((s) => {
      counts[s.id] = 0;
    });

    employees.forEach((emp) => {
      DAYS.forEach((day) => {
        const shift = emp.schedule[day];
        if (shift && counts[shift] !== undefined) {
          counts[shift]++;
        } else if (shift) {
          counts[shift] = 1;
        }
      });
    });

    return counts;
  }, [employees, shiftTypes]);

  // Scheduling assistance / validations
  const alerts = useMemo(() => {
    const list: string[] = [];

    employees.forEach((emp) => {
      // 1. Check if employee has 0 OFF days
      let offDays = 0;
      DAYS.forEach((day) => {
        if (emp.schedule[day] === "OFF") offDays++;
      });
      if (offDays === 0) {
        list.push(`⚠️ **${emp.name}** bekerja sepanjang minggu tanpa hari libur (OFF).`);
      }

      // 2. Check if employee has 3 or more consecutive MALAM shifts
      let consecutiveMalam = 0;
      let maxConsecutiveMalam = 0;
      DAYS.forEach((day) => {
        if (emp.schedule[day] === "MALAM") {
          consecutiveMalam++;
          if (consecutiveMalam > maxConsecutiveMalam) {
            maxConsecutiveMalam = consecutiveMalam;
          }
        } else {
          consecutiveMalam = 0;
        }
      });
      if (maxConsecutiveMalam >= 3) {
        list.push(`🚨 **${emp.name}** memiliki shift MALAM berurutan sebanyak ${maxConsecutiveMalam} kali (risiko kelelahan).`);
      }
    });

    // 3. Check if any day has no PAGI or MALAM shifts (undermanned)
    DAYS.forEach((day) => {
      let workingCount = 0;
      employees.forEach((emp) => {
        const shift = emp.schedule[day];
        if (shift && shift !== "OFF") {
          workingCount++;
        }
      });
      if (workingCount === 0 && employees.length > 0) {
        list.push(`⚠️ Hari **${day}** tidak memiliki karyawan yang bertugas (kosong).`);
      }
    });

    return list;
  }, [employees]);

  // Click handler helpers
  const openNameEdit = (id: string, name: string) => {
    setActiveNameEdit(id);
    setTempNameText(name);
    setTimeout(() => {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }, 50);
  };

  return (
    <div className="flex-1 w-full min-h-screen bg-slate-50/30 p-2 md:p-8 flex flex-col items-center">
      {/* Soft gradient accent */}
      <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-b from-blue-500/5 to-transparent pointer-events-none -z-10" />

      {/* Main Container */}
      <div className="w-full max-w-7xl flex flex-col gap-4 md:gap-6 print-container">
        
        {/* Supabase Connection Alert / Banner */}
        {!isLoading && !isSupabaseMode && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs text-blue-700 font-semibold no-print shadow-sm">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Mode Lokal Aktif: Silakan isi kredensial di berkas <code className="bg-blue-100/80 px-1.5 py-0.5 rounded text-blue-800 font-mono">.env.local</code> untuk menyambungkan ke Supabase Cloud Database secara real-time.</span>
            </div>
          </div>
        )}
        {!isLoading && isSupabaseMode && (
          <div className="bg-emerald-50 border border-emerald-250 rounded-xl p-3.5 flex items-center gap-2 text-xs text-emerald-700 font-semibold no-print shadow-sm">
            <svg className="w-5 h-5 text-emerald-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span>Terhubung dengan Supabase Cloud Database secara real-time!</span>
          </div>
        )}

        {/* Header Section */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 glass-panel p-4 md:p-6 rounded-xl border border-slate-200">
          <div>
            <h1 className="text-lg md:text-2xl font-extrabold tracking-tight text-[#1a365d]">
              JADWAL TIM KERJA SEMINGGU (SENIN – MINGGU)
            </h1>
            <p className="text-[11px] md:text-sm text-slate-500 mt-1 font-semibold">
              Skema warna yang dioptimalkan untuk membedakan Shift Pagi, Shift Malam, dan Hari Libur (OFF)
            </p>
          </div>

          {/* Shift Type Legend */}
          <div className="flex flex-wrap items-center gap-1.5 md:gap-2.5 text-[10px] md:text-xs font-bold no-print">
            {shiftTypes.map((shift) => (
              <div
                key={shift.id}
                style={{
                  backgroundColor: shift.bgHex,
                  color: shift.textHex,
                  borderColor: shift.borderHex
                }}
                className="flex items-center gap-1 md:gap-1.5 px-2 md:px-3 py-1.5 rounded-lg border shadow-sm font-bold"
              >
                <span>{shift.label}</span>
                {!["PAGI", "MALAM", "OFF"].includes(shift.id) && (
                  <button
                    onClick={() => handleDeleteShiftType(shift.id)}
                    className="hover:text-red-600 transition-colors ml-1 font-black"
                    title={`Hapus shift ${shift.label}`}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={() => setShowShiftCreator(true)}
              className="px-2 md:px-3 py-1.5 rounded-lg border border-dashed border-slate-300 hover:border-blue-400 text-slate-500 hover:text-blue-500 bg-white transition-all cursor-pointer shadow-sm hover:shadow"
            >
              + Shift
            </button>
          </div>
        </header>

        {/* Custom Shift Creator Dialog Overlay */}
        {showShiftCreator && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/20 backdrop-blur-sm p-4 no-print animate-fade-in">
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xl max-w-sm w-full flex flex-col gap-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-lg">Buat Shift Kustom</h3>
                <button
                  onClick={() => setShowShiftCreator(false)}
                  className="text-slate-400 hover:text-slate-655 text-xl font-bold"
                >
                  &times;
                </button>
              </div>
              <form onSubmit={handleCreateShiftType} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">
                    NAMA SHIFT
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="misal: SIANG, SORE, LEMBUR"
                    value={newShiftLabel}
                    onChange={(e) => setNewShiftLabel(e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">
                    PILIH TEMA WARNA
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {SHIFT_COLOR_PRESETS.map((preset, index) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => setSelectedColorPreset(index)}
                        style={{
                          backgroundColor: preset.bgHex,
                          borderColor: preset.borderHex
                        }}
                        className={`flex flex-col items-center justify-center p-2 rounded-lg border text-center transition-all ${
                          selectedColorPreset === index
                            ? "ring-2 ring-blue-500 ring-offset-2"
                            : "opacity-75 hover:opacity-100"
                        }`}
                      >
                        <span style={{ color: preset.textHex }} className="text-[10px] font-bold">Aa</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg text-sm transition-colors cursor-pointer mt-2"
                >
                  Simpan Shift
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Toolbar Section (Search & Action Buttons) */}
        <section className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 md:gap-4 no-print">
          {/* Search Box */}
          <div className="relative w-full md:max-w-xs">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <svg
                className="w-4 h-4 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="11" cy="11" r="8" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Cari nama karyawan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 md:py-2 border border-slate-200 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-800 transition-all shadow-sm font-semibold placeholder:font-normal"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-655"
              >
                &times;
              </button>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 text-[11px] md:text-xs font-semibold w-full md:w-auto">
            <button
              onClick={handleAddEmployee}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-2.5 md:py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-sm hover:shadow cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Tambah Karyawan
            </button>

            <button
              onClick={handleRandomizeSchedule}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-2.5 md:py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all shadow-sm cursor-pointer hover:border-indigo-400 hover:text-indigo-700"
            >
              <svg className="w-4 h-4 text-indigo-655" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828L20 20M20 20H15M20 20V15M4 4L9.172 9.172M20 4L14.828 9.172M20 4H15M20 4V9M4 20L20 4" />
              </svg>
              Acak Jadwal
            </button>

            <button
              onClick={() => window.print()}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-2.5 md:py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all shadow-sm cursor-pointer"
            >
              <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4" />
              </svg>
              Cetak Jadwal
            </button>

            <button
              onClick={handleResetData}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-2.5 md:py-2 rounded-xl border border-slate-200 bg-white text-amber-600 hover:bg-amber-55 transition-all shadow-sm cursor-pointer"
              title="Reset ke Template Default"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3-3 3 3" />
              </svg>
              Reset Default
            </button>

            <button
              onClick={handleClearAll}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-2.5 md:py-2 rounded-xl border border-rose-250 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-all shadow-sm cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Hapus Semua
            </button>
          </div>
        </section>

        {/* Swipe indicator helper on mobile */}
        <div className="block md:hidden text-center text-[10px] text-slate-400 font-bold animate-pulse no-print">
          ← Geser tabel ke kanan/kiri untuk melihat jadwal lengkap →
        </div>

        {/* Schedule Table Section */}
        <main className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden relative">
          
          {/* Dropdown Backdrop to close on clicking outside */}
          {(activeShiftDropdown || activeNameEdit) && (
            <div
              className="fixed inset-0 z-30 cursor-default no-print"
              onClick={() => {
                setActiveShiftDropdown(null);
                setActiveNameEdit(null);
              }}
            />
          )}

          <div className="overflow-x-auto custom-scrollbar">
            {isLoading ? (
              <div className="py-24 text-center text-slate-400 font-bold text-sm animate-pulse">
                Menghubungkan ke Database...
              </div>
            ) : (
              <table className="w-full min-w-[850px] border-collapse text-left text-sm text-slate-700">
                
                {/* Table Header */}
                <thead>
                  <tr className="bg-[#1e3a8a] text-white border-b border-blue-900">
                    {/* Frozen Header Column on mobile */}
                    <th className="py-3.5 px-5 font-bold tracking-wider w-[180px] border-r border-[#1e3a8a]/20 sticky left-0 bg-[#1e3a8a] z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.15)]">
                      NAMA TIM
                    </th>
                    {DAYS.map((day) => (
                      <th key={day} className="py-3.5 px-2 font-bold text-center tracking-wider w-[100px] border-r border-[#1e3a8a]/20 last:border-r-0">
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* Table Body */}
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        {searchQuery ? "Tidak ada karyawan yang cocok dengan pencarian." : "Belum ada karyawan. Klik 'Tambah Karyawan' untuk memulai."}
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const rowIndex = filteredEmployees.findIndex((e) => e.id === emp.id);
                      // Open upward for the bottom two rows to prevent overflow clipping
                      const isBottomRow = filteredEmployees.length > 2 && rowIndex >= filteredEmployees.length - 2;

                      return (
                        <tr
                          key={emp.id}
                          className="hover:bg-slate-50/50 transition-all group"
                        >
                          {/* Frozen Name Column on mobile */}
                          <td className="py-3 px-5 font-bold border-r border-slate-200 relative select-none sticky left-0 bg-white group-hover:bg-slate-50/60 transition-colors z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                            {activeNameEdit === emp.id ? (
                              /* Rename overlay / input */
                              <div className="absolute inset-0 bg-white z-40 px-3 flex items-center justify-between gap-1.5 border-r border-slate-200">
                                <input
                                  ref={editInputRef}
                                  type="text"
                                  value={tempNameText}
                                  onChange={(e) => setTempNameText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") handleSaveName(emp.id);
                                    if (e.key === "Escape") setActiveNameEdit(null);
                                  }}
                                  className="w-full px-2.5 py-1 border border-blue-500 rounded-lg bg-slate-50 text-slate-900 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                                <div className="flex items-center gap-0.5">
                                  {/* Confirm checkmark */}
                                  <button
                                    onClick={() => handleSaveName(emp.id)}
                                    className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors"
                                    title="Simpan"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                  </button>
                                  {/* Delete Employee button */}
                                  <button
                                    onClick={() => handleDeleteEmployee(emp.id)}
                                    className="p-1 text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                                    title="Hapus Karyawan"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              /* Interactive employee name */
                              <div
                                onClick={() => openNameEdit(emp.id, emp.name)}
                                className="flex items-center justify-between cursor-pointer text-slate-800 hover:text-blue-600 select-none group/name"
                              >
                                <span className="uppercase tracking-wide text-xs font-extrabold py-1.5">
                                  {emp.name}
                                </span>
                                <span className="opacity-0 group-hover/name:opacity-100 transition-opacity p-1 text-slate-400">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                  </svg>
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Day Columns */}
                          {DAYS.map((day) => {
                            const shiftId = emp.schedule[day] || "OFF";
                            const shift = shiftTypes.find((s) => s.id === shiftId) || {
                              id: shiftId,
                              label: shiftId,
                              bgHex: "#ffffff",
                              textHex: "#64748b",
                              borderHex: "#cbd5e1",
                              printClass: ""
                            };

                            const isDropdownOpen =
                              activeShiftDropdown?.employeeId === emp.id &&
                              activeShiftDropdown?.day === day;

                            return (
                              <td
                                key={day}
                                className="p-1.5 text-center align-middle border-r border-slate-200 last:border-r-0 relative"
                              >
                                {/* Interactive cell container with guaranteed inline styles */}
                                <div
                                  onClick={() =>
                                    setActiveShiftDropdown(
                                      isDropdownOpen ? null : { employeeId: emp.id, day }
                                    )
                                  }
                                  style={{
                                    backgroundColor: shift.bgHex,
                                    color: shift.textHex,
                                    borderColor: shift.borderHex
                                  }}
                                  className={`mx-auto w-[92px] py-2.5 rounded-lg border text-[11px] uppercase tracking-wider text-center cursor-pointer transition-all duration-100 select-none font-black shadow-sm hover:scale-[1.02] active:scale-[0.98] ${
                                    shift.printClass
                                  } ${
                                    isDropdownOpen ? "ring-2 ring-blue-500 shadow-md scale-[1.02]" : ""
                                  }`}
                                >
                                  {shift.label}
                                </div>

                                {/* Dropdown Overlay Menu - conditionally opens upwards/downwards */}
                                {isDropdownOpen && (
                                  <div
                                    style={{
                                      bottom: isBottomRow ? "calc(100% + 4px)" : "auto",
                                      top: isBottomRow ? "auto" : "calc(100% + 4px)"
                                    }}
                                    className="absolute left-1/2 -translate-x-1/2 w-[120px] bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-40 no-print animate-fade-in"
                                  >
                                    {shiftTypes.map((opt) => (
                                      <button
                                        key={opt.id}
                                        onClick={() => handleUpdateShift(emp.id, day, opt.id)}
                                        style={{
                                          color: opt.textHex
                                        }}
                                        className="w-full text-center px-2 py-2 text-[11px] font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer relative hover:bg-slate-50"
                                      >
                                        <span
                                          style={{
                                            backgroundColor: opt.bgHex,
                                            borderColor: opt.borderHex
                                          }}
                                          className="w-2.5 h-2.5 rounded-full inline-block border"
                                        ></span>
                                        <span>{opt.label}</span>
                                        {opt.id === shiftId && (
                                          <svg className="w-3.5 h-3.5 text-blue-650 absolute right-2" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                          </svg>
                                        )}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </main>

        {/* Dashboard Panels (Stats & Assistant warnings) */}
        {!isLoading && employees.length > 0 && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 no-print">
            
            {/* Shift Distribution Stats */}
            <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
              <h3 className="font-extrabold text-[#1a365d] text-xs md:text-sm tracking-wide uppercase mb-3 md:mb-4 flex items-center gap-2">
                <svg className="w-4.5 h-4.5 text-blue-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Distribusi Shift Mingguan
              </h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
                {/* Total employees card */}
                <div className="bg-slate-50 p-3 md:p-4 rounded-xl border border-slate-150 flex flex-col gap-1 shadow-sm">
                  <span className="text-slate-400 font-bold text-[9px] md:text-[10px] uppercase tracking-wider">TOTAL STAF</span>
                  <span className="text-xl md:text-2xl font-black text-slate-800">{employees.length}</span>
                </div>

                {/* Shifts count */}
                {shiftTypes.map((shift) => (
                  <div
                    key={shift.id}
                    className="bg-slate-50 p-3 md:p-4 rounded-xl border border-slate-150 flex flex-col gap-1 shadow-sm"
                  >
                    <span className="text-slate-500 font-bold text-[9px] md:text-[10px] uppercase tracking-wider">
                      SHIFT {shift.label}
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span
                        style={{ color: shift.textHex }}
                        className="text-xl md:text-2xl font-black"
                      >
                        {stats[shift.id] || 0}
                      </span>
                      <span className="text-[9px] md:text-[10px] text-slate-400 font-bold">kali</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Smart Alerts & Schedule Assistant */}
            <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
              <h3 className="font-extrabold text-[#1a365d] text-xs md:text-sm tracking-wide uppercase mb-3 md:mb-4 flex items-center gap-2">
                <svg className="w-4.5 h-4.5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                Analisis Asisten Jadwal
              </h3>

              <div className="flex flex-col gap-2 max-h-[140px] md:max-h-[160px] overflow-y-auto custom-scrollbar pr-1 flex-1">
                {alerts.length === 0 ? (
                  <div className="flex items-center gap-2 text-emerald-600 text-[11px] md:text-xs font-bold bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                    <span>✅ Semua aman! Pembagian jadwal tampak seimbang dan memenuhi standar kesehatan kerja.</span>
                  </div>
                ) : (
                  alerts.map((alert, index) => (
                    <div
                      key={index}
                      className="text-[11px] md:text-xs bg-slate-50 border border-slate-150 p-2.5 rounded-xl text-slate-700 leading-relaxed font-semibold shadow-sm"
                    >
                      {alert.startsWith("🚨") ? (
                        <span className="text-red-655 font-bold">
                          {alert}
                        </span>
                      ) : (
                        <span>{alert}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

          </section>
        )}

      </div>
    </div>
  );
}
