
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import HealthImportExport from './student-health/HealthImportExport';
import HealthDataTable from './student-health/HealthDataTable';
import HealthComparison from './student-health/HealthComparison';

const StudentHealth: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 ">
      <div className="container mx-auto p-0 md:p-4 space-y-6">

        {/* Enhanced Tabs with Beautiful Styling */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6">
          <Tabs defaultValue="data-table" className="w-full">
            <TabsList className="grid w-full h-auto grid-cols-2 md:grid-cols-3 mb-8 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
              <TabsTrigger 
                value="data-table" 
                className="relative overflow-hidden group data-[state=active]:bg-slate-700 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 rounded-lg mx-1 my-1"
              >
                <div className="flex items-center gap-2 relative z-10">
                  <span className="font-medium">ข้อมูลสุขภาพนักเรียน</span>
                </div>
              </TabsTrigger>
              <TabsTrigger 
                value="comparison"
                className="relative overflow-hidden group data-[state=active]:bg-slate-700 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 rounded-lg mx-1 my-1"
              >
                <div className="flex items-center gap-2 relative z-10">
                  <span className="font-medium">เปรียบเทียบเทอม 1-2</span>
                </div>
              </TabsTrigger>
              <TabsTrigger 
                value="import-export"
                className="relative overflow-hidden group data-[state=active]:bg-slate-700 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 rounded-lg mx-1 my-1"
              >
                <div className="flex items-center gap-2 relative z-10">
                  <span className="font-medium">นำเข้า / ส่งออกข้อมูล</span>
                </div>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="data-table" className="animate-fade-in">
              <div className=" bg-slate-50 rounded-xl p-6 border border-blue-100">
                <HealthDataTable />
              </div>
            </TabsContent>

            <TabsContent value="comparison" className="animate-fade-in">
              <div className=" bg-slate-50 rounded-xl p-6 border border-purple-100">
                <HealthComparison />
              </div>
            </TabsContent>
            
            <TabsContent value="import-export" className="animate-fade-in">
              <div className=" bg-slate-50 rounded-xl p-6 border border-emerald-100">
                <HealthImportExport />
              </div>
            </TabsContent>
          </Tabs>
        </div>

      </div>
    </div>
  );
};

export default StudentHealth;
