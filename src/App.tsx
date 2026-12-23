import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  DEFAULT_DEPARTMENT_HEAD_NAME,
  DateRange,
  Employee,
  EmployeeFormInput,
  EmployeePerformanceSummary,
  PeriodPreset,
  TaskFormInput,
  TaskItem,
  TaskStatus,
  TaskType,
  UserProfile,
} from './types';
import {
  createEmployee,
  createTask,
  deleteEmployee,
  deleteTask,
  getEmployeePrivateContact,
  linkEmployeeByPassword,
  quickUpdateTaskStatus,
  seedSampleDepartmentData,
  subscribeDepartmentHeadName,
  subscribeEmployees,
  subscribeTasks,
  syncSignedInUserProfile,
  toggleEmployeeActive,
  unlinkEmployeeAccount,
  updateDepartmentHeadName,
  updateEmployee,
  updateTask,
} from './lib/firestoreService';
import { computeCompletionRate, getPeriodDateRange, getTodayISO, isDateInRange } from './lib/utils';
import { BrandMark } from './components/BrandMark';
import { DepartmentHeadModal } from './components/DepartmentHeadModal';
import { EmployeeModal } from './components/EmployeeModal';
import { EmployeesView } from './components/EmployeesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LinkEmployeeView } from './components/LinkEmployeeView';
import { LoginView } from './components/LoginView';
import { OverviewView } from './components/OverviewView';
import { PeriodFilterBar } from './components/PeriodFilterBar';
import { ReportsView } from './components/ReportsView';
import { TaskModal } from './components/TaskModal';
import { TasksTable } from './components/TasksTable';

type NavTab = 'overview' | 'tasks' | 'employees' | 'reports';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

