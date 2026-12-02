
import { Suspense } from "react";
import DashboardNavbar from "@/components/modules/Dashboard/DashboardNavbar";
import DashboardSidebar from "@/components/modules/Dashboard/DashboardSidebar";
import React from "react";

function DashboardLoadingFrame() {
  return (
    <div className="flex h-screen items-center justify-center bg-muted/10 text-sm text-muted-foreground">
      Loading your workspace...
    </div>
  );
}

const CommonDashboardLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return (
    <Suspense fallback={<DashboardLoadingFrame />}>
      <div className="flex h-screen overflow-hidden">
        <DashboardSidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <DashboardNavbar />
          <main className="flex-1 overflow-y-auto bg-muted/10 p-4 md:p-6">
            <div className="">{children}</div>
          </main>
        </div>
      </div>
    </Suspense>
  );
};

export default CommonDashboardLayout;