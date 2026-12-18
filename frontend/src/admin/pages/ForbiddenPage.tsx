import { passwordlessAuthApi } from '../../lib/api/auth';

export default function ForbiddenPage() {
  const user = passwordlessAuthApi.getCurrentUser();

  return (
    <div className="admin-shell min-h-screen bg-[#091719] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-xl border border-[#263D38] bg-[#122526] p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D97870]/15 border border-[#D97870]/35 text-[#D97870] mb-6">
          <span
            className="text-2xl font-bold"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            403
          </span>
        </div>

        <h1
          className="text-xl sm:text-2xl font-bold text-[#E9DDCA]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Access Restricted
        </h1>
        <p className="mt-3 text-sm text-[#8EA39D] leading-relaxed">
          Your account ({user?.email || 'Logged in user'}) does not have permission to access the SCNSWF Administrative Console.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#D8C3A5] px-4 py-2.5 text-sm font-bold text-[#091719] hover:bg-[#E9DDCA] transition-colors"
          >
            Return to Home
          </a>
          <button
            type="button"
            onClick={async () => {
              await passwordlessAuthApi.logout();
              window.location.href = '/login?next=/admin';
            }}
            className="w-full sm:w-auto rounded-lg border border-[#263D38] bg-[#0B1D1F] px-4 py-2.5 text-sm font-medium text-[#8EA39D] hover:text-[#CFCAC0] hover:border-[#D8C3A5]/50 transition-colors cursor-pointer"
          >
            Switch Account
          </button>
        </div>
      </div>
    </div>
  );
}
