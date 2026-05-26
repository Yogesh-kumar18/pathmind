export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-pm-bg grid-bg relative overflow-hidden">
      {/* Ambient orbs */}
      <div className="orb w-[600px] h-[600px] bg-pm-cyan" style={{ top: '-200px', left: '-200px' }} />
      <div className="orb w-[500px] h-[500px] bg-pm-violet" style={{ bottom: '-200px', right: '-200px' }} />
      
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        {children}
      </div>
    </div>
  );
}
