import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LogOut, Settings, ChevronDown } from 'lucide-react';
import Auth from '@/components/Auth';
import Dashboard from '@/components/Dashboard';
import StudentManagement from '@/components/StudentManagement';
import TeacherManagement from '@/components/TeacherManagement';
import Reports from '@/components/Reports';
import TeacherReports from '@/components/TeacherReports';
import AdminPanel from '@/components/AdminPanel';
import StudentHealth from '@/components/StudentHealth';
import StudentAnalysis from '@/components/StudentAnalysis';
import FinancialReports from '@/components/FinancialReports';
import Assessment from '@/components/Assessment';
import DentalMilkTracking from '@/components/DentalMilkTracking';
import { StudentScoreManagement } from '@/components/StudentScoreManagement';
import PP5Management from '@/components/PP5Management';
import { getCurrentUser, logout } from '@/utils/userStorage';
import { prepareLogout } from '@/utils/pp5Cloud';
import StudentCardViewer from '@/components/student/StudentCardViewer';
import type { User } from '@/types/student';
import Swal from 'sweetalert2';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Index = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const user = getCurrentUser();
    console.log('Current user on load:', user);
    if (user) {
      setCurrentUser(user);
    }
  }, []);

  const handleLogin = () => {
    const user = getCurrentUser();
    console.log('User after login:', user);
    setCurrentUser(user);
    window.dispatchEvent(new Event('dmsc:user-changed'));
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: 'ออกจากระบบ?',
      text: 'คุณต้องการออกจากระบบหรือไม่?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ออกจากระบบ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#ef4444',
    });

    if (result.isConfirmed) {
      // ส่งข้อมูล ปพ.5 ที่ค้างขึ้นระบบกลางและล้างสำเนาในเครื่อง ก่อนออกจากระบบ
      const synced = await prepareLogout();
      if (!synced) {
        const keep = await Swal.fire({
          title: 'ยังมีข้อมูล ปพ.5 ที่ส่งขึ้นระบบไม่สำเร็จ',
          text: 'ถ้าออกจากระบบตอนนี้ ข้อมูลส่วนนั้นจะค้างอยู่ในเครื่องนี้ ต้องล็อกอินที่เครื่องเดิมอีกครั้งเพื่อส่งขึ้นระบบ',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'ออกจากระบบต่อ',
          cancelButtonText: 'ยกเลิก',
          confirmButtonColor: '#ef4444',
        });
        if (!keep.isConfirmed) return;
      }
      logout();
      setCurrentUser(null);
      await Swal.fire({
        title: 'ออกจากระบบสำเร็จ!',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }
  };

  if (!currentUser) {
    return <Auth onLogin={handleLogin} />;
  }

  // Special viewer-only account: show mobile student card view
  if (currentUser.username === 'Sms') {
    return (
      <StudentCardViewer
        username={currentUser.username}
        onLogout={async () => {
          logout();
          setCurrentUser(null);
        }}
      />
    );
  }

  const isAdmin = currentUser.role === 'admin';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-lg border-b">
        <div className="container mx-auto px-3 md:px-4 py-3 md:py-4 flex flex-wrap gap-2 justify-between items-center">
          <div className="flex items-center space-x-4">
            <h1 className="text-base md:text-xl font-bold text-school-primary">
              ระบบจัดการข้อมูลโรงเรียนบ้านดอนมูล
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 md:gap-4">
            <span className="hidden sm:inline text-sm text-muted-foreground">
              สวัสดี, {currentUser.username}
            </span>
            {!isAdmin && (
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${currentUser.canEdit ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                {currentUser.canEdit ? 'สิทธิ์: แก้ไขได้' : 'สิทธิ์: อ่านอย่างเดียว'}
              </span>
            )}
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('admin')}
                className="text-school-primary border-school-primary hover:bg-school-primary hover:text-white"
              >
                <Settings className="w-4 h-4 mr-2" />
                Admin
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="text-destructive border-destructive hover:bg-destructive hover:text-white"
            >
              <LogOut className="w-4 h-4 mr-2" />
              ออกจากระบบ
            </Button>
          </div>
        </div>
        
        {/* Navigation Menu */}
        <div className="border-t bg-gray-50">
          <div className="container mx-auto px-4 py-2">
            <div className="flex flex-wrap items-center gap-0 md:gap-1">
              <Button 
                variant="ghost" 
                onClick={() => setActiveTab('dashboard')}
                className={`px-2 md:px-6 text-[13px] md:text-sm ${activeTab === 'dashboard' ? 'bg-school-primary text-white' : ''}`}
              >
                หน้าแรก
              </Button>
              
              {/* Multi-level Dropdown for จัดการข้อมูล */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    className="px-2 md:px-6 text-[13px] md:text-sm flex items-center gap-1"
                  >
                    จัดการข้อมูล
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 bg-white border border-gray-200 shadow-lg">
                  {/* ข้อมูลนักเรียน Submenu */}
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="cursor-pointer">
                      ข้อมูลนักเรียน
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="max-md:-ml-7 bg-white border border-gray-200 shadow-lg">
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('students')}
                      >
                        ข้อมูลพื้นฐาน
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('student-health')}
                      >
                        น้ำหนัก-ส่วนสูง
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('student-analysis')}
                      >
                        วิเคราะห์ผู้เรียน
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('assessment')}
                      >
                        แบบประเมินสมรรถนะ
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('dental-milk')}
                      >
                        บันทึกแปรงฟันดื่มนม
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('student-scores')}
                      >
                        คะแนนนักเรียน 50%
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => window.open('https://dmgsc.lovable.app/', '_blank')}
                      >
                        คะแนนและใบงาน
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('pp5')}
                      >
                        แบบ ปพ.5
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('pp6')}
                      >
                        แบบ ปพ.6
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => window.open('https://donmooncare.lovable.app/', '_blank')}
                      >
                        แบบบันทึกการเยี่ยมบ้าน
                      </DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  
                  <DropdownMenuSeparator />
                  
                  {/* ข้อมูลครู */}
                  <DropdownMenuItem 
                    className="cursor-pointer"
                    onClick={() => setActiveTab('teachers')}
                  >
                    ข้อมูลครู
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator />
                  
                  {/* บัญชีการเงิน Submenu */}
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="cursor-pointer">
                      บัญชีการเงิน
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="max-md:-ml-7 bg-white border border-gray-200 shadow-lg">
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => window.open('https://budgetdm.vercel.app/', '_blank', 'noopener,noreferrer')}
                      >
                        ระบบแผนงานโครงการ
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => window.open('https://bdmv.vercel.app/', '_blank', 'noopener,noreferrer')}
                      >
                        ระบบบัญชีการเงิน
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onClick={() => setActiveTab('financial-reports')}
                      >
                        รายงานการเงิน
                      </DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* รายงาน Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    className="px-2 md:px-6 text-[13px] md:text-sm flex items-center gap-1"
                  >
                    รายงาน
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 bg-white border border-gray-200 shadow-lg">
                  <DropdownMenuItem 
                    className="cursor-pointer"
                    onClick={() => setActiveTab('student-reports')}
                  >
                    รายงานข้อมูลนักเรียน
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    className="cursor-pointer"
                    onClick={() => setActiveTab('teacher-reports')}
                  >
                    รายงานข้อมูลครู
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {isAdmin && (
                <Button 
                  variant="ghost" 
                  onClick={() => setActiveTab('admin')}
                  className={`px-2 md:px-6 text-[13px] md:text-sm ${activeTab === 'admin' ? 'bg-school-primary text-white' : ''}`}
                >
                  จัดการระบบ
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-2 md:px-4 py-3 md:py-6">
        <div className="w-full">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'students' && <StudentManagement />}
          {activeTab === 'teachers' && <TeacherManagement />}
          {activeTab === 'student-health' && <StudentHealth />}
          {activeTab === 'student-analysis' && <StudentAnalysis />}
          {activeTab === 'assessment' && <Assessment />}
          {activeTab === 'dental-milk' && <DentalMilkTracking />}
          {activeTab === 'student-scores' && <StudentScoreManagement />}
          {activeTab === 'pp5' && <PP5Management key="pp5" />}
          {activeTab === 'pp6' && <PP5Management key="pp6" initialSection="learning-reports-pp6" />}
          {activeTab === 'student-reports' && <Reports />}
          {activeTab === 'teacher-reports' && <TeacherReports />}
          {activeTab === 'financial-reports' && <FinancialReports />}
          {isAdmin && activeTab === 'admin' && <AdminPanel />}
        </div>
      </main>
    </div>
  );
};

export default Index;
