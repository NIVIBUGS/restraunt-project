import TopNavbar from './TopNavbar';

export default function Layout({ children }) {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 relative print:bg-white">
      <TopNavbar />
      <div className="flex-1 p-8 overflow-y-auto relative z-10 scroll-smooth print:p-0 print:h-auto print:overflow-visible">
        <div className="max-w-7xl mx-auto print:max-w-none print:m-0">
          {children}
        </div>
      </div>
    </div>
  );
}