function MahamiApp() {
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Manager can switch perspective between manager console & employee workspace inside sidebar
  const [managerViewMode, setManagerViewMode] = useState<'manager' | 'employee'>('manager');

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Filters
  const [period, setPeriod] = useState<PeriodPreset>('month');
  const [customRange, setCustomRange] = useState<DateRange>({
    from: getTodayISO(),
    to: getTodayISO(),
  });
  const [employeeFilter, setEmployeeFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<TaskType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [departmentHeadName, setDepartmentHeadName] = useState<string>(DEFAULT_DEPARTMENT_HEAD_NAME);
  const [headModalOpen, setHeadModalOpen] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [hasPendingWrites, setHasPendingWrites] = useState(false);
  const [skippedLinking, setSkippedLinking] = useState(false);

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3500);
  };

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setProfile(null);
        setEmployees([]);
        setTasks([]);
        setDataError(null);
        setAuthReady(true);
        return;
      }

      if (!firebaseUser.emailVerified) {
        setAuthError('يرجى استخدام حساب Google موثّق البريد الإلكتروني للمتابعة.');
        await signOut(auth);
        setAuthReady(true);
        return;
      }

      try {
        const synced = await syncSignedInUserProfile(firebaseUser);
        setProfile(synced);
        setManagerViewMode(synced.role === 'manager' ? 'manager' : 'employee');
        setAuthError(null);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'تعذر تحميل ملف المستخدم.';
        setAuthError(msg.startsWith('{') ? 'تعذر التحقق من صلاحيات الحساب. يرجى المحاولة لاحقاً.' : msg);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Track real browser connectivity for offline/reconnection feedback
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showToast('تمت استعادة الاتصال وتتم مزامنة البيانات تلقائياً.');
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Real-time Firestore listeners (strictly gated on authReady && profile)
  const userUid = profile?.uid || '';
  const userRole = profile?.role || 'employee';
  const userEmployeeId = profile?.employeeId || '';

  useEffect(() => {
    if (!authReady || !userUid || !profile) return;

    setDataLoading(true);
    setDataError(null);

    let employeesLoaded = false;
    let tasksLoaded = false;
    const markDone = () => {
      if (employeesLoaded && tasksLoaded) setDataLoading(false);
    };

    const unsubEmployees = subscribeEmployees(
      (list) => {
        setEmployees(list);
        employeesLoaded = true;
        markDone();
      },
      (err) => {
        setDataError(err.message);
        setDataLoading(false);
      }
    );

    const unsubTasks = subscribeTasks(
      profile,
      (list) => {
        setTasks(list);
        tasksLoaded = true;
        markDone();
      },
      (err) => {
        setDataError(err.message);
        setDataLoading(false);
      },
      {
        onSyncMeta: (meta) => {
          setHasPendingWrites(meta.hasPendingWrites);
        },
        onRemoteEvent: ({ type, task }) => {
          if (type === 'added') {
            showToast(`تحديث فوري: تمت إضافة مهمة جديدة «${task.title.slice(0, 40)}»`);
          } else {
            showToast(`تحديث فوري: تم تعديل مهمة «${task.title.slice(0, 40)}» (${task.status})`);
          }
        },
      }
    );

    const unsubHeadName = subscribeDepartmentHeadName((name) => {
      setDepartmentHeadName(name);
    });

    return () => {
      unsubEmployees();
      unsubTasks();
      unsubHeadName();
    };
  }, [authReady, userUid, userRole, userEmployeeId]);

  const isActualManager = profile?.role === 'manager';
  const isManagerView = isActualManager && managerViewMode === 'manager';

  const activeRange = useMemo(
    () => getPeriodDateRange(period, customRange),
    [period, customRange]
  );

  // Tasks filtered by period + type + status + employee (for Tasks & Reports views)
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!isDateInRange(t.taskDate, activeRange)) return false;
      if (isManagerView && employeeFilter !== 'all' && t.assignedEmployeeId !== employeeFilter) {
        return false;
      }
      if (typeFilter !== 'all' && t.taskType !== typeFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tasks, activeRange, isManagerView, employeeFilter, typeFilter, statusFilter]);

  // Employee performance summaries across current period filter
  const employeeSummaries = useMemo<EmployeePerformanceSummary[]>(() => {
    const periodTasks = tasks.filter((t) => {
      if (!isDateInRange(t.taskDate, activeRange)) return false;
      if (typeFilter !== 'all' && t.taskType !== typeFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      return true;
    });

    return employees
      .map((employee) => {
        const empTasks = periodTasks.filter((t) => t.assignedEmployeeId === employee.id);
        const total = empTasks.length;
        const completed = empTasks.filter((t) => t.status === 'أكتملت').length;
        const inProgress = empTasks.filter((t) => t.status === 'قيد التنفيذ').length;
        const postponed = empTasks.filter((t) => t.status === 'مؤجلة').length;
        return {
          employee,
          total,
          completed,
          inProgress,
          postponed,
          completionRate: computeCompletionRate(completed, total),
        };
      })
      .sort((a, b) => b.completionRate - a.completionRate || b.total - a.total);
  }, [employees, tasks, activeRange, typeFilter, statusFilter]);

  // Overall employee performance summaries for Employee View / Overview
  const overviewEmployeeSummaries = useMemo<EmployeePerformanceSummary[]>(() => {
    return employees
      .map((employee) => {
        const empTasks = tasks.filter((t) => t.assignedEmployeeId === employee.id);
        const total = empTasks.length;
        const completed = empTasks.filter((t) => t.status === 'أكتملت').length;
        const inProgress = empTasks.filter((t) => t.status === 'قيد التنفيذ').length;
        const postponed = empTasks.filter((t) => t.status === 'مؤجلة').length;
        return {
          employee,
          total,
          completed,
          inProgress,
          postponed,
          completionRate: computeCompletionRate(completed, total),
        };
      })
      .sort((a, b) => b.completionRate - a.completionRate || b.total - a.total);
  }, [employees, tasks]);

  // Auth handlers
  const handleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل الإتمام.');
      } else {
        setAuthError('تعذر تسجيل الدخول حالياً. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('overview');
  };

  // Task handlers
  const openNewTaskModal = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: TaskItem) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (input: TaskFormInput) => {
    if (!profile) return;
    const emp = employees.find((e) => e.id === input.assignedEmployeeId);
    if (!emp) {
      throw new Error('يرجى إضافة موظف واحد على الأقل قبل تسجيل المهام.');
    }

    if (editingTask) {
      await updateTask(editingTask, input, emp);
      showToast('تم تحديث المهمة ومزامنتها فورياً.');
    } else {
      await createTask(input, emp, profile);
      // Ensure newly added task is immediately visible if date falls outside active period filter
      if (!isDateInRange(input.taskDate, activeRange)) {
        setPeriod('all');
      }
      if (statusFilter !== 'all' && statusFilter !== input.status) {
        setStatusFilter('all');
      }
      if (typeFilter !== 'all' && typeFilter !== input.taskType) {
        setTypeFilter('all');
      }
      showToast('تم تسجيل المهمة ومزامنتها فورياً.');
    }
  };

  const handleQuickStatus = async (task: TaskItem, status: TaskStatus) => {
    try {
      await quickUpdateTaskStatus(task, status);
      showToast(`تم تحديث حالة المهمة إلى «${status}».`);
    } catch (err) {
      showToast(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'تعذر تحديث حالة المهمة.',
        'error'
      );
    }
  };

  const handleDeleteTask = async (task: TaskItem) => {
    try {
      await deleteTask(task.id);
      showToast('تم حذف المهمة بنجاح.');
    } catch {
      showToast('تعذر حذف المهمة. تحقق من الصلاحيات.', 'error');
    }
  };

  // Employee handlers
  const openNewEmployeeModal = () => {
    setEditingEmployee(null);
    setEmployeeModalOpen(true);
  };

  const openEditEmployeeModal = (employee: Employee) => {
    setEditingEmployee(employee);
    setEmployeeModalOpen(true);
  };

  const handleSaveEmployee = async (input: EmployeeFormInput) => {
    if (!profile) return;
    if (editingEmployee) {
      await updateEmployee(editingEmployee, input);
      showToast('تم تحديث بيانات الموظف بنجاح.');
    } else {
      await createEmployee(input, profile.uid);
      showToast('تمت إضافة الموظف بنجاح.');
    }
  };

  const handleToggleEmployee = async (employee: Employee) => {
    try {
      await toggleEmployeeActive(employee);
      showToast(employee.isActive ? 'تم تعطيل حساب الموظف مؤقتاً.' : 'تم تفعيل الموظف.');
    } catch {
      showToast('تعذر تحديث حالة الموظف.', 'error');
    }
  };

  const handleDeleteEmployee = async (employee: Employee) => {
    try {
      const contact = await getEmployeePrivateContact(employee.id).catch(() => null);
      await deleteEmployee(employee.id, contact?.inviteHash || '', contact?.passcodeHash || '');
      if (employeeFilter === employee.id) setEmployeeFilter('all');
      showToast('تم حذف سجل الموظف.');
    } catch {
      showToast('تعذر حذف الموظف.', 'error');
    }
  };

  const handleUnlinkEmployee = async (employee: Employee) => {
    try {
      await unlinkEmployeeAccount(employee);
      showToast('تم فك ربط جهاز الموظف بنجاح.');
    } catch {
      showToast('تعذر فك ربط الجهاز.', 'error');
    }
  };

  const handleLinkCurrentEmployee = async (employeeId: string, password: string) => {
    if (!profile) return;
    const updated = await linkEmployeeByPassword(employeeId, password, profile);
    setProfile(updated);
    setSkippedLinking(false);
    showToast('تم ربط حسابك وتفعيل التزامن الفوري مع رئيس القسم.');
  };

  const handleSaveDepartmentHeadName = async (newName: string) => {
    if (!profile) return;
    await updateDepartmentHeadName(newName, profile.uid);
    setDepartmentHeadName(newName);
    showToast('تم تحديث اسم رئيس القسم ومزامنته فورياً.');
  };

  const handleSeedSample = async () => {
    if (!profile || !isActualManager) return;
    setSeeding(true);
    try {
      await seedSampleDepartmentData(profile);
      showToast('تم تحميل البيانات التجريبية بنجاح.');
    } catch {
      showToast('تعذر تحميل البيانات التجريبية.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleViewEmployeeReport = (empId: string) => {
    setEmployeeFilter(empId);
    setPeriod('all');
    setActiveTab('reports');
  };

  const handleSwitchViewMode = (mode: 'manager' | 'employee') => {
    setManagerViewMode(mode);
    if (mode === 'employee' && activeTab === 'employees') {
      setActiveTab('tasks');
    }
    setEmployeeFilter('all');
    setMobileMenuOpen(false);
  };

  // Loading & Unauthenticated gates
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F8F9] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandMark />
          </div>
          <p className="text-sm font-medium text-[#4B5F68]">جاري تجهيز برنامج مهامي...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <LoginView onSignIn={handleSignIn} loading={authLoading} error={authError} />;
  }

  const navItems: Array<{ id: NavTab; label: string; Icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'الرئيسية', Icon: LayoutDashboard },
    { id: 'tasks', label: isManagerView ? 'سجل المهام' : 'المهام اليومية', Icon: ClipboardList },
    ...(isManagerView
      ? [{ id: 'employees' as NavTab, label: 'الموظفون', Icon: Users }]
      : []),
    { id: 'reports', label: 'التقارير والإحصائيات', Icon: BarChart3 },
  ];

  const pageTitleMap: Record<NavTab, string> = {
    overview: isManagerView ? 'الرئيسية — رئيس القسم' : 'الرئيسية — الموظف',
    tasks: isManagerView ? 'سجل مهام الدائرة' : 'مهامي اليومية',
    employees: 'إدارة الموظفين',
    reports: isManagerView ? 'التقارير والإحصائيات العامة' : 'تقارير وإحصائيات الموظف',
  };

  return (
    <div className="min-h-screen bg-[#F6F8F9] flex text-[#0D1B21]">
      {/* Desktop Right Sidebar (RTL) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#0F2933] text-white shrink-0 sticky top-0 h-screen no-print">
        <div className="p-5 flex items-center gap-3 border-b border-white/10">
          <BrandMark inverse />
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight truncate">مهامي</p>
            <p className="text-[11px] text-[#B8D0D6] truncate">بلدية شمال الباطنة</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full min-h-[42px] flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0E6B5C] text-white'
                    : 'text-[#D0E0E4] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Perspective Switcher (Manager only) */}
        {isActualManager && (
          <div className="px-3 pb-3">
            <div className="p-1 bg-white/10 rounded-md grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => handleSwitchViewMode('manager')}
                className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  managerViewMode === 'manager'
                    ? 'bg-white text-[#0F2933]'
                    : 'text-[#D0E0E4] hover:text-white'
                }`}
              >
                رئيس القسم
              </button>
              <button
                type="button"
                onClick={() => handleSwitchViewMode('employee')}
                className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  managerViewMode === 'employee'
                    ? 'bg-white text-[#0F2933]'
                    : 'text-[#D0E0E4] hover:text-white'
                }`}
              >
                واجهة الموظف
              </button>
            </div>
          </div>
        )}

        {/* User Footer */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {isActualManager ? departmentHeadName : profile.displayName}
              </p>
              <p className="text-xs text-[#B8D0D6]">
                {isActualManager ? 'رئيس القسم' : 'موظف'}
              </p>
            </div>
            {isActualManager && (
              <button
                type="button"
                onClick={() => setHeadModalOpen(true)}
                title="تغيير اسم رئيس القسم"
                aria-label="تغيير اسم رئيس القسم"
                className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#B8D0D6] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#D0E0E4] hover:text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#0D1B21]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-[#0F2933] text-white flex flex-col h-full">
            <div className="p-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <BrandMark inverse />
                <span className="text-lg font-bold">مهامي</span>
              </div>
              <button
                type="button"
                aria-label="إغلاق القائمة"
                onClick={() => setMobileMenuOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#D0E0E4] hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-white/10 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">
                  {isActualManager ? departmentHeadName : profile.displayName}
                </p>
                <p className="text-xs text-[#B8D0D6] mt-0.5">
                  {isActualManager ? 'رئيس القسم' : 'موظف'} · دائرة الشؤون الإدارية والمالية
                </p>
              </div>
              {isActualManager && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setHeadModalOpen(true);
                  }}
                  title="تغيير اسم رئيس القسم"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#B8D0D6] hover:text-white hover:bg-white/10 shrink-0"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </div>
            {isActualManager && (
              <div className="p-3 border-b border-white/10">
                <div className="p-1 bg-white/10 rounded-md grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => handleSwitchViewMode('manager')}
                    className={`py-2 text-xs font-medium rounded ${
                      managerViewMode === 'manager' ? 'bg-white text-[#0F2933]' : 'text-[#D0E0E4]'
                    }`}
                  >
                    رئيس القسم
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchViewMode('employee')}
                    className={`py-2 text-xs font-medium rounded ${
                      managerViewMode === 'employee' ? 'bg-white text-[#0F2933]' : 'text-[#D0E0E4]'
                    }`}
                  >
                    واجهة الموظف
                  </button>
                </div>
              </div>
            )}
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 text-sm font-medium rounded-md ${
                    activeTab === id ? 'bg-[#0E6B5C] text-white' : 'text-[#D0E0E4]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 text-sm text-[#D0E0E4] hover:bg-white/10 rounded-md"
              >
                <LogOut className="w-4 h-4" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 min-h-[100dvh] pb-[calc(60px+env(safe-area-inset-bottom))] lg:pb-0">
        {/* Clean Single-Row Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E2E8EB] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="فتح القائمة"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-md text-[#0D1B21] hover:bg-[#F6F8F9] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#0D1B21] truncate whitespace-nowrap">
              {pageTitleMap[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {(!isOnline || hasPendingWrites) && (
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
                  !isOnline ? 'text-[#B91C1C]' : 'text-[#4B5F68]'
                }`}
              >
                {!isOnline ? (
                  <>
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>دون اتصال</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>جاري المزامنة</span>
                  </>
                )}
              </span>
            )}
            <button
              type="button"
              onClick={openNewTaskModal}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0E6B5C] hover:bg-[#095246] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">مهمة جديدة</span>
              <span className="sm:hidden">إضافة</span>
            </button>
          </div>
        </header>

        {/* Real Offline Banner (only shown when actually disconnected) */}
        {!isOnline && (
          <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-4 py-2 text-xs sm:text-sm text-[#B91C1C] flex items-center justify-center gap-2 no-print">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>لا يوجد اتصال بالإنترنت — ستُحفظ تعديلاتك وتتم مزامنتها تلقائياً عند عودة الاتصال.</span>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {dataError && (
            <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
              تعذر تحميل البيانات الفورية من السحابة. يرجى التحقق من الاتصال بالإنترنت وإعادة المحاولة.
            </div>
          )}

          {dataLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 bg-white border border-[#E2E8EB] rounded-lg animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 bg-white border border-[#E2E8EB] rounded-lg animate-pulse" />
            </div>
          ) : !isActualManager && !profile.employeeId && !skippedLinking ? (
            <LinkEmployeeView
              employees={employees}
              departmentHeadName={departmentHeadName}
              onLink={handleLinkCurrentEmployee}
              onSkip={() => setSkippedLinking(true)}
            />
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  isManagerView={isManagerView}
                  departmentHeadName={departmentHeadName}
                  onEditDepartmentHead={isActualManager ? () => setHeadModalOpen(true) : undefined}
                  tasks={tasks}
                  employeeSummaries={overviewEmployeeSummaries}
                  onAddTask={openNewTaskModal}
                  onAddEmployee={openNewEmployeeModal}
                  onOpenTasks={() => setActiveTab('tasks')}
                  onOpenReports={() => setActiveTab('reports')}
                  onViewEmployeeReport={handleViewEmployeeReport}
                  onSeedSampleData={handleSeedSample}
                  seeding={seeding}
                  hasAnyEmployees={employees.length > 0}
                />
              )}

              {activeTab === 'tasks' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-[#0D1B21]">
                        {isManagerView ? 'سجل مهام القسم' : 'مهامي اليومية والمسندة'}
                      </h2>
                      <p className="text-sm text-[#4B5F68] mt-0.5">
                        تحديث فوري ومتزامن مع رئيس القسم والموظفين عند كل تعديل أو تغيير حالة.
                      </p>
                    </div>
                  </div>

                  <PeriodFilterBar
                    period={period}
                    onPeriodChange={setPeriod}
                    customRange={customRange}
                    onCustomRangeChange={setCustomRange}
                    employeeFilter={isManagerView ? employeeFilter : undefined}
                    onEmployeeFilterChange={isManagerView ? setEmployeeFilter : undefined}
                    employees={isManagerView ? employees : undefined}
                    typeFilter={typeFilter}
                    onTypeFilterChange={setTypeFilter}
                    statusFilter={statusFilter}
                    onStatusFilterChange={setStatusFilter}
                  />

                  <TasksTable
                    tasks={filteredTasks}
                    isManagerView={isManagerView}
                    onEdit={openEditTaskModal}
                    onQuickStatus={handleQuickStatus}
                    onDelete={handleDeleteTask}
                    onAddFirst={openNewTaskModal}
                  />
                </div>
              )}

              {activeTab === 'employees' && isManagerView && (
                <EmployeesView
                  summaries={overviewEmployeeSummaries}
                  onAddEmployee={openNewEmployeeModal}
                  onEditEmployee={openEditEmployeeModal}
                  onToggleActive={handleToggleEmployee}
                  onDeleteEmployee={handleDeleteEmployee}
                  onUnlinkEmployee={handleUnlinkEmployee}
                  onViewEmployeeReport={handleViewEmployeeReport}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsView
                  title={
                    isManagerView
                      ? 'التقارير والإحصائيات — رئيس القسم'
                      : 'تقاريري وإحصائياتي — الموظف'
                  }
                  subtitle={
                    isManagerView
                      ? 'مؤشرات الإنجاز والأداء التفصيلية لكل موظف أو لجميع الموظفين خلال فترات محددة.'
                      : 'ملخص إنجاز المهام المسندة إليك وتوزيعها حسب النوع والحالة خلال الفترة المختارة.'
                  }
                  isManagerView={isManagerView}
                  departmentHeadName={departmentHeadName}
                  tasks={filteredTasks}
                  allFilteredEmployees={
                    employeeFilter !== 'all'
                      ? employeeSummaries.filter((s) => s.employee.id === employeeFilter)
                      : employeeSummaries
                  }
                  employees={employees}
                  period={period}
                  onPeriodChange={setPeriod}
                  customRange={customRange}
                  onCustomRangeChange={setCustomRange}
                  activeRange={activeRange}
                  employeeFilter={employeeFilter}
                  onEmployeeFilterChange={setEmployeeFilter}
                  typeFilter={typeFilter}
                  onTypeFilterChange={setTypeFilter}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (< lg, compact with safe-area padding) */}
      <nav
        aria-label="التنقل الرئيسي"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[calc(60px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] bg-white border-t border-[#E2E8EB] grid no-print"
        style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
      >
        {navItems.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#0E6B5C]' : 'text-[#4B5F68]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.7} />
              <span className="truncate max-w-full px-1">
                {id === 'reports' ? 'التقارير' : id === 'tasks' ? 'المهام' : label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <TaskModal
        isOpen={taskModalOpen}
        editingTask={editingTask}
        employees={employees}
        isManagerView={isManagerView}
        defaultEmployeeId={userEmployeeId || (employeeFilter !== 'all' ? employeeFilter : '')}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleSaveTask}
      />

      {isActualManager && (
        <EmployeeModal
          isOpen={employeeModalOpen}
          editingEmployee={editingEmployee}
          onClose={() => setEmployeeModalOpen(false)}
          onSubmit={handleSaveEmployee}
        />
      )}

      {isActualManager && (
        <DepartmentHeadModal
          isOpen={headModalOpen}
          currentName={departmentHeadName}
          onClose={() => setHeadModalOpen(false)}
          onSubmit={handleSaveDepartmentHeadName}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-md text-sm font-medium border no-print ${
            toast.tone === 'error'
              ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
              : 'bg-[#0F2933] text-white border-[#0F2933]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MahamiApp />
    </ErrorBoundary>
  );
}
